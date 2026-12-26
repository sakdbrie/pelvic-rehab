package com.pelvic.job.dto;

import lombok.Data;

import java.math.BigDecimal;

/** 超时扫描型预警规则行（alert_rule 超时小时非空） */
@Data
public class BucketRuleRow {

    private Long id;

    private String ruleName;

    private String metricType;

    private String comparator;

    private BigDecimal threshold;

    private String metricType2;

    private String comparator2;

    private BigDecimal threshold2;

    private BigDecimal timeoutHours;

    private String level;
}
