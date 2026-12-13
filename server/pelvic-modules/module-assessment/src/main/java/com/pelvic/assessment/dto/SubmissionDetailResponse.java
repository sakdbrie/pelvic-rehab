package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 患者端量表查看（后端实现逻辑-小程序患者端.md 第 11 节） */
@Data
public class SubmissionDetailResponse {

    /** 量表名称 */
    private String cap;

    private List<Line> lines;

    private BigDecimal totalScore;

    @Data
    public static class Line {
        private String label;
        private String value;

        public Line(String label, String value) {
            this.label = label;
            this.value = value;
        }
    }
}
