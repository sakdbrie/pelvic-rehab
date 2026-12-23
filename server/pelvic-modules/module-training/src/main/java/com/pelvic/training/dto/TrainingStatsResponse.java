package com.pelvic.training.dto;

import lombok.Data;

/** 打卡统计（后端实现逻辑-小程序患者端.md 第 12 节） */
@Data
public class TrainingStatsResponse {

    /** 本月打卡天数 */
    private int days;

    /** 本月训练次数 */
    private int count;

    /** 连续打卡天数 */
    private int streak;
}
