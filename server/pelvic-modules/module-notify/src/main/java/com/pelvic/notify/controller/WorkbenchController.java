package com.pelvic.notify.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.security.RequireRole;
import com.pelvic.notify.dto.WorkbenchSummaryResponse;
import com.pelvic.notify.service.NotifyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 医生工作台（后端实现逻辑-小程序医生端.md 第 2 节；前缀 /api/doctor/v1/workbench/**） */
@RestController
@RequestMapping("/doctor/v1/workbench")
public class WorkbenchController {

    @Autowired
    private NotifyService notifyService;

    /** 医生信息 + 未读消息数量 */
    @GetMapping("/summary")
    @RequireRole("DOCTOR")
    public Result<WorkbenchSummaryResponse> summary() {
        return Result.ok(notifyService.workbenchSummary(AuthContext.require().getAccountId()));
    }
}
