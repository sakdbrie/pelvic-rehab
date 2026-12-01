package com.pelvic.system.service;

import com.pelvic.auth.mapper.AccountCredentialMapper;
import com.pelvic.auth.mapper.AuthSessionMapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.util.AesEncryptor;
import com.pelvic.common.security.AuthContext;
import com.pelvic.system.entity.SysOperateLog;
import com.pelvic.system.mapper.SysOperateLogMapper;
import com.pelvic.system.mapper.SystemUserMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * 管理员重置密码（后端实现逻辑.md 第 8 节，功能文档 01-06）：
 * 仅管理员可调用；对选中账号批量重置网页密码为默认密码 123456（与"添加医生"默认密码一致），
 * 并撤销其全部登录会话强制重新登录；重置后连续失败次数清零、锁定解除；写 sys_operate_log 审计。
 */
@Slf4j
@Service
public class PasswordResetService {

    /** 重置后的默认密码（与功能文档"添加医生"默认密码一致） */
    public static final String DEFAULT_PASSWORD = "123456";

    private static final String MODULE = "module-system";
    private static final String RESOURCE_TYPE = "account";
    private static final String URI = "/api/admin/v1/system/users/reset-password";

    @Autowired
    private SystemUserMapper systemUserMapper;
    @Autowired
    private AccountCredentialMapper credentialMapper;
    @Autowired
    private AuthSessionMapper authSessionMapper;
    @Autowired
    private SysOperateLogMapper sysOperateLogMapper;
    @Autowired
    private AesEncryptor aesEncryptor;
    @Autowired
    private PasswordEncoder passwordEncoder;

    /**
     * 批量重置选中账号的密码。
     *
     * @param userIds 用户编号列表（患者编号 或 D001 格式医生编号）
     * @return 实际重置的账号数量
     */
    @Transactional(rollbackFor = Exception.class)
    public int reset(List<String> userIds) {
        AuthContext ctx = AuthContext.require();
        if (!ctx.isAdmin()) {
            throw new BizException(403, "仅管理员可重置密码");
        }
        if (userIds == null || userIds.isEmpty()) {
            throw new BizException("请选择要重置密码的账号");
        }
        // 去重并解析为账号ID；已删除/不存在的编号静默跳过
        Set<Long> accountIds = new LinkedHashSet<>();
        for (String userId : userIds) {
            if (userId == null || userId.isBlank()) {
                continue;
            }
            Long accountId = systemUserMapper.selectAccountIdByUserId(userId.trim());
            if (accountId != null) {
                accountIds.add(accountId);
            }
        }
        if (accountIds.isEmpty()) {
            throw new BizException("所选账号不存在或已删除");
        }
        String hash = passwordEncoder.encode(DEFAULT_PASSWORD);
        for (Long accountId : accountIds) {
            String loginName = decryptPhone(systemUserMapper.selectPhoneCipherByAccountId(accountId));
            // 不存在凭证则新建，存在则覆盖哈希并清零失败次数/解除锁定（依赖账号ID唯一键的原子 upsert）
            credentialMapper.upsertReset(accountId, loginName, hash);
            // 重置后撤销该账号全部会话，强制重新登录
            authSessionMapper.revokeByAccountId(accountId);
        }
        writeOperateLog(ctx.getAccountId(), new ArrayList<>(accountIds));
        return accountIds.size();
    }

    /** 手机号密文解密为网页登录名（登录名即手机号）；解密失败返回账号编号兜底 */
    private String decryptPhone(String cipher) {
        if (cipher == null) {
            return "";
        }
        try {
            String phone = aesEncryptor.decrypt(cipher);
            return phone != null ? phone : "";
        } catch (Exception e) {
            log.warn("手机号解密失败（请检查 pelvic.encrypt.aes-key 与存量数据密钥一致性）");
            return "";
        }
    }

    private void writeOperateLog(Long operatorAccountId, List<Long> accountIds) {
        SysOperateLog logRow = new SysOperateLog();
        logRow.setAccountId(operatorAccountId);
        logRow.setModule(MODULE);
        logRow.setResourceType(RESOURCE_TYPE);
        logRow.setResourceId(String.join(",", accountIds.stream().map(String::valueOf).toList()));
        logRow.setAction("UPDATE");
        logRow.setResult("SUCCESS");
        logRow.setReason("重置密码");
        logRow.setMethod("POST");
        logRow.setUri(URI);
        sysOperateLogMapper.insert(logRow);
    }
}
