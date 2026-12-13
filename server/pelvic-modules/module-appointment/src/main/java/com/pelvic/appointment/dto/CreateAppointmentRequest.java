package com.pelvic.appointment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** 新建预约请求（后端实现逻辑-小程序患者端.md 第 15 节） */
@Data
public class CreateAppointmentRequest {

    @NotNull(message = "缺少预约项目")
    private Long itemId;

    /** 预约日期 YYYY-MM-DD */
    @NotBlank(message = "请选择预约日期")
    private String date;

    /** 时段开始时间 HH:mm（固定网格：09:00/09:40/…） */
    @NotBlank(message = "请选择预约时段")
    private String startTime;

    /** 院区名称（如 东津院区） */
    @NotBlank(message = "请选择院区")
    private String area;
}
