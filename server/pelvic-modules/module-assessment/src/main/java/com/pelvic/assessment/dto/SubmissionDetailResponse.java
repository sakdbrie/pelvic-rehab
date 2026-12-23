package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 患者端量表查看（后端实现逻辑-小程序患者端.md 第 11 节；含维度得分/标准分/结果解读） */
@Data
public class SubmissionDetailResponse {

    /** 量表名称 */
    private String cap;

    private List<Line> lines;

    private BigDecimal totalScore;

    /** 标准分（如 SAS/SDS 标准分，量表配置了标准分系数时返回） */
    private BigDecimal standardScore;

    /** 维度得分（有维度计分的量表） */
    private List<DimScore> dimensions;

    /** 结果解读（分数段命中时返回） */
    private String interpretation;

    @Data
    public static class Line {
        private String label;
        private String value;

        public Line(String label, String value) {
            this.label = label;
            this.value = value;
        }
    }

    @Data
    public static class DimScore {
        private String name;
        private BigDecimal score;

        public DimScore(String name, BigDecimal score) {
            this.name = name;
            this.score = score;
        }
    }
}
