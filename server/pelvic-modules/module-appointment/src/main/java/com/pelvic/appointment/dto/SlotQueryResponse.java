package com.pelvic.appointment.dto;

import lombok.Data;

import java.util.List;

/** 可预约时段查询结果（后端实现逻辑-小程序患者端.md 第 15 节；固定时段方案） */
@Data
public class SlotQueryResponse {

    /** 该日期是否开放预约（工作日或手动开放） */
    private Boolean open;

    private String date;

    private List<Slot> slots;

    @Data
    public static class Slot {
        /** 如 09:00-09:40 */
        private String time;
        /** 开始时间 HH:mm（预约提交用） */
        private String start;
        /** true=不可选（已满/关闭） */
        private Boolean dis;
    }
}
