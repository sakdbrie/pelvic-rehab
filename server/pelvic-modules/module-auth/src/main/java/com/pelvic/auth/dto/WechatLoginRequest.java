package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 微信登录请求（开发方案 3.5：code 由 wx.login 获得） */
@Data
public class WechatLoginRequest {

    @NotBlank(message = "缺少微信登录 code")
    private String code;
}
