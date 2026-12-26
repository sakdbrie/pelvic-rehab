package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 患者档案（GET /patient/v1/profile；16 个人中心/首页问候语数据源） */
@Data
public class ProfileResponse {

    private Long patientId;
    private String name;
    private String gender;
    /** 出生年月（YYYY-MM，兼容旧版小程序；取出生日期前 7 位） */
    private String birthYearMonth;
    /** 出生日期（YYYY-MM-DD） */
    private String birthday;
    /** 年龄（按出生日期计算周岁；无法解析为 null） */
    private Integer age;
    private BigDecimal heightCm;
    private BigDecimal weightKg;
    private String hospitalNo;
    private String marriage;
    private String education;
    private String job;
    /** 脱敏手机号，如 138****0000 */
    private String phoneMask;
    /** 完整手机号（本人账号，2026-12-20 新增；解密失败或非 11 位为 null，前端回退脱敏 phoneMask 展示） */
    private String phoneFull;
    /** 既往运动情况（健康档案） */
    private String exerciseHistory;
    /** 生活习惯（字段名与 BasicInfoRequest 一致；单位：久坐/久站 h/天、抽烟 支/天、喝酒/茶咖啡 ml/天） */
    private BigDecimal sitHours;
    private BigDecimal standHours;
    private BigDecimal drinkCount;
    private BigDecimal smokeCount;
    private BigDecimal teaCoffeeCount;
    /** 病史（18 页回填/只读展示，无记录为 null） */
    private MedicalHistoryResponse medicalHistory;
    /** 孕产情况（19 页回填/只读展示，无记录为 null） */
    private PregnancyResponse pregnancy;
}
