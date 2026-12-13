package com.pelvic.notify.dto;

import lombok.Data;

/** 未读消息数（后端实现逻辑-小程序医生端.md 第 2 节工作台角标） */
@Data
public class UnreadCountResponse {

    private long count;
}
