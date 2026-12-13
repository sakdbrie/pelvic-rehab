package com.pelvic.appointment.dto;

import lombok.Data;

/** 二维码令牌（后端实现逻辑-小程序患者端.md 第 16 节：每次获取重新生成，5 分钟刷新） */
@Data
public class QrTokenResponse {

    private Long appointmentId;
    /** 原始令牌（仅本次返回；数据库只存哈希） */
    private String token;
}
