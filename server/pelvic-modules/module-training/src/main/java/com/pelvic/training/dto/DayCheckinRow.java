package com.pelvic.training.dto;

import lombok.Data;

/** 当日打卡记录行 */
@Data
public class DayCheckinRow {

    /** HH:mm */
    private String time;

    private String title;

    /** 如"语音视频 · 3分钟" */
    private String form;

    private String tag;
}
