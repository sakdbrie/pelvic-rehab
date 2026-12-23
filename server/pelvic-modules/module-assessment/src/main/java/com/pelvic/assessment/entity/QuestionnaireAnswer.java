package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 量表答案 */
@Data
@TableName("questionnaire_answer")
public class QuestionnaireAnswer {

    @TableId(value = "答案ID", type = IdType.AUTO)
    private Long id;

    @TableField("填写记录ID")
    private Long submissionId;

    @TableField("题目ID")
    private Long questionId;

    /** 矩阵题行ID（FK questionnaire_question_row） */
    @TableField("题目行ID")
    private Long rowId;

    /** 矩阵题列ID（FK questionnaire_question_col） */
    @TableField("题目列ID")
    private Long colId;

    @TableField("文本或数值答案")
    private String textValue;

    @TableField("得分")
    private BigDecimal score;

    @TableField("创建时间")
    private LocalDateTime createTime;
}
