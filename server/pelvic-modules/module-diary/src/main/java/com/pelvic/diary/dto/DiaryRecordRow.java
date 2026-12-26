package com.pelvic.diary.dto;

import lombok.Data;

/** 历史记录列表行（后端实现逻辑-小程序患者端.md 第 7 节；前端按结构化字段组装标题/副标题） */
@Data
public class DiaryRecordRow {

    private Long recordId;

    /** urine=排尿 / stool=排便 */
    private String type;

    /** YYYY-MM-DD HH:mm */
    private String time;

    private Integer water;
    private Integer urine;
    private Integer leak;
    private Integer catheter;
    private Integer residual;

    private String stoolType;
    private String speed;
    private String amount;

    /** 是否触发预警（异常标红） */
    private Boolean abnormal;
}
