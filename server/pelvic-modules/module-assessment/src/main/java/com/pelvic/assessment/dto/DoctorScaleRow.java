package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 量表详情行（后端实现逻辑-小程序医生端.md 第 5 节列表） */
@Data
public class DoctorScaleRow {

    private Long id;
    private String name;
    private String code;
    private String status;
    private Integer questionCount;
    private java.time.LocalDateTime createTime;
}
