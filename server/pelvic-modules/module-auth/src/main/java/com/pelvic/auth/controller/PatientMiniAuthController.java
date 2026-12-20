package com.pelvic.auth.controller;

import com.pelvic.auth.dto.BindPhoneRequest;
import com.pelvic.auth.dto.MiniLoginResponse;
import com.pelvic.auth.dto.PhoneExchangeRequest;
import com.pelvic.auth.dto.PhoneExchangeResponse;
import com.pelvic.auth.dto.SessionInfoResponse;
import com.pelvic.auth.dto.SmsCodeRequest;
import com.pelvic.auth.dto.SmsLoginRequest;
import com.pelvic.auth.dto.WechatLoginRequest;
import com.pelvic.auth.service.AccountSecurityService;
import com.pelvic.auth.service.MiniAuthService;
import com.pelvic.auth.service.SmsCodeService;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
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

    /** 微信登录（契约 #1）：已绑定→token；未绑定→自动注册微信账号并登录（不再 needBind） */
    @PostMapping("/wechat/login")
    public Result<MiniLoginResponse> wechatLogin(@Valid @RequestBody WechatLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientWechatLogin(request.getCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 验证码登录（契约 #2）：手机号 + 验证码直登手机号账号，不读不写微信绑定 */
    @PostMapping("/login/sms")
    public Result<MiniLoginResponse> smsLogin(@Valid @RequestBody SmsLoginRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientSmsLogin(request.getPhone(), request.getSmsCode(),
                clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** 绑定手机号并登录（已废弃，契约 #3：保留一版兼容旧包，新前端不再调用，删除前须 PM 确认） */
    @PostMapping("/bind-phone")
    public Result<MiniLoginResponse> bindPhone(@Valid @RequestBody BindPhoneRequest request, HttpServletRequest httpRequest) {
        return Result.ok(miniAuthService.patientBindBySms(request.getPhone(), request.getSmsCode(),
                request.getBindToken(), clientIp(httpRequest), httpRequest.getHeader("User-Agent")));
    }

    /** getPhoneNumber code 换手机号（契约 #A，需登录、不在白名单）：完整手机号 + 是否已被其他账号占用 */
    @PostMapping("/phone")
    public Result<PhoneExchangeResponse> exchangePhone(@Valid @RequestBody PhoneExchangeRequest request) {
        return Result.ok(miniAuthService.exchangePhone(request.getCode(), AuthContext.require().getAccountId()));
    }

    /** 登录态校验与启动分流（契约 #4，需登录、不在白名单）：{accountId, hasPatientProfile} */
    @GetMapping("/session")
    public Result<SessionInfoResponse> session() {
        Long accountId = AuthContext.require().getAccountId();
        return Result.ok(miniAuthService.patientSessionInfo(accountId));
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
