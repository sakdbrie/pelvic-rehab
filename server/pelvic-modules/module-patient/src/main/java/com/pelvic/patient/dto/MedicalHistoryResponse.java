package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 病史回填/只读展示（GET /patient/v1/profile 的 medicalHistory；字段与 MedicalHistoryRequest 对齐） */
@Data
public class MedicalHistoryResponse {

    /** 否 / 是 */
    private String menopause;
    private Integer cycleDays;
    private Integer menstruationDays;
    /** 无 / 有 */
    private String dysmenorrhea;
    private Integer menopauseAge;
    /** YYYY-MM */
    private String lastMenstrualYearMonth;

    /** 正常 / 便秘 / 大便失禁 */
    private String stool;
    /** 正常 / 尿痛 / 尿失禁 / 尿频尿急 / 尿潴留 */
    private String urine;
    private BigDecimal sexFreq;
    /** 次 / 月 */
    private String sexFreqUnit;
    /** 无 / 有（冶游史） */
    private String promiscuity;
    /** 无 / 有（手术史状态） */
    private String surgery;
    /** 无 / 有（既往史状态） */
    private String pastHistory;
}
