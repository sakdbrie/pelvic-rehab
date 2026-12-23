package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 量表（后端实现逻辑-小程序患者端.md 第 9~11 节 / 医生端第 5~6 节） */
@Data
@TableName("questionnaire")
public class Questionnaire {

    @TableId(value = "量表ID", type = IdType.AUTO)
    private Long id;

    @TableField("量表编码")
    private String code;

    @TableField("量表名称")
    private String name;

    @TableField("量表说明")
    private String description;

    @TableField("计分说明")
    private String scoringNote;

    /** 标准分系数（如 SAS/SDS ×1.25：标准分=总分×系数） */
    @TableField("标准分系数")
    private BigDecimal standardMultiplier;

    /** 草稿 / 已发布 / 停用 */
    @TableField("状态")
    private String status;

    @TableField("发布时间")
    private LocalDateTime publishTime;

    @TableField("创建人账号ID")
    private Long creatorAccountId;

    @TableField("逻辑删除")
    private Boolean deleted;

    @TableField("创建时间")
    private LocalDateTime createTime;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
