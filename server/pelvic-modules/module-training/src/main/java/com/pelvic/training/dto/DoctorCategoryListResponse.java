package com.pelvic.training.dto;

import lombok.Data;

import java.util.List;

/** 医生端训练内容管理列表（后端实现逻辑-小程序医生端.md 第 3 节：含未发布） */
@Data
public class DoctorCategoryListResponse {

    private List<ModuleGroup> modules;

    @Data
    public static class ModuleGroup {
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
        private String form;
        private Integer durationSeconds;
        private Boolean published;
    }
}
