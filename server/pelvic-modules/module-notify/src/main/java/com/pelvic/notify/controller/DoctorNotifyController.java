package com.pelvic.notify.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.security.RequireRole;
import com.pelvic.notify.dto.MessageRow;
import com.pelvic.notify.dto.UnreadCountResponse;
import com.pelvic.notify.service.NotifyService;
import com.pelvic.common.web.audit.OperateLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端消息（后端实现逻辑-小程序医生端.md 第 2/12 节；前缀 /api/doctor/v1/messages） */
@RestController
@RequestMapping("/doctor/v1/messages")
@OperateLog(module = "消息", resourceType = "通知记录", action = "VIEW")
public class DoctorNotifyController {

    @Autowired
    private NotifyService notifyService;

    @GetMapping
    @RequireRole("DOCTOR")
    public Result<List<MessageRow>> messages() {
        return Result.ok(notifyService.messages(AuthContext.require().getAccountId()));
    }

    /** 工作台未读数（近似值：已送达计数，见 NotificationMapper.countDelivered 注释） */
    @GetMapping("/unread-count")
    @RequireRole("DOCTOR")
    public Result<UnreadCountResponse> unreadCount() {
        return Result.ok(notifyService.unreadCount(AuthContext.require().getAccountId()));
    }
}
