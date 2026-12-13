package com.pelvic.assessment.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/** 保存/提交量表答案（后端实现逻辑-小程序患者端.md 第 10 节） */
@Data
public class SaveSubmissionRequest {

    @NotNull(message = "缺少量表ID")
    private Long scaleId;

    private List<Answer> answers;

    @Data
    public static class Answer {
        private Long questionId;

        /** 单选/多选：选中的选项ID列表 */
        private List<Long> optionIds;

        /** 文本/数值题：文本或数值答案 */
        private String textValue;
    }
}
