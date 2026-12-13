package com.pelvic.training.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 新增训练分类请求 */
@Data
public class CategoryCreateRequest {

    @NotBlank(message = "请输入分类名称")
    private String name;

    /** 运动训练 / 盆底训练 */
    @NotBlank(message = "请选择训练模块")
    private String module;
}
