package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 患者端验证码登录请求（契约 #2：手机号账号直登，不读不写微信绑定） */
@Data
public class SmsLoginRequest {

    @NotBlank(message = "请输入手机号")
    @Pattern(regexp = "^1[3-9]\\d{9}$", message = "请输入正确的手机号格式")
    private String phone;

    @NotBlank(message = "请输入验证码")
    private String smsCode;
}
