package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 量表题目选项 */
@Data
@TableName("questionnaire_option")
public class QuestionnaireOption {

    @TableId(value = "选项ID", type = IdType.AUTO)
    private Long id;

    @TableField("题目ID")
    private Long questionId;

    @TableField("选项文字")
    private String text;

    @TableField("选项分值")
    private BigDecimal score;

    @TableField("排序号")
    private Integer sortNo;

    @TableField("字典组合ID")
    private Long dictGroupId;

    @TableField("逻辑删除")
    private Boolean deleted;

    @TableField("创建时间")
    private LocalDateTime createTime;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
