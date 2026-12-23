package com.pelvic.training.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/** 训练分类 */
@Data
@TableName("training_category")
public class TrainingCategory {

    @TableId(value = "分类ID", type = IdType.AUTO)
    private Long id;

    @TableField("父分类ID")
    private Long parentId;

    @TableField("分类名称")
    private String name;

    /** 运动训练 / 盆底训练 */
    @TableField("训练模块")
    private String module;

    @TableField("排序号")
    private Integer sortNo;
}
