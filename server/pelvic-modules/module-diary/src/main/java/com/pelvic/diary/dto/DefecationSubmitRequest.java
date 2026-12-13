package com.pelvic.diary.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

/** 排便日记提交（后端实现逻辑-小程序患者端.md 第 6 节） */
@Data
public class DefecationSubmitRequest {

    @NotBlank(message = "请填写排便时间")
    @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$", message = "排便时间格式不正确")
    private String time;

    /** 成型 / 稀便 / 水样便 */
    private String stoolType;

    /** 慢 / 正常 / 快 */
    private String speed;

    /** 少 / 正常 / 多 */
    private String amount;

    private String remark;
}
