package com.pelvic.assessment.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 患者端填写记录列表行（后端实现逻辑-小程序患者端.md 第 9/11 节） */
@Data
public class SubmissionRow {

    private Long id;
    private Long scaleId;
    private String scaleName;
    private LocalDateTime fillTime;
    private LocalDateTime submitTime;
    private String status;
    private BigDecimal totalScore;
    private Integer answeredCount;
    private Integer questionCount;

    /** 展示用时间串（YYYY-MM-DD HH:mm，服务层组装） */
    private String time;
}
