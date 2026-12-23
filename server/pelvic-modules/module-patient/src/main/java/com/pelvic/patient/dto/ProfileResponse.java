package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 患者档案（GET /patient/v1/profile；16 个人中心/首页问候语数据源） */
@Data
public class ProfileResponse {

    private Long patientId;
    private String name;
    private String gender;
    private String birthYearMonth;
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
}
