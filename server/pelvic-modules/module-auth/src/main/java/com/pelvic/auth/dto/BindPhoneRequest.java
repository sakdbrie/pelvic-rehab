package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 患者端绑定手机号请求：未绑定的微信身份凭验证码绑定已有/新账号 */
@Data
public class BindPhoneRequest {

    @NotBlank(message = "请输入手机号")
    @Pattern(regexp = "^1[3-9]\\d{9}$", message = "请输入正确的手机号格式")
    private String phone;

    @NotBlank(message = "请输入验证码")
    private String smsCode;

    /** 微信登录 needBind 时下发的临时绑定令牌（10 分钟有效） */
    @NotBlank(message = "缺少绑定令牌")
    private String bindToken;
}
