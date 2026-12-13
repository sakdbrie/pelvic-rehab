package com.pelvic.appointment.dto;

import lombok.Data;

import java.util.List;

/** 患者端预约项目分组（后端实现逻辑-小程序患者端.md 第 14 节） */
@Data
public class PatientItemGroup {

    private Long categoryId;
    private String name;
    private List<ItemRow> rows;

    @Data
    public static class ItemRow {
        private Long id;
        private String name;
        private Integer durationMinutes;
        /** 该项目历史预约次数 */
        private Integer bookedCount;
    }
}
