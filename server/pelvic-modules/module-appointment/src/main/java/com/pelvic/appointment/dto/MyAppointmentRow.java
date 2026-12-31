package com.pelvic.appointment.dto;

import lombok.Data;

/** 我的预约列表行（后端实现逻辑-小程序患者端.md 第 14 节；前端按结构化字段组装标题/副标题） */
@Data
public class MyAppointmentRow {

    private Long id;
    /** 治疗项目ID（点记录进详情页用） */
    private Long itemId;
    /** YYYY-MM-DD */
    private String date;
    /** 项目分类名 */
    private String type;
    private String itemName;
    /** HH:mm */
    private String slotTime;
    private String area;
    /** 待就诊 / 已核销 */
    private String status;
}
