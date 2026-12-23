package com.pelvic.appointment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 新增项目分类（后端实现逻辑-小程序医生端.md 第 10 节） */
@Data
public class ItemCategoryCreateRequest {

    @NotBlank(message = "请输入分类名称")
    private String name;
}
