package com.pelvic.patient.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 19 孕产情况保存（后端实现逻辑-小程序患者端.md 第 21 节；字段以数据库为准） */
@Data
public class PregnancyRequest {

    private Integer pregnant;
    private Integer delivery;
    private Integer abort;
    /** YYYY-MM-DD */
    private String deliveryDate;
    /** 顺产 / 剖宫产 */
    private String deliveryMode;
    /** 会阴侧切术 / 会阴撕裂 / 无损伤 */
    private String naturalType;
    /** 否 / 是 */
    private String painless;
    /** 否 / 是 */
    private String headDelivery;
    private BigDecimal birthWeight;
    /** 无 / 产钳 / 胎头吸引 */
    private String midwifery;

    private BigDecimal preWeight;
    private BigDecimal preBirthWeight;
    private BigDecimal gainWeight;
    /** 左侧 / 右侧 / 仰卧 */
    private String sleep;
    /** 无 / 有 */
    private String incontinence;
    /** 正常 / 失禁 / 便秘 */
    private String stool;
    /** 高 / 低 / 正常 */
    private String bp;
    /** 高 / 低 / 正常 */
    private String bg;
    /** 甲减 / 甲亢 */
    private String thyroid;
    /** 无 / 有（VAS 无→0，有→5，TODO 待采集表确认精确值） */
    private String lowBack;
    private String pubis;
    private String leg;
    /** 无 / 轻微 / 强烈 */
    private String morning;
    /** 无 / 有 */
    private String itch;
    /** 正常 / 食欲下降 */
    private String diet;
    /** 有 / 无 */
    private String sex;
}
