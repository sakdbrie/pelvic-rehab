package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.FieldStrategy;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 临床用药记录（按检查逐条记录） */
@Data
@TableName("examination_medication")
public class ExaminationMedication {

    @TableId(value = "用药记录ID", type = IdType.AUTO)
    private Long id;

    @TableField("检查ID")
    private Long examinationId;

    /** 阴道炎 / 精神科药物 / 甲状腺类药物 / 高血压药物 / 糖尿病药物 / 泌尿系统药物 / 抑制妊娠反应药物 / 神经系统药物 / HRT类药物 / 其他 */
    @TableField("用药类别")
    private String category;

    /** "其他"类别可填写具体药名 */
    @TableField("药物名称或说明")
    private String nameOrDescription;

    @TableField(value = "创建时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime createTime;
}
