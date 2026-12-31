package com.pelvic.notify.dto;

import lombok.Data;

/** 消息详情（功能文档 16-01 消息提醒详情页面） */
@Data
public class MessageDetailResponse {

    private Long id;

    /** 预约提醒 / 异常提醒 / 训练提醒 */
    private String type;

    private String content;

    /** 到诊提醒 / 异常提醒 / 训练提醒 */
    private String tag;

    /** 空=默认绿色；red=红色；gray=灰色 */
    private String tagType;

    /** 发送时间：优先实际发送时间，否则计划发送时间，格式 yyyy-MM-dd HH:mm */
    private String time;
}
