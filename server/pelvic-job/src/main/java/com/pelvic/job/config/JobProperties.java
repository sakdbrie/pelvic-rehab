package com.pelvic.job.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/**
 * 定时任务与订阅消息配置：pelvic.job.*
 * templates 为小程序订阅消息模板 ID（一次性订阅模板，需在微信公众平台申请后填写，
 * 由环境变量 WECHAT_TEMPLATE_APPOINTMENT / WECHAT_TEMPLATE_TRAINING / WECHAT_TEMPLATE_ALERT 注入）。
 */
@Data
@Component
@ConfigurationProperties(prefix = "pelvic.job")
public class JobProperties {

    /** 订阅消息发送接口地址 */
    private String subscribeMessageUrl = "https://api.weixin.qq.com/cgi-bin/message/subscribe/send";

    /** 订阅消息跳转环境：formal=正式版 / trial=体验版 / developer=开发版 */
    private String miniprogramState = "formal";

    /** 模板 ID：appointment=预约提醒 / training=训练提醒 / alert=异常提醒 */
    private Map<String, String> templates = new HashMap<>();
}
