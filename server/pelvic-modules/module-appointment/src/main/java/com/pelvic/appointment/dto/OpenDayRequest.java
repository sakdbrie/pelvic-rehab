package com.pelvic.appointment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 医生端手动开放预约（后端实现逻辑-小程序医生端.md 第 9 节） */
@Data
public class OpenDayRequest {

    @NotBlank(message = "请选择日期")
    private String date;
}
