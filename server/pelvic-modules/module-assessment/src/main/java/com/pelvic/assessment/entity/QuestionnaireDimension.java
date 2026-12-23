package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;

/** 量表计分维度（如 FSFI 六个领域、PFDI-20 三个栏目、PFIQ-7 三个部位、PSQI 七个成分） */
@Data
@TableName("questionnaire_dimension")
public class QuestionnaireDimension {

    @TableId(value = "维度ID", type = IdType.AUTO)
    private Long id;

    @TableField("量表ID")
    private Long scaleId;

    @TableField("维度名称")
    private String name;

    /** 求和 / 求和×系数 / 平均×25 / 自定义 / 不计分（自定义=代码内计分，如 PSQI） */
    @TableField("计分方式")
    private String method;

    /** 维度系数（计分方式=求和×系数时用） */
    @TableField("维度系数")
    private BigDecimal factor;

    /** 是否计入总分 */
    @TableField("是否计入总分")
    private Boolean inTotal;

    @TableField("排序号")
    private Integer sortNo;
}
