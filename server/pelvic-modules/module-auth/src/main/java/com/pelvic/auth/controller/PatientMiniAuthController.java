package com.pelvic.auth.controller;

import com.pelvic.auth.dto.BindPhoneRequest;
import com.pelvic.auth.dto.MiniLoginResponse;
import com.pelvic.auth.dto.SmsCodeRequest;
import com.pelvic.auth.dto.WechatLoginRequest;
import com.pelvic.auth.service.AccountSecurityService;
import com.pelvic.auth.service.MiniAuthService;
import com.pelvic.auth.service.SmsCodeService;
import com.pelvic.common.core.result.Result;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 患者端认证接口（后端实现逻辑-小程序患者端.md 第 2、18 节；前缀 /api/patient/v1/auth/**） */
@RestController
@RequestMapping("/patient/v1/auth")
public class PatientMiniAuthController {

    @Autowired
    private SmsCodeService smsCodeService;
    @Autowired
    private MiniAuthService miniAuthService;
    @Autowired
    private AccountSecurityService accountSecurityService;

    /** 发送验证码（复用网页后台验证码服务，场景 LOGIN） */
    @PostMapping("/sms-code")
    public Result<Void> sendSmsCode(@Valid @RequestBody SmsCodeRequest request, HttpServletRequest httpRequest) {
        smsCodeService.send(request.getPhone(), request.getScene(), clientIp(httpRequest));
        return Result.ok();
    }

    /** 微信登录：已绑定→token；未绑定→needBind+bindToken */
    @PostMapping("/wechat/login")
    public Result<MiniLoginResponse> wechatLogin(@Valid @RequestBody WechatLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientWechatLogin(request.getCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 绑定手机号并登录（验证码校验 → 建号/复用 → 绑定微信身份） */
    @PostMapping("/bind-phone")
    public Result<MiniLoginResponse> bindPhone(@Valid @RequestBody BindPhoneRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientBindBySms(request.getPhone(), request.getSmsCode(),
                request.getBindToken(), clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 退出登录（功能文档 16-03：撤销当前会话） */
    @PostMapping("/logout")
    public Result<Void> logout() {
        accountSecurityService.logout();
        return Result.ok();
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
