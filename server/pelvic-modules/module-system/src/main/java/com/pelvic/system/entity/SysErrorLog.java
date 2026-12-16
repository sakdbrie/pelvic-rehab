package com.pelvic.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 系统错误日志（500 异常自动落库，响应返回错误编号供用户报障） */
@Data
@TableName("sys_error_log")
public class SysErrorLog {

    @TableId(value = "错误日志ID", type = IdType.AUTO)
    private Long id;

    @TableField("操作账号ID")
    private Long accountId;

    @TableField("请求方法")
    private String method;

    @TableField("请求地址")
    private String uri;

    @TableField("请求参数")
    private String params;

    /** WEB / MINI_PROGRAM */
    @TableField("客户端类型")
    private String clientType;

    @TableField("异常类型")
    private String exceptionType;

    @TableField("错误消息")
    private String message;

    @TableField("堆栈摘要")
    private String stackSummary;

    @TableField("IP地址")
    private String ip;

    @TableField("错误时间")
    private LocalDateTime errorTime;
}
