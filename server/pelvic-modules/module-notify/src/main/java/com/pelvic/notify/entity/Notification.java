package com.pelvic.notify.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 系统通知 */
@Data
@TableName("notification")
public class Notification {

    @TableId(value = "通知ID", type = IdType.AUTO)
    private Long id;

    @TableField("接收账号ID")
    private Long receiverAccountId;

    @TableField("预约ID")
    private Long appointmentId;

    @TableField("预警ID")
    private Long alertId;

    /** 小程序 / 短信 */
    @TableField("通知渠道")
    private String channel;

    @TableField("通知内容")
    private String content;

    /** 待发送 / 已发送 / 失败 / 已取消 */
    @TableField("发送状态")
    private String sendStatus;

    @TableField("计划发送时间")
    private LocalDateTime planTime;

    @TableField("实际发送时间")
    private LocalDateTime sentTime;

    /** 订阅消息模板数据 JSON */
    @TableField("模板数据")
    private String templateData;

    /** 推送失败原因（订阅消息） */
    @TableField("失败原因")
    private String failReason;
}
