package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.FieldStrategy;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** 辅助检查记录（按检查类型逐条记录：盆底超声 / X-Ray / 尿动力学检查 / 其他检查） */
@Data
@TableName("auxiliary_examination")
public class AuxiliaryExamination {

    @TableId(value = "辅助检查ID", type = IdType.AUTO)
    private Long id;

    @TableField("检查ID")
    private Long examinationId;

    @TableField("检查类型")
    private String examType;

    @TableField("检查日期")
    private LocalDate examDate;

    @TableField("检查结果或说明")
    private String result;

    @TableField(value = "创建时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime createTime;
}
