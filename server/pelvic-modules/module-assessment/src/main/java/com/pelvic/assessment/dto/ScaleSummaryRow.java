package com.pelvic.assessment.dto;

import lombok.Data;

import java.time.LocalDateTime;

/** 患者端量表列表行（后端实现逻辑-小程序患者端.md 第 9 节） */
@Data
public class ScaleSummaryRow {

    private Long id;
    private String name;

    /** "最近填写：YYYY-MM-DD" / "最近填写：—"（服务层组装） */
    private String last;

    /** 最近填写时间查询行 */
    @Data
    public static class LastTimeRow {
        private Long scaleId;
        private LocalDateTime lastTime;
    }
}
