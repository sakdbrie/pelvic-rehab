package com.pelvic.auth.controller;

import com.pelvic.auth.dto.DoctorLoginRequest;
import com.pelvic.auth.dto.MiniLoginResponse;
import com.pelvic.auth.dto.WechatLoginRequest;
import com.pelvic.auth.service.MiniAuthService;
import com.pelvic.common.core.result.Result;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 医生端认证接口（后端实现逻辑-小程序医生端.md 第 1 节；前缀 /api/doctor/v1/auth/**） */
@RestController
@RequestMapping("/doctor/v1/auth")
public class DoctorMiniAuthController {

    @Autowired
    private MiniAuthService miniAuthService;

    /** 微信登录：已绑定→token；未绑定→needBind+bindToken */
    @PostMapping("/wechat/login")
    public Result<MiniLoginResponse> wechatLogin(@Valid @RequestBody WechatLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.doctorWechatLogin(request.getCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 医生信息校验登录（功能文档 21：姓名+科室+医生ID 校验通过后绑定微信身份并登录） */
    @PostMapping("/login")
    public Result<MiniLoginResponse> login(@Valid @RequestBody DoctorLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.doctorLogin(request.getName(), request.getDepartment(),
                request.getDoctorId(), request.getCode(), clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
