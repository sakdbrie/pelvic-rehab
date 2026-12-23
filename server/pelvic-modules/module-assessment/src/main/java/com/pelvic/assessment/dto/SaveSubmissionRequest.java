package com.pelvic.assessment.dto;

import lombok.Data;

import java.util.List;

/** 保存/提交量表答案（后端实现逻辑-小程序患者端.md 第 10 节）
 * scaleId：保存草稿时必填（服务层校验）；提交时由填写记录推导、可不传 */
@Data
public class SaveSubmissionRequest {

    private Long scaleId;

    private List<Answer> answers;

    @Data
    public static class Answer {
        private Long questionId;

        /** 矩阵题：行/列ID（非矩阵题为空） */
        private Long rowId;
        private Long colId;

        /** 单选/多选：选中的选项ID列表 */
        private List<Long> optionIds;

        /** 文本/数值题：文本或数值答案 */
        private String textValue;
    }
}
