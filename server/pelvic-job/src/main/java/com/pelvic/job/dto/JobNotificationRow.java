package com.pelvic.job.dto;

import lombok.Data;

import java.time.LocalDateTime;

/** 待推送通知行（pelvic-job 扫描） */
@Data
public class JobNotificationRow {

    private Long id;

    private Long receiverAccountId;

    private Long appointmentId;

    private Long alertId;

    private String channel;

    private String content;

    private String sendStatus;

    private LocalDateTime planTime;

    /** 订阅消息模板数据 JSON */
    private String templateData;
}
