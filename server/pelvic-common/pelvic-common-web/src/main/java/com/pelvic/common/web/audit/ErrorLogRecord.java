package com.pelvic.common.web.audit;

import lombok.Data;

/** 错误日志记录（写入 sys_error_log 的参数载体） */
@Data
public class ErrorLogRecord {

    private Long accountId;
    private String method;
    private String uri;
    private String params;
    private String clientType;
    private String exceptionType;
    private String message;
    private String stackSummary;
    private String ip;
}
