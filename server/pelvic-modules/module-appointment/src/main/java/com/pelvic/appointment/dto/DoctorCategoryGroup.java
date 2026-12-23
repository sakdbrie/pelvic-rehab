package com.pelvic.appointment.dto;

import lombok.Data;

import java.util.List;

/** 医生端预约管理：分类与项目（后端实现逻辑-小程序医生端.md 第 10 节） */
@Data
public class DoctorCategoryGroup {

    private Long categoryId;
    private String name;
    private List<Item> items;

    @Data
    public static class Item {
        private Long id;
        private String name;
        private Integer durationMinutes;
        /** 单独预约 / 可并行 */
        private String reservationType;
        private Integer capacity;
        private Boolean enabled;
    }
}
