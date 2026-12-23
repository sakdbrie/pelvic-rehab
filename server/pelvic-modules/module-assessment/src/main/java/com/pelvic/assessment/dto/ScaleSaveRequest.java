package com.pelvic.assessment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 医生端新建/修改量表（后端实现逻辑-小程序医生端.md 第 6 节） */
@Data
public class ScaleSaveRequest {

    @NotBlank(message = "请输入量表名称")
    private String name;

    private String description;

    private List<Question> questions;

    @Data
    public static class Question {
        private String title;
        private List<Option> options;
    }

    @Data
    public static class Option {
        private String text;
        private BigDecimal score;
    }
}
