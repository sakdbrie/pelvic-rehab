package com.pelvic.patient.dto;

import lombok.Data;

import java.util.List;

/** 医生端患者详情（后端实现逻辑-小程序医生端.md 第 8 节"基本信息"；三组字段以数据库为准） */
@Data
public class DoctorPatientDetailResponse {

    private Long patientId;
    private String name;
    private String phoneMask;
    private List<Line> basic;
    private List<Line> history;
    private List<Line> pregnancy;

    @Data
    public static class Line {
        private String k;
        private String v;

        public Line(String k, String v) {
            this.k = k;
            this.v = v;
        }
    }
}
