package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/** 量表矩阵题列（如 PFIQ-7 的膀胱/肠道/阴道三个部位，列可归属计分维度） */
@Data
@TableName("questionnaire_question_col")
public class QuestionnaireQuestionCol {

    @TableId(value = "题目列ID", type = IdType.AUTO)
    private Long id;

    @TableField("题目ID")
    private Long questionId;

    @TableField("列文字")
    private String text;

    /** 列计分归属维度ID（FK questionnaire_dimension） */
    @TableField("维度ID")
    private Long dimensionId;

    @TableField("排序号")
    private Integer sortNo;

    @TableField("逻辑删除")
    private Boolean deleted;
}
