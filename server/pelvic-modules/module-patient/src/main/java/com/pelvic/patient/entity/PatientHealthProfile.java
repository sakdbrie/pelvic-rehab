package com.pelvic.patient.entity;

import com.baomidou.mybatisplus.annotation.FieldStrategy;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 患者健康档案（与患者一对一，仅保留最新通用自填资料）；
 * 月经史、孕产史等女性专属信息分表保存（menstrual_history / obstetric_history）。
 */
@Data
@TableName("patient_health_profile")
public class PatientHealthProfile {

    /** 健康档案ID（PK/FK，等于患者ID，一对一） */
    @TableId(value = "健康档案ID", type = IdType.AUTO)
    private Long id;

    @TableField("患者ID")
    private Long patientId;

    @TableField("既往运动情况")
    private String exerciseHistory;

    /** 正常 / 便秘 / 大便失禁 */
    @TableField("大便情况")
    private String stool;

    /** 正常 / 尿痛 / 尿失禁 / 尿频尿急 / 尿潴留 */
    @TableField("小便情况")
    private String urine;

    @TableField("性生活频率次每周")
    private BigDecimal sexFrequencyWeekly;

    @TableField("性生活频率次每月")
    private BigDecimal sexFrequencyMonthly;

    /** 冶游史（1=有） */
    @TableField("冶游史")
    private Boolean promiscuityHistory;

    /** 无 / 有 */
    @TableField("既往史状态")
    private String pastHistoryStatus;

    /** 无 / 有 */
    @TableField("手术史状态")
    private String surgeryStatus;

    /** 无 / 有（仅男患者） */
    @TableField("男性性功能障碍状态")
    private String maleSexualDysfunctionStatus;

    @TableField("吸烟支每天")
    private BigDecimal smokingPerDay;

    @TableField("饮酒ml每天")
    private BigDecimal alcoholMlPerDay;

    @TableField("茶咖啡ml每天")
    private BigDecimal teaCoffeeMlPerDay;

    @TableField("久坐小时每天")
    private BigDecimal sedentaryHoursPerDay;

    @TableField("久站小时每天")
    private BigDecimal standingHoursPerDay;

    @TableField("其他习惯")
    private String otherHabits;

    /** 逻辑删除（1=已删除） */
    @TableField("逻辑删除")
    private Integer deleted;

    @TableField(value = "创建时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime createTime;

    @TableField(value = "更新时间", insertStrategy = FieldStrategy.NEVER, updateStrategy = FieldStrategy.NEVER)
    private LocalDateTime updateTime;
}
