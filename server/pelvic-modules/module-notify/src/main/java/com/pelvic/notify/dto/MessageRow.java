package com.pelvic.notify.dto;

import lombok.Data;

/** 消息列表行（后端实现逻辑-小程序患者端.md 第 17 节 / 医生端第 12 节） */
@Data
public class MessageRow {

    private Long id;

    /** 预约提醒 / 异常提醒 / 系统通知 */
    private String type;

    private String content;

    /** 到诊提醒 / 异常提醒 / 系统通知 */
    private String tag;

    /** 空=默认绿色；red=红色；gray=灰色 */
    private String tagType;
}
