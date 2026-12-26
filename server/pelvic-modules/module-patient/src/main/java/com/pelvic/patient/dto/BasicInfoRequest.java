package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 17 基本信息保存（后端实现逻辑-小程序患者端.md 第 19 节；字段以数据库为准） */
@Data
public class BasicInfoRequest {

    private String name;
    private String gender;
    /** YYYY-MM-DD */
    private String birthday;
    private BigDecimal height;
    private BigDecimal weight;
    private String marriage;
    private String education;
    private String job;
    private String exercise;

    /** 生活习惯（单位：久坐/久站 h/天、抽烟 支/天、喝酒/茶咖啡 ml/天；按数值直接存入对应数据库列） */
    private BigDecimal sitHours;
    private BigDecimal standHours;
    /** 喝酒（ml/天） */
    private BigDecimal drinkCount;
    /** 抽烟（支/天） */
    private BigDecimal smokeCount;
    /** 茶/咖啡（ml/天） */
    private BigDecimal teaCoffeeCount;
}
