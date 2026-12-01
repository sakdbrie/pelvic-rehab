package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.FieldStrategy;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 月经史（女性专属，每位患者最多一条） */
@Data
@TableName("menstrual_history")
public class MenstrualHistory {

    @TableId(value = "月经史ID", type = IdType.AUTO)
    private Long id;

    @TableField("患者ID")
    private Long patientId;

    /** 是否绝经（1=是） */
    @TableField("是否绝经")
    private Boolean menopause;

    @TableField("月经持续天数")
    private Integer menstruationDays;

    @TableField("月经周期天数")
    private Integer cycleDays;

    /** 痛经是否存在（1=有） */
    @TableField("痛经是否存在")
    private Boolean dysmenorrheaExists;

    @TableField("痛经VAS")
    private Integer dysmenorrheaVas;

    /** 末次月经年月（YYYY-MM，CHAR(7)） */
    @TableField("末次月经年月")
    private String lastMenstrualYearMonth;

    @TableField("绝经年龄")
    private Integer menopauseAge;

    @TableField(value = "创建时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime createTime;

    @TableField(value = "更新时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime updateTime;
}
