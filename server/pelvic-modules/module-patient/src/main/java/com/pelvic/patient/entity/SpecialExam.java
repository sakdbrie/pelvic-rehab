package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/** 特殊检查（布尔：true=阳性(+)，false=阴性(-)） */
@Data
@TableName("special_exam")
public class SpecialExam {

    @TableId(value = "特殊检查ID", type = IdType.AUTO)
    private Long id;

    @TableField("检查ID")
    private Long examinationId;

    @TableField("泌尿生殖测试")
    private Boolean urogenitalTest;

    @TableField("疤痕试验")
    private Boolean scarTest;

    @TableField("4字试验左")
    private Boolean faberLeft;

    @TableField("4字试验右")
    private Boolean faberRight;

    @TableField("骨盆分离试验")
    private Boolean pelvicSeparation;

    @TableField("骨盆挤压试验")
    private Boolean pelvicCompression;

    @TableField("骶骨下压试验")
    private Boolean sacralCompression;

    @TableField("股骨冲击试验")
    private Boolean femoralImpaction;

    @TableField("直腿抬高试验")
    private Boolean straightLegRaise;

    @TableField("直腿抬高加强试验")
    private Boolean straightLegRaiseReinforced;

    @TableField("广泛性触诊试验")
    private Boolean palpationTest;

    @TableField("其他")
    private String other;
}
