package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** getPhoneNumber 换号请求（契约 #A）：code 由微信手机号快速验证组件返回，一次性、5 分钟有效 */
@Data
public class PhoneExchangeRequest {

    @NotBlank(message = "缺少手机号验证 code")
    private String code;
}
