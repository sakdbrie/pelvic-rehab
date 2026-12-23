package com.pelvic.system.service;

import com.pelvic.common.web.audit.ErrorLogRecord;
import com.pelvic.common.web.audit.ErrorLogWriter;
import com.pelvic.system.entity.SysErrorLog;
import com.pelvic.system.mapper.SysErrorLogMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 错误日志写入器实现：落 sys_error_log 表，返回错误日志ID（响应中的错误编号）。
 */
@Service
public class ErrorLogWriterImpl implements ErrorLogWriter {

    @Autowired
    private SysErrorLogMapper sysErrorLogMapper;

    @Override
    public Long write(ErrorLogRecord record) {
        SysErrorLog log = new SysErrorLog();
        log.setAccountId(record.getAccountId());
        log.setMethod(record.getMethod());
        log.setUri(record.getUri());
        log.setParams(record.getParams());
        log.setClientType(record.getClientType());
        log.setExceptionType(record.getExceptionType());
        log.setMessage(record.getMessage());
        log.setStackSummary(record.getStackSummary());
        log.setIp(record.getIp());
        sysErrorLogMapper.insert(log);
        return log.getId();
    }
}
