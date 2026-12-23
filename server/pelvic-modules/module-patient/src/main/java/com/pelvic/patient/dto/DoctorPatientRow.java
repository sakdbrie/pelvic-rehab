package com.pelvic.patient.dto;

import lombok.Data;

/** 医生端患者列表行（后端实现逻辑-小程序医生端.md 第 7 节） */
@Data
public class DoctorPatientRow {

    private Long id;
    private String name;
    private String patientNo;
    private String gender;
    private String phoneMask;
}
