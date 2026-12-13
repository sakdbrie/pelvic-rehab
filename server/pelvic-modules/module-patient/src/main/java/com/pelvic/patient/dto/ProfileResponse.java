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
    /** 既往运动情况（健康档案） */
    private String exerciseHistory;
}
