package com.pelvic.appointment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/** 医生端排班管理（后端实现逻辑-小程序医生端.md 第 9 节） */
@Data
public class ScheduleDayResponse {

    private String date;
    /** 是否开放预约 */
    private Boolean open;
    private java.util.List<Appt> appointments;

    @Data
    public static class Appt {
        private Long appointmentId;
        private String name;
        private String item;
        /** HH:mm */
        private String time;
        private String loc;
        /** true=已核销 */
        private Boolean done;
    }

    public static class OpenDayRequest {
        @NotBlank(message = "请选择日期")
        public String date;
    }
}
