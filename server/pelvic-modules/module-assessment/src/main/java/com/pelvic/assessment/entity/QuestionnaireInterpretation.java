package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;

/** 量表结果解读（分数段，如 PHQ-9 0-4分 无抑郁；适用分值=总分/标准分/维度） */
@Data
@TableName("questionnaire_interpretation")
public class QuestionnaireInterpretation {

    @TableId(value = "解读ID", type = IdType.AUTO)
    private Long id;

    @TableField("量表ID")
    private Long scaleId;

    /** 总分 / 标准分 / 维度 */
    @TableField("适用分值")
    private String scoreTarget;

    /** 适用分值=维度时的维度ID */
    @TableField("维度ID")
    private Long dimensionId;

    @TableField("分值下限")
    private BigDecimal min;

    @TableField("分值上限")
    private BigDecimal max;

    @TableField("结论文案")
    private String text;

    @TableField("排序号")
    private Integer sortNo;
}
