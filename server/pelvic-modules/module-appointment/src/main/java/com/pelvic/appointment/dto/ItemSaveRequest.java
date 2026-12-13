package com.pelvic.appointment.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** 新建/编辑预约项目（后端实现逻辑-小程序医生端.md 第 11 节） */
@Data
public class ItemSaveRequest {

    @NotNull(message = "请选择项目分类")
    private Long categoryId;

    @NotBlank(message = "请输入项目名称")
    private String name;

    @NotNull(message = "请输入治疗时长")
    @Min(value = 1, message = "治疗时长至少 1 分钟")
    private Integer durationMinutes;

    private String description;

    /** 单独预约 / 可并行 */
    private String reservationType;

    /** 可并行时的同时预约人数上限（单独预约固定 1） */
    private Integer capacity;
}
