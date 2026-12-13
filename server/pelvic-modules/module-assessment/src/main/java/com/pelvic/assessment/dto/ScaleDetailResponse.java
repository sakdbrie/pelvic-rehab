package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 患者端量表详情（含题目与选项，后端实现逻辑-小程序患者端.md 第 10 节） */
@Data
public class ScaleDetailResponse {

    private Long id;
    private String name;
    private String description;
    private List<Question> questions;

    @Data
    public static class Question {
        private Long id;
        private String text;
        private List<Option> options;

        public Question(Long id, String text, List<Option> options) {
            this.id = id;
            this.text = text;
            this.options = options;
        }
    }

    @Data
    public static class Option {
        private Long id;
        private String text;
        private BigDecimal score;

        public Option(Long id, String text, BigDecimal score) {
            this.id = id;
            this.text = text;
            this.score = score;
        }
    }
}
