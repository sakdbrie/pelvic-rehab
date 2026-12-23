package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 医生端量表编辑回显（后端实现逻辑-小程序医生端.md 第 6 节） */
@Data
public class DoctorScaleDetailResponse {

    private Long id;
    private String name;
    private String code;
    private String description;
    private String scoringNote;
    private List<Question> questions;

    @Data
    public static class Question {
        private Long id;
        private String title;
        private String type;
        private Boolean required;
        private List<Option> options;

        public Question(Long id, String title, String type, Boolean required, List<Option> options) {
            this.id = id;
            this.title = title;
            this.type = type;
            this.required = required;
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
