package com.pelvic.system.service;

import com.pelvic.common.web.audit.AuditLogWriter;
import com.pelvic.common.web.audit.OperateLogRecord;
import com.pelvic.system.entity.SysOperateLog;
import com.pelvic.system.mapper.SysOperateLogMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 操作日志写入器实现：把 OperateLogAspect 组装好的记录落 sys_operate_log 表
 * （验收标准"应查询哪个日志"列的数据来源）。
 */
@Service
public class AuditLogWriterImpl implements AuditLogWriter {

    @Autowired
    private SysOperateLogMapper sysOperateLogMapper;

    @Override
    public void write(OperateLogRecord record) {
        SysOperateLog log = new SysOperateLog();
        log.setAccountId(record.getAccountId());
        log.setPatientId(record.getPatientId());
        log.setModule(record.getModule());
        log.setResourceType(record.getResourceType());
        log.setResourceId(record.getResourceId());
        log.setAction(record.getAction());
        log.setResult(record.getResult());
        log.setReason(record.getReason());
        log.setMethod(record.getMethod());
        log.setUri(record.getPath());
        log.setParams(record.getParams());
        log.setCostMs(record.getCostMs());
        log.setIp(record.getIp());
        sysOperateLogMapper.insert(log);
    }
}
