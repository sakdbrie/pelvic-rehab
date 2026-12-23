package com.pelvic.common.web.audit;

import lombok.Data;

/** 操作日志记录（写入 sys_operate_log 的参数载体） */
@Data
public class OperateLogRecord {

    private Long accountId;
    private Long patientId;
    private String module;
    private String resourceType;
    private String resourceId;
    private String action;
    private String result;
    private String reason;
    private String method;
    private String path;
    private String params;
    private Integer costMs;
    private String ip;
}
