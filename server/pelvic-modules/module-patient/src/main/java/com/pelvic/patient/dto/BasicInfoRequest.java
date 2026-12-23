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

    /** 生活习惯（单位与数据库列的对应见 ProfileService.saveBasic 注释） */
    private BigDecimal sitHours;
    private BigDecimal standHours;
    /** 喝酒（次，暂按数值存入 饮酒ml每天，单位待确认 TODO） */
    private BigDecimal drinkCount;
    /** 抽烟（支/天） */
    private BigDecimal smokeCount;
    /** 茶/咖啡（杯，暂按数值存入 茶咖啡ml每天，单位待确认 TODO） */
    private BigDecimal teaCoffeeCount;
}
