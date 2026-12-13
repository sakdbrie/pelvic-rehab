package com.pelvic.notify.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.notify.dto.MessageRow;
import com.pelvic.notify.service.NotifyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 患者端消息（后端实现逻辑-小程序患者端.md 第 17 节；前缀 /api/patient/v1/messages） */
@RestController
@RequestMapping("/patient/v1/messages")
public class PatientNotifyController {

    @Autowired
    private NotifyService notifyService;

    @GetMapping
    public Result<List<MessageRow>> messages() {
        return Result.ok(notifyService.messages(AuthContext.require().getAccountId()));
    }
}
