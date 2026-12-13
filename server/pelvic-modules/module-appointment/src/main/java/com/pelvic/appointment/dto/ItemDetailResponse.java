package com.pelvic.appointment.dto;

import lombok.Data;

/** 预约项目详情（后端实现逻辑-小程序医生端.md 第 11 节回显） */
@Data
public class ItemDetailResponse {

    private Long id;
    private Long categoryId;
    private String categoryName;
    private String name;
    private Integer durationMinutes;
    private String description;
    private String reservationType;
    private Integer capacity;
    private Boolean enabled;
}
