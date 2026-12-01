package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;

/** 一般视诊（男女通用检查模块，每检查最多一条） */
@Data
@TableName("general_inspection")
public class GeneralInspection {

    @TableId(value = "视诊ID", type = IdType.AUTO)
    private Long id;

    @TableField("检查ID")
    private Long examinationId;

    @TableField("精神面貌")
    private String mentalState;

    @TableField("步行情况")
    private String gait;

    @TableField("步行异常描述")
    private String gaitAbnormalDesc;

    @TableField("畸形部位")
    private String deformitySite;

    @TableField("肿胀部位")
    private String swellingSite;

    @TableField("疤痕部位及大小")
    private String scarSiteSize;

    @TableField("瘀斑部位及大小")
    private String ecchymosisSiteSize;

    @TableField("肛周生殖器肤色")
    private String perianalGenitalSkinColor;

    @TableField("肛周皮疹分泌物")
    private String perianalRashDischarge;

    @TableField("分泌物颜色")
    private String dischargeColor;

    @TableField("分泌物质地")
    private String dischargeTexture;

    @TableField("分泌物气味")
    private String dischargeSmell;

    @TableField("毛发分布")
    private String hairDistribution;

    @TableField("直肠脱垂长度cm")
    private BigDecimal rectalProlapseLengthCm;

    @TableField("痔疮情况")
    private String hemorrhoids;
}
