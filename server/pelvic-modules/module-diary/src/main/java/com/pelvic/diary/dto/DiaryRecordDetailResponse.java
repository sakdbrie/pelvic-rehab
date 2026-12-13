package com.pelvic.diary.dto;

import lombok.Data;

import java.util.List;

/** 历史记录详情（后端实现逻辑-小程序患者端.md 第 8 节；lines 文案与原型逐字一致） */
@Data
public class DiaryRecordDetailResponse {

    /** 排尿记录详情 / 排便记录详情 */
    private String cap;

    private List<Line> lines;

    @Data
    public static class Line {
        private String label;
        private String value;

        public Line(String label, String value) {
            this.label = label;
            this.value = value;
        }
    }
}
