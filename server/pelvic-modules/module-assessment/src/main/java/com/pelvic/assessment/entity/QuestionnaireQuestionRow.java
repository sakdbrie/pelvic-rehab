package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/** 量表矩阵题行（如 PFIQ-7 的 7 项活动、PSQI 条目5 的 a~j 子条目） */
@Data
@TableName("questionnaire_question_row")
public class QuestionnaireQuestionRow {

    @TableId(value = "题目行ID", type = IdType.AUTO)
    private Long id;

    @TableField("题目ID")
    private Long questionId;

    @TableField("行文字")
    private String text;

    @TableField("排序号")
    private Integer sortNo;

    @TableField("逻辑删除")
    private Boolean deleted;
}
