package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 治疗项目 */
@Data
@TableName("treatment_item")
public class TreatmentItem {

    @TableId(value = "项目ID", type = IdType.AUTO)
    private Long id;

    @TableField("分类ID")
    private Long categoryId;

    @TableField("项目名称")
    private String name;

    /** 冗余展示列，随分类ID维护 */
    @TableField("项目分类")
    private String categoryName;

    @TableField("项目说明及适应症")
    private String description;

    @TableField("治疗时长分钟")
    private Integer durationMinutes;

    /** 单独预约 / 可并行 */
    @TableField("预约方式")
    private String reservationType;

    @TableField("同时预约人数上限")
    private Integer capacity;

    @TableField("是否启用")
    private Boolean enabled;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
