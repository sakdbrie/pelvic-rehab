package com.pelvic.common.web.audit;

/**
 * 操作日志写入器（SPI）。实现位于 module-system（AuditLogWriterImpl）：
 * 用 SysOperateLogMapper 落 sys_operate_log 表。
 */
public interface AuditLogWriter {

    void write(OperateLogRecord record);
}
