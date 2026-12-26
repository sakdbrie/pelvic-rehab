package com.pelvic.diary.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 排尿日记提交（后端实现逻辑-小程序患者端.md 第 5 节；时间格式 YYYY-MM-DD HH:mm） */
@Data
public class UrinationSubmitRequest {

    @NotBlank(message = "请填写排尿时间")
    @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$", message = "排尿时间格式不正确")
    private String time;

    /** 进水量(ml) */
    private Integer water;

    /** 漏尿量(ml) */
    private Integer leak;

    /** 自排尿量(ml) */
    private Integer urine;

    /** 导尿量(ml) */
    private Integer catheter;

    /** 残余尿量(ml)（间歇导尿时测得，用于导尿间隔分档预警） */
    private Integer residual;

    private String remark;
}
