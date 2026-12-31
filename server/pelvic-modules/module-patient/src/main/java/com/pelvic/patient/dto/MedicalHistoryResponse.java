package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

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
    /** 女性性功能障碍（ICD-11 分类多选，固定项） */
    private List<String> icd11Items;
    /** 女性性功能障碍-其他（文本） */
    private String icd11Other;
    /** 男性性功能障碍多选（固定项） */
    private List<String> maleDysfunctionItems;
    /** 男性性功能障碍-其他（文本） */
    private String maleDysfunctionOther;
    /** 既往史多选（固定项） */
    private List<String> pastHistoryItems;
    /** 既往史-其他（文本） */
    private String pastHistoryOther;
    /** 无 / 有（腔镜手术）+ 手术年月 YYYY-MM */
    private String lapSurgery;
    private String lapSurgeryDate;
    /** 无 / 有（盆底手术）+ 手术年月 YYYY-MM */
    private String pfdSurgery;
    private String pfdSurgeryDate;
    /** 无 / 有（其他手术）+ 手术年月 YYYY-MM */
    private String otherSurgery;
    private String otherSurgeryDate;
    /** 无 / 有（男性：前列腺手术）+ 手术年月 YYYY-MM */
    private String prostateSurgery;
    private String prostateSurgeryDate;
    /** 无 / 有（男性：输精管结扎）+ 手术年月 YYYY-MM */
    private String vasectomySurgery;
    private String vasectomySurgeryDate;
    /** 无 / 有（男性：直肠癌手术）+ 手术年月 YYYY-MM */
    private String rectalCancerSurgery;
    private String rectalCancerSurgeryDate;
}
