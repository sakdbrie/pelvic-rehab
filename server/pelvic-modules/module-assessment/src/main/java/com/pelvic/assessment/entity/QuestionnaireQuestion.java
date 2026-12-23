package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 量表题目 */
@Data
@TableName("questionnaire_question")
public class QuestionnaireQuestion {

    @TableId(value = "题目ID", type = IdType.AUTO)
    private Long id;

    @TableField("量表ID")
    private Long scaleId;

    @TableField("题号")
    private String questionNo;

    @TableField("题目内容")
    private String title;

    /** 单选 / 多选 / 数值 / 文本 / 矩阵 */
    @TableField("题型")
    private String type;

    @TableField("是否必答")
    private Boolean required;

    @TableField("是否反向计分")
    private Boolean reverseScored;

    /** 计分维度ID（FK questionnaire_dimension，矩阵列另有列维度ID） */
    @TableField("维度ID")
    private Long dimensionId;

    @TableField("排序号")
    private Integer sortNo;

    @TableField("逻辑删除")
    private Boolean deleted;

    @TableField("创建时间")
    private LocalDateTime createTime;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
