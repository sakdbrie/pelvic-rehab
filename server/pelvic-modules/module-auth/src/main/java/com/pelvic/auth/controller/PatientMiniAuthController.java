package com.pelvic.auth.controller;

import com.pelvic.auth.dto.BindPhoneRequest;
import com.pelvic.auth.dto.MiniLoginResponse;
import com.pelvic.auth.dto.PhoneExchangeRequest;
import com.pelvic.auth.dto.PhoneExchangeResponse;
import com.pelvic.auth.dto.SessionInfoResponse;
import com.pelvic.auth.dto.SmsCodeRequest;
import com.pelvic.auth.dto.SmsLoginRequest;
import com.pelvic.auth.dto.WechatLoginRequest;
import com.pelvic.auth.service.AccountSecurityService;
import com.pelvic.auth.service.MiniAuthService;
import com.pelvic.auth.service.SmsCodeService;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.security.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 患者端认证接口（后端实现逻辑-小程序患者端.md 第 2、18 节；前缀 /api/patient/v1/auth/**） */
@RestController
@RequestMapping("/patient/v1/auth")
public class PatientMiniAuthController {

    @Autowired
    private SmsCodeService smsCodeService;
    @Autowired
    private MiniAuthService miniAuthService;
    @Autowired
    private AccountSecurityService accountSecurityService;
    @Autowired
    private AuthService authService;

    /** 发送验证码（复用网页后台验证码服务；scene 不传默认 LOGIN，契约 #C） */
    @PostMapping("/sms-code")
    public Result<Void> sendSmsCode(@Valid @RequestBody SmsCodeRequest request, HttpServletRequest httpRequest) {
        String scene = request.getScene() == null || request.getScene().isBlank() ? "LOGIN" : request.getScene();
        smsCodeService.send(request.getPhone(), scene, clientIp(httpRequest));
        return Result.ok();
    }

    /** 微信登录（契约 #E）：已绑定→token；未绑定→needBind=true+bindToken（10 分钟，绑定前置 01 页，不再自动注册临时账号） */
    @PostMapping("/wechat/login")
    public Result<MiniLoginResponse> wechatLogin(@Valid @RequestBody WechatLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientWechatLogin(request.getCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 验证码登录（契约 #2）：手机号 + 验证码直登手机号账号，不读不写微信绑定 */
    @PostMapping("/login/sms")
    public Result<MiniLoginResponse> smsLogin(@Valid @RequestBody SmsLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientSmsLogin(request.getPhone(), request.getSmsCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /**
     * 绑定手机号（契约 #B 双模式，白名单路径）：
     * bindToken 模式=01 页新用户绑定/合并（未登录）；登录 token 模式=02 页重新绑定换绑（白名单路径拦截器不解析，
     * 此处手动解析 Bearer token；无 token 或失效时服务内 401）。
     */
    @PostMapping("/bind-phone")
    public Result<MiniLoginResponse> bindPhone(@Valid @RequestBody BindPhoneRequest request, HttpServletRequest httpRequest) {
        String bearer = bearerToken(httpRequest);
        AuthContext ctx = bearer == null ? null : authService.parse(bearer);
        return Result.ok(miniAuthService.patientBindBySms(request.getPhone(), request.getSmsCode(),
                request.getPhoneCode(), request.getBindToken(), ctx, clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /**
     * getPhoneNumber code 换手机号（契约 #A，白名单路径双凭证 #25）：
     * 登录 token 或 needBind bindToken 二选一（手工鉴权，与 bind-phone 同模式）——bindToken 模式仅解析
     * openid/appId（不查账号、不消费令牌），供 01 页确认弹窗 needBind 选号展示号码；两者皆无 → HTTP 401。
     */
    @PostMapping("/phone")
    public Result<PhoneExchangeResponse> exchangePhone(@Valid @RequestBody PhoneExchangeRequest request, HttpServletRequest httpRequest) {
        String bearer = bearerToken(httpRequest);
        AuthContext ctx = bearer == null ? null : authService.parse(bearer);
        return Result.ok(miniAuthService.exchangePhone(request.getCode(), request.getBindToken(), ctx));
    }

    /** 登录态校验与启动分流（契约 #4，需登录、不在白名单）：{accountId, hasPatientProfile} */
    @GetMapping("/session")
    public Result<SessionInfoResponse> session() {
        Long accountId = AuthContext.require().getAccountId();
        return Result.ok(miniAuthService.patientSessionInfo(accountId));
    }

    /** 退出登录（功能文档 16-03：撤销当前会话） */
    @PostMapping("/logout")
    public Result<Void> logout() {
        accountSecurityService.logout();
        return Result.ok();
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String bearerToken(HttpServletRequest request) {
        String authorization = request.getHeader("Authorization");
        if (authorization != null && authorization.startsWith("Bearer ")) {
            return authorization.substring(7);
        }
        return null;
    }
}
