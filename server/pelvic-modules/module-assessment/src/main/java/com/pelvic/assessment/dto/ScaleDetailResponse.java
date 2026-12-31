package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 患者端量表详情（含题目与选项，后端实现逻辑-小程序患者端.md 第 10 节；矩阵题含行/列） */
@Data
public class ScaleDetailResponse {

    private Long id;
    private String name;
    private String description;
    private List<Question> questions;

    @Data
    public static class Question {
        private Long id;
        /** 题号（小程序内从 1 起连续编号；无题号时为空字符串，前端不显示序号） */
        private String no;
        private String text;
        /** 单选 / 多选 / 数值 / 文本 / 矩阵 */
        private String type;
        private Boolean required;
        private List<Option> options;
        /** 矩阵题行 */
        private List<Row> rows;
        /** 矩阵题列 */
        private List<Col> cols;
    }

    @Data
    public static class Option {
        private Long id;
        private String text;
        private BigDecimal score;
    }

    @Data
    public static class Row {
        private Long id;
        private String text;
    }

    @Data
    public static class Col {
        private Long id;
        private String text;
    }
}
