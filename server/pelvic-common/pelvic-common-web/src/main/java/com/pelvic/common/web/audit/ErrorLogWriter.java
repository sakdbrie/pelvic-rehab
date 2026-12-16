package com.pelvic.common.web.audit;

/**
 * 错误日志写入器（SPI）。实现位于 module-system（ErrorLogWriterImpl）：
 * 落 sys_error_log 表，返回错误日志ID（用于响应中的错误编号）。
 */
public interface ErrorLogWriter {

    Long write(ErrorLogRecord record);
}
