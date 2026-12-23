package com.pelvic.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 医生端登录请求（功能文档 21：姓名+科室+医生ID 校验 + 微信身份绑定） */
@Data
public class DoctorLoginRequest {

    @NotBlank(message = "缺少微信登录 code")
    private String code;

    @NotBlank(message = "请输入姓名")
    private String name;

    @NotBlank(message = "请输入科室")
    private String department;

    @NotBlank(message = "请输入医生ID")
    private String doctorId;
}
