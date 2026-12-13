package com.pelvic.training.dto;

import lombok.Data;

import java.util.List;

/** 患者端训练计划（后端实现逻辑-小程序患者端.md 第 12 节：按训练模块分组） */
@Data
public class TrainingPlanResponse {

    private List<ModuleGroup> modules;

    @Data
    public static class ModuleGroup {
        /** 运动训练 / 盆底训练 */
        private String module;
        private List<CategoryGroup> categories;
    }

    @Data
    public static class CategoryGroup {
        private Long id;
        private String name;
        private List<ContentBrief> contents;
    }

    @Data
    public static class ContentBrief {
        private Long id;
        private String name;
        /** 视频 / 音频 / 文本（前端自行加工展示文案） */
        private String form;
        private Integer durationSeconds;
    }
}
