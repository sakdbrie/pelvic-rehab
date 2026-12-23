package com.pelvic.appointment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 核销请求（后端实现逻辑-小程序医生端.md 第 8/9 节：扫码得到的原始令牌） */
@Data
public class VerifyRequest {

    @NotBlank(message = "缺少二维码令牌")
    private String qrToken;
}
