package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 治疗项目分类（医生端 30 页"新增/删除分类"，ER 增量 #5） */
@Data
@TableName("treatment_item_category")
public class TreatmentItemCategory {

    @TableId(value = "分类ID", type = IdType.AUTO)
    private Long id;

    @TableField("分类名称")
    private String name;

    @TableField("排序号")
    private Integer sortNo;

    @TableField("是否启用")
    private Boolean enabled;

    @TableField("创建时间")
    private LocalDateTime createTime;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
