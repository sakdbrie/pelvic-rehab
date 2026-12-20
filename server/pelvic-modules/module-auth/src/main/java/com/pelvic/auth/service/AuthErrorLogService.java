package com.pelvic.auth.service;

import com.pelvic.common.security.AuthContext;
import com.pelvic.common.web.audit.ErrorLogRecord;
import com.pelvic.common.web.audit.ErrorLogWriter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * 认证安全事件错误日志（落 sys_error_log）：
 * 换绑占用拒绝等安全事件必须落库供人工处理，但调用方整体在 @Transactional 内、随后抛
 * BizException 回滚——若随主事务写会被一起回滚，必须独立事务（REQUIRES_NEW）落库；
 * 且须单独成 Bean（同一 Service 内自调用不走事务代理）。写入失败不影响主流程。
 */
@Slf4j
@Service
public class AuthErrorLogService {

    @Autowired
    private ErrorLogWriter errorLogWriter;

    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public void writeBindError(AuthContext ctx, String message) {
        try {
            ErrorLogRecord record = new ErrorLogRecord();
            record.setAccountId(ctx.getAccountId());
            record.setMethod("POST");
            record.setUri("/api/patient/v1/auth/bind-phone");
            record.setClientType(ctx.getClientType());
            record.setExceptionType("BizException");
            record.setMessage(message);
            errorLogWriter.write(record);
        } catch (Exception e) {
            log.warn("写 sys_error_log 失败：{}", e.getMessage());
        }
    }
}
