package com.pelvic.job.dto;

import lombok.Data;

import java.time.LocalDateTime;

/** 最近一次间歇导尿记录（导尿超时扫描用） */
@Data
public class CatheterRow {

    private Long id;

    private LocalDateTime occurTime;

    private Integer residualMl;
}
