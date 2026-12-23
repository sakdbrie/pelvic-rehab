package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 患者端绑定手机号请求（契约 #B 双模式） */
@Data
public class BindPhoneRequest {

    @NotBlank(message = "请输入手机号")
    @Pattern(regexp = "^1[3-9]\\d{9}$", message = "请输入正确的手机号格式")
    private String phone;

    @NotBlank(message = "请输入验证码")
    private String smsCode;

    /** 微信选号 code（getPhoneNumber 组件返回，可选）：提供时后端换号并校验与 phone 一致（防篡改挪用背书） */
    private String phoneCode;

    /** 绑定令牌：未登录模式（01 页新用户）必填（wechat/login needBind 返回）；登录模式（换绑）省略，改用登录 token */
    private String bindToken;
}
