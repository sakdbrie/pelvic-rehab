package com.pelvic.notify.dto;

import lombok.Data;

/** 医生工作台摘要（后端实现逻辑-小程序医生端.md 第 2 节） */
@Data
public class WorkbenchSummaryResponse {

    private String doctorName;
    private String department;
    private Long unread;
}
