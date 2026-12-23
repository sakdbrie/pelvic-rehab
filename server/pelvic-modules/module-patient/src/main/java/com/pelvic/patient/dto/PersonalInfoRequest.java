package com.pelvic.patient.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;

/** 02 个人信息页保存（后端实现逻辑-小程序患者端.md 第 3 节：必填+补充信息，新增患者） */
@Data
public class PersonalInfoRequest {

    @NotBlank(message = "请输入姓名")
    private String name;

    /** 男 / 女 */
    @NotBlank(message = "请选择性别")
    private String gender;

    /** YYYY-MM-DD */
    @NotBlank(message = "请选择出生年月日")
    private String birthday;

    private BigDecimal height;
    private BigDecimal weight;
    private String hospitalNo;
    private String exercise;
    private String marriage;
    private String education;
    private String job;
}
