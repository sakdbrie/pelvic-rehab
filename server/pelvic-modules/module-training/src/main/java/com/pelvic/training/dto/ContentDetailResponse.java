package com.pelvic.training.dto;

import lombok.Data;

/** 训练内容详情（后端实现逻辑-小程序医生端.md 第 4 节编辑回显；动作要领由前端拼入 description 保存） */
@Data
public class ContentDetailResponse {

    private Long id;

    private Long categoryId;

    private String categoryName;

    private String name;

    /** 视频 / 音频 / 文本 */
    private String form;

    private Integer durationSeconds;

    /** 训练说明（含动作要领，前端按行拼接后整体保存） */
    private String description;

    /** 媒体地址（站内相对路径 /files/training/videos/... 或 http(s) 绝对地址；未上传时为空串） */
    private String url;

    /** 今日是否已打卡该内容（仅患者端详情返回，每日刷新） */
    private Boolean checkedToday;
}
