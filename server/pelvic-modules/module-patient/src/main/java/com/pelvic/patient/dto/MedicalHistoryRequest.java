package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 18 病史保存（后端实现逻辑-小程序患者端.md 第 20 节；字段以数据库为准，ICD-11 分类暂不落库） */
@Data
public class MedicalHistoryRequest {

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
