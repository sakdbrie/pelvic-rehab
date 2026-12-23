package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 答案详情行（Mapper 查询结果） */
@Data
public class AnswerDetailRow {

    private Long answerId;
    private Long questionId;
    private String questionNo;
    private String title;
    private String textValue;
    private BigDecimal score;
    /** 矩阵题行/列ID */
    private Long rowId;
    private Long colId;
}
