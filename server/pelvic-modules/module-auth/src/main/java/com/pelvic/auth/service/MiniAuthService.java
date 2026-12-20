package com.pelvic.auth.service;

import com.pelvic.auth.config.WechatProperties;
import com.pelvic.auth.dto.MiniLoginResponse;
import com.pelvic.auth.dto.PhoneExchangeResponse;
import com.pelvic.auth.dto.SessionInfoResponse;
import com.pelvic.auth.entity.Account;
import com.pelvic.auth.entity.AccountIdentity;
import com.pelvic.auth.entity.AuthSmsCode;
import com.pelvic.auth.mapper.AccountIdentityMapper;
import com.pelvic.auth.mapper.AccountMapper;
import com.pelvic.auth.mapper.AuthSmsCodeMapper;
import com.pelvic.auth.mapper.AuthSessionMapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.util.AesEncryptor;
import com.pelvic.common.core.util.HashUtil;
import com.pelvic.common.core.util.HmacSigner;
import com.pelvic.common.security.AuthContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;

/**
 * 小程序登录（后端实现逻辑-小程序患者端.md 第 2 节 / 医生端第 1 节；开发方案 3.5）：
 * wx.login code → jscode2session → openid → account_identity 反查账号：
 *   - 患者端（2026-12-20 二次修订，契约 #E/#B）：已绑定直接登录；未绑定返回 needBind+bindToken（10 分钟）
 *     ——绑定前置到 01 页登录流程：选号/手动输入+短信验证码（scene=BIND_PHONE）→ bind-phone 绑定/合并后登录；
 *   - 患者端验证码登录（契约 #2）：手机号 + 验证码直登手机号账号，不读不写微信绑定；
 *   - 患者端 bind-phone 双模式（契约 #B）：bindToken 模式=01 页新用户绑定/合并；登录 token 模式=02 页重新绑定换绑；
 *   - 医生端：已绑定登录；未绑定返回 needBind + 绑定令牌（凭姓名+科室+医生ID 绑定）
 */
@Service
public class MiniAuthService {

    public static final String PLATFORM_PATIENT = "MINI_PATIENT";
    public static final String PLATFORM_DOCTOR = "MINI_DOCTOR";

    private static final long BIND_TOKEN_TTL_SECONDS = 600;
    private static final int MAX_SMS_FAIL = 5;

    @Autowired
    private WechatCodeService wechatCodeService;
    @Autowired
    private WechatPhoneService wechatPhoneService;
    @Autowired
    private WechatProperties wechatProperties;
    @Autowired
    private AccountIdentityMapper identityMapper;
    @Autowired
    private AccountMapper accountMapper;
    @Autowired
    private AuthSmsCodeMapper smsCodeMapper;
    @Autowired
    private AuthSessionMapper sessionMapper;
    @Autowired
    private SmsCodeService smsCodeService;
    @Autowired
    private HmacSigner hmacSigner;
    @Autowired
    private AesEncryptor aesEncryptor;
    @Autowired
    private LoginService loginService;
    @Autowired
    private AuthErrorLogService authErrorLogService;

    /** 患者端微信登录（契约 #E，2026-12-20 二次修订）：已绑定→登录；未绑定→needBind=true+bindToken（不再自动注册临时账号直登） */
    @Transactional(rollbackFor = Exception.class)
    public MiniLoginResponse patientWechatLogin(String code, String ip, String userAgent) {
        String appId = wechatProperties.requireApp(PLATFORM_PATIENT).getAppId();
        WechatCodeService.WechatSession session = wechatCodeService.code2session(PLATFORM_PATIENT, code);
        Account account = findAccountByOpenid(appId, session.openid());
        if (account == null) {
            // 绑定前置到 01 页登录流程：返回绑定令牌，01 页走绑定手机号弹窗（契约 #B 模式①）
            return MiniLoginResponse.needBind(issueBindToken(session.openid(), appId));
        }
        return buildLoginSuccess(account, "WECHAT", PLATFORM_PATIENT, ip, userAgent);
    }

    /** 患者端验证码登录（契约 #2）：手机号 + 验证码直登手机号账号，不读不写微信绑定、不调 wx.login */
    @Transactional(rollbackFor = Exception.class)
    public MiniLoginResponse patientSmsLogin(String phone, String smsCode, String ip, String userAgent) {
        verifySmsCode(phone, smsCode, "LOGIN");
        Account account = accountMapper.selectByPhoneHmac(hmacSigner.sign(phone));
        if (account == null) {
            account = createPatientAccount(phone);
        } else {
            checkStatus(account);
        }
        return buildLoginSuccess(account, "SMS_CODE", PLATFORM_PATIENT, ip, userAgent);
    }

    /** 登录态校验与启动分流（契约 #4）：返回当前账号与建档状态，未登录由拦截器 401 */
    public SessionInfoResponse patientSessionInfo(Long accountId) {
        return new SessionInfoResponse(accountId, accountMapper.selectPatientId(accountId) != null);
    }

    /**
     * getPhoneNumber code 换手机号（契约 #A，2026-12-20 #25 鉴权扩展）：
     * 登录 token 或 needBind bindToken 二选一——bindToken 模式仅解析 openid/appId（签名+10 分钟有效期，
     * 不查账号、不消费令牌）；换号返回的是该微信本人绑定的号码（code 来自本人组件），无泄露风险；两者皆无 → 401。
     */
    public PhoneExchangeResponse exchangePhone(String code, String bindToken, AuthContext ctx) {
        Long currentAccountId = null;
        if (bindToken != null && !bindToken.isBlank()) {
            parseBindToken(bindToken);
        } else {
            if (ctx == null) {
                throw new BizException(401, "未登录或登录已失效");
            }
            currentAccountId = ctx.getAccountId();
        }
        WechatPhoneService.PhoneResult result = wechatPhoneService.exchange(PLATFORM_PATIENT, code);
        Account owner = accountMapper.selectByPhoneHmac(hmacSigner.sign(result.phone()));
        PhoneExchangeResponse response = new PhoneExchangeResponse();
        response.setPhone(result.phone());
        // 占用判断：登录模式排除本人账号；bindToken 模式（openid 未绑定任何账号）任何占用都算占用
        response.setPhoneTaken(owner != null && (currentAccountId == null || !owner.getId().equals(currentAccountId)));
        return response;
    }

    /**
     * 患者端绑定手机号（契约 #B 双模式，2026-12-20 二次修订）：
     * - bindToken 模式（01 页新用户，未登录）：验证码 + 换号校验 → 查手机号 HMAC → 未占用建号/已占用合并 → 绑定 openid → 登录；
     * - 登录 token 模式（02 页重新绑定换绑，ctx 由 Controller 解析 Bearer 传入）：临时无数据账号按合并规则并入、
     *   有数据账号新号未占用则改号、占用则 400 + sys_error_log。
     */
    @Transactional(rollbackFor = Exception.class)
    public MiniLoginResponse patientBindBySms(String phone, String smsCode, String phoneCode, String bindToken,
                                              AuthContext ctx, String ip, String userAgent) {
        if (bindToken != null && !bindToken.isBlank()) {
            return bindWithToken(phone, smsCode, phoneCode, bindToken, ip, userAgent);
        }
        return rebindWithLogin(phone, smsCode, phoneCode, ctx, ip, userAgent);
    }

    /** 模式① bindToken（未登录，01 页新用户）：验证码 + 选号换号校验 → 建号/合并 → 绑定 openid → 登录 */
    private MiniLoginResponse bindWithToken(String phone, String smsCode, String phoneCode, String bindToken,
                                            String ip, String userAgent) {
        BindPayload payload = parseBindToken(bindToken);
        // bindToken 一次性：openid 已绑定说明令牌已被使用过，拒绝重放
        if (findAccountByOpenid(payload.appId(), payload.openid()) != null) {
            throw new BizException("绑定令牌已使用，请重新发起微信登录");
        }
        verifySmsCode(phone, smsCode, "BIND_PHONE");
        verifyPhoneCode(phone, phoneCode);
        Account account = accountMapper.selectByPhoneHmac(hmacSigner.sign(phone));
        boolean merged = account != null;
        if (account == null) {
            account = createPatientAccount(phone);
        } else {
            checkStatus(account);
        }
        bindOpenid(account.getId(), payload.openid(), payload.appId());
        MiniLoginResponse response = buildLoginSuccess(account, "WECHAT", PLATFORM_PATIENT, ip, userAgent);
        response.setMerged(merged);
        return response;
    }

    /** 模式② 登录 token（02 页重新绑定换绑）：临时无数据账号合并；有数据账号改号；占用拒绝 */
    private MiniLoginResponse rebindWithLogin(String phone, String smsCode, String phoneCode, AuthContext ctx,
                                              String ip, String userAgent) {
        if (ctx == null) {
            throw new BizException(401, "未登录或登录已失效");
        }
        Account current = accountMapper.selectById(ctx.getAccountId());
        checkStatus(current);
        verifySmsCode(phone, smsCode, "BIND_PHONE");
        verifyPhoneCode(phone, phoneCode);
        Account owner = accountMapper.selectByPhoneHmac(hmacSigner.sign(phone));
        if (isMergeCandidate(current)) {
            // 存量临时账号（无手机号且无档案）→ 按模式①规则合并：原账号注销、旧会话全部撤销
            if (!isStrictlyTemporary(current)) {
                authErrorLogService.writeBindError(ctx, "换绑合并被拒绝：账号非「临时且无数据」（注册来源=" + current.getRegisterSource()
                        + "，有效身份绑定数=" + identityMapper.countBindings(current.getId()) + "）");
                throw new BizException("账号状态异常，无法绑定手机号，请联系管理员");
            }
            boolean merged = owner != null;
            if (owner == null) {
                owner = createPatientAccount(phone);
            } else {
                checkStatus(owner);
            }
            mergeInto(current, owner);
            MiniLoginResponse response = buildLoginSuccess(owner, "WECHAT", PLATFORM_PATIENT, ip, userAgent);
            response.setMerged(merged);
            return response;
        }
        // 有数据账号：新号未占用 → 改号（唯一索引兜底）；已被其他账号占用 → 400 + sys_error_log（绝不静默合并双账号数据）
        if (owner != null && !owner.getId().equals(current.getId())) {
            authErrorLogService.writeBindError(ctx, "换绑被拒绝：新手机号已被其他账号占用（对方账号ID=" + owner.getId()
                    + "，当前账号ID=" + current.getId() + "）");
            throw new BizException("该手机号已注册，无法换绑");
        }
        accountMapper.updatePhone(current.getId(), aesEncryptor.encrypt(phone), hmacSigner.sign(phone));
        return buildLoginSuccess(current, "SMS_CODE", PLATFORM_PATIENT, ip, userAgent);
    }

    /** 合并：身份绑定转移 → 原账号置 CANCELLED → 撤销原账号全部会话（旧 token 立即 401） */
    private void mergeInto(Account from, Account to) {
        identityMapper.transferBindings(from.getId(), to.getId());
        from.setStatus("CANCELLED");
        accountMapper.updateById(from);
        sessionMapper.revokeByAccountId(from.getId());
    }

    /** 存量临时账号：无手机号且无档案（模式②合并候选） */
    private boolean isMergeCandidate(Account account) {
        return (account.getPhoneHmac() == null || account.getPhoneHmac().isBlank())
                && accountMapper.selectPatientId(account.getId()) == null;
    }

    /** 安全红线③：合并前必须确认「临时且无数据」（手机号 NULL、注册来源=MINI_PROGRAM、无档案、仅一条 openid 绑定） */
    private boolean isStrictlyTemporary(Account account) {
        return "MINI_PROGRAM".equals(account.getRegisterSource())
                && identityMapper.countBindings(account.getId()) <= 1;
    }

    /** 微信选号（phoneCode 提供时）：后端换号并校验与入参 phone 一致（防篡改挪用背书） */
    private void verifyPhoneCode(String phone, String phoneCode) {
        if (phoneCode == null || phoneCode.isBlank()) {
            return;
        }
        String exchanged = wechatPhoneService.exchange(PLATFORM_PATIENT, phoneCode).phone();
        if (!exchanged.equals(phone)) {
            throw new BizException("选号手机号与填写手机号不一致，请重新选择");
        }
    }

    /** 医生端微信登录（已绑定医生直接登录；未绑定仍返回 needBind + bindToken，本轮不变） */
    public MiniLoginResponse doctorWechatLogin(String code, String ip, String userAgent) {
        String appId = wechatProperties.requireApp(PLATFORM_DOCTOR).getAppId();
        WechatCodeService.WechatSession session = wechatCodeService.code2session(PLATFORM_DOCTOR, code);
        Account account = findAccountByOpenid(appId, session.openid());
        if (account == null) {
            return MiniLoginResponse.needBind(issueBindToken(session.openid(), appId));
        }
        return buildLoginSuccess(account, "WECHAT", PLATFORM_DOCTOR, ip, userAgent);
    }

    /** 医生端登录（功能文档 21：姓名+科室+医生ID 与后台一致 → 绑定微信身份 → 登录） */
    @Transactional(rollbackFor = Exception.class)
    public MiniLoginResponse doctorLogin(String name, String department, String doctorId, String code, String ip, String userAgent) {
        String appId = wechatProperties.requireApp(PLATFORM_DOCTOR).getAppId();
        WechatCodeService.WechatSession session = wechatCodeService.code2session(PLATFORM_DOCTOR, code);
        Long doctorNo = parseDoctorNo(doctorId);
        Long accountId = accountMapper.selectDoctorAccountIdByInfo(name, department, doctorNo);
        if (accountId == null) {
            throw new BizException("医生信息不存在，请核对后重试");
        }
        Account account = accountMapper.selectById(accountId);
        checkStatus(account);
        bindOpenid(accountId, session.openid(), appId);
        return buildLoginSuccess(account, "WECHAT", PLATFORM_DOCTOR, ip, userAgent);
    }

    // ---------- 内部方法 ----------

    private Account findAccountByOpenid(String appId, String openid) {
        AccountIdentity identity = identityMapper.selectByHash("WECHAT_OPENID", HashUtil.sha256Hex(openid), appId);
        if (identity == null) {
            return null;
        }
        return accountMapper.selectById(identity.getAccountId());
    }

    private MiniLoginResponse buildLoginSuccess(Account account, String loginType, String platform, String ip, String userAgent) {
        checkStatus(account);
        MiniLoginResponse response = new MiniLoginResponse();
        response.setNeedBind(false);
        // 账号是否有手机号（存量微信临时账号 手机号HMAC 为 NULL → false，前端弹窗显示手机号项供绑定，#26）
        response.setHasPhone(account.getPhoneHmac() != null && !account.getPhoneHmac().isBlank());
        // 复用通用登录成功流程（发 token、建会话、记日志），客户端类型=小程序
        var base = loginService.loginSuccess(account, loginType, "MINI_PROGRAM", platform, ip, userAgent);
        response.setAccessToken(base.getAccessToken());
        response.setRefreshToken(base.getRefreshToken());
        response.setExpiresIn(base.getExpiresIn());
        response.setAccount(base.getAccount());
        response.setUser(base.getUser());
        response.setHasPatientProfile(accountMapper.selectPatientId(account.getId()) != null);
        return response;
    }

    private void bindOpenid(Long accountId, String openid, String appId) {
        if (identityMapper.countWechatBinding(accountId, appId) > 0) {
            return;
        }
        // 同一 AppID 下（当前两个小程序共用一个测试 AppID），同一 openid 只能有一个有效绑定：
        // 绑定到新账号时解绑其他账号上的旧绑定，保证"患者端/医生端"切换测试时身份正确
        identityMapper.unbindOtherAccounts(HashUtil.sha256Hex(openid), appId, accountId);
        AccountIdentity identity = new AccountIdentity();
        identity.setAccountId(accountId);
        identity.setIdentityType("WECHAT_OPENID");
        identity.setProvider("WECHAT");
        identity.setAppId(appId);
        identity.setIdentityCipher(aesEncryptor.encrypt(openid));
        identity.setIdentityHash(HashUtil.sha256Hex(openid));
        identity.setVerifiedAt(LocalDateTime.now());
        identity.setBindStatus("有效");
        identityMapper.insert(identity);
    }

    private Account createPatientAccount(String phone) {
        String hmac = hmacSigner.sign(phone);
        Account account = new Account();
        account.setAccountNo("ACC" + System.currentTimeMillis());
        account.setNickname("用户" + phone.substring(phone.length() - 4));
        account.setStatus("NORMAL");
        account.setRegisterSource("MINI_PROGRAM");
        account.setPhoneCipher(aesEncryptor.encrypt(phone));
        account.setPhoneHmac(hmac);
        accountMapper.insert(account);
        accountMapper.grantDefaultPatientRole(account.getId());
        return account;
    }

    /** 自动注册微信账号（契约 #1）已废弃：2026-12-20 二次修订后未绑定 openid 一律返回 needBind，不再自动建临时账号 */

    private void checkStatus(Account account) {
        if (account == null || !"NORMAL".equals(account.getStatus())) {
            throw new BizException("账号不可用，请联系管理员");
        }
    }

    private void verifySmsCode(String phone, String smsCode, String scene) {
        if (smsCode == null || !smsCode.matches("\\d{6}")) {
            throw new BizException("请输入 6 位短信验证码");
        }
        AuthSmsCode sms = smsCodeMapper.selectLatest(hmacSigner.sign(phone), scene);
        if (sms == null || sms.getExpireTime() == null || sms.getExpireTime().isBefore(LocalDateTime.now())
                || sms.getUsedTime() != null) {
            throw new BizException("验证码已过期，请重新获取");
        }
        if (sms.getFailCount() != null && sms.getFailCount() >= MAX_SMS_FAIL) {
            throw new BizException("验证码错误次数过多，请重新获取");
        }
        if (!HashUtil.sha256Hex(smsCode).equals(sms.getCodeHash())) {
            // REQUIRES_NEW 独立事务记录失败次数：外层登录事务回滚（抛 400）时计数仍保留
            smsCodeService.incrFailCount(sms.getId());
            throw new BizException("验证码错误！");
        }
        if (smsCodeMapper.markUsed(sms.getId()) == 0) {
            throw new BizException("验证码已被使用，请重新获取");
        }
    }

    // ---------- 绑定令牌（HMAC 签名，10 分钟有效，无需建表） ----------

    private record BindPayload(String openid, String appId) {
    }

    private String issueBindToken(String openid, String appId) {
        long expires = System.currentTimeMillis() / 1000 + BIND_TOKEN_TTL_SECONDS;
        String payload = openid + "|" + appId + "|" + expires;
        String encoded = Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encoded + "." + hmacSigner.sign(payload);
    }

    private BindPayload parseBindToken(String bindToken) {
        if (bindToken == null || bindToken.isBlank()) {
            throw new BizException("绑定令牌缺失，请重新发起微信登录");
        }
        String[] parts = bindToken.split("\\.");
        if (parts.length != 2) {
            throw new BizException("绑定令牌格式错误");
        }
        String payload;
        try {
            payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new BizException("绑定令牌格式错误");
        }
        String expected = hmacSigner.sign(payload);
        if (!java.security.MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), parts[1].getBytes(StandardCharsets.UTF_8))) {
            throw new BizException("绑定令牌校验失败，请重新发起微信登录");
        }
        String[] fields = payload.split("\\|");
        if (fields.length != 3) {
            throw new BizException("绑定令牌格式错误");
        }
        long expires;
        try {
            expires = Long.parseLong(fields[2]);
        } catch (NumberFormatException e) {
            throw new BizException("绑定令牌格式错误");
        }
        if (expires < System.currentTimeMillis() / 1000) {
            throw new BizException("绑定令牌已过期，请重新发起微信登录");
        }
        return new BindPayload(fields[0], fields[1]);
    }

    private Long parseDoctorNo(String doctorId) {
        String trimmed = doctorId == null ? "" : doctorId.trim();
        if (trimmed.toUpperCase().startsWith("D")) {
            trimmed = trimmed.substring(1);
        }
        try {
            return Long.parseLong(trimmed);
        } catch (NumberFormatException e) {
            throw new BizException("医生ID格式不正确");
        }
    }
}
