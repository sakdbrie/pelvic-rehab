package com.pelvic.system.controller;

import com.pelvic.common.core.result.PageResult;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.RequireRole;
import com.pelvic.system.dto.ResetPasswordRequest;
import com.pelvic.system.dto.UserRowResp;
import com.pelvic.system.service.PasswordResetService;
import com.pelvic.system.service.UserListService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 系统管理接口（后端实现逻辑.md 第 5、8 节；前缀 /api/admin/v1/system/**） */
@RestController
@RequestMapping("/admin/v1/system")
public class SystemController {

    @Autowired
    private UserListService userListService;
    @Autowired
    private PasswordResetService passwordResetService;

    @GetMapping("/users")
    public Result<PageResult<UserRowResp>> users(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String role,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "30") long size) {
        return Result.ok(userListService.list(keyword, role, page, size));
    }

    /** 管理员批量重置密码（功能文档 01-06；服务端管理员校验，与注解双保险） */
    @PostMapping("/users/reset-password")
    @RequireRole("ADMIN")
    public Result<Void> resetPassword(@RequestBody ResetPasswordRequest request) {
        passwordResetService.reset(request.getUserIds());
        return Result.ok();
    }
}
