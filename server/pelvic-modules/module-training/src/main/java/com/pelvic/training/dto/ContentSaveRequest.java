package com.pelvic.training.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/** 训练内容新建/修改请求 */
@Data
public class ContentSaveRequest {

    @NotNull(message = "请选择所属分类")
    private Long categoryId;

    @NotBlank(message = "请输入内容名称")
    private String name;

    /** 视频 / 音频 / 文本 */
    @NotBlank(message = "请选择训练形式")
    private String form;

    private Integer durationSeconds;

    private String description;
}
