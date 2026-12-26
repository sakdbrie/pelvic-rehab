package com.pelvic.training.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.training.entity.TrainingCheckin;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface TrainCheckinMapper extends BaseMapper<TrainingCheckin> {

    /** 当月打卡天数（完成时间在窗口内的去重日期数） */
    @Select("SELECT COUNT(DISTINCT DATE(完成时间)) FROM training_checkin "
            + "WHERE 患者ID = #{patientId} AND 打卡状态 = '已完成' AND 完成时间 >= #{from} AND 完成时间 < #{to}")
    int countDays(Long patientId, LocalDateTime from, LocalDateTime to);

    /** 当月训练次数 */
    @Select("SELECT COUNT(1) FROM training_checkin "
            + "WHERE 患者ID = #{patientId} AND 打卡状态 = '已完成' AND 完成时间 >= #{from} AND 完成时间 < #{to}")
    int countTotal(Long patientId, LocalDateTime from, LocalDateTime to);

    /** 某内容在时间窗内的已完成打卡次数（用于今日是否已打卡） */
    @Select("SELECT COUNT(1) FROM training_checkin "
            + "WHERE 患者ID = #{patientId} AND 内容ID = #{contentId} AND 打卡状态 = '已完成' "
            + "AND 完成时间 >= #{from} AND 完成时间 < #{to}")
    int countContentCheckins(Long patientId, Long contentId, LocalDateTime from, LocalDateTime to);

    /** 当月有打卡的日期（YYYY-MM-DD 升序） */
    @Select("SELECT DISTINCT DATE_FORMAT(完成时间, '%Y-%m-%d') FROM training_checkin "
            + "WHERE 患者ID = #{patientId} AND 打卡状态 = '已完成' AND 完成时间 >= #{from} AND 完成时间 < #{to}")
    List<String> selectDates(Long patientId, LocalDateTime from, LocalDateTime to);

    /** 当日打卡记录（完成时间升序） */
    @Select("SELECT DATE_FORMAT(c.完成时间, '%H:%i') AS time, t.内容名称 AS title, t.内容形式 AS form, t.时长秒 AS durationSeconds "
            + "FROM training_checkin c JOIN training_content t ON t.内容ID = c.内容ID "
            + "WHERE c.患者ID = #{patientId} AND c.打卡状态 = '已完成' AND c.完成时间 >= #{from} AND c.完成时间 < #{to} "
            + "ORDER BY c.完成时间")
    List<CheckinRow> selectDayRows(Long patientId, LocalDateTime from, LocalDateTime to);

    class CheckinRow {
        private String time;
        private String title;
        private String form;
        private Integer durationSeconds;

        public String getTime() { return time; }
        public void setTime(String time) { this.time = time; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getForm() { return form; }
        public void setForm(String form) { this.form = form; }
        public Integer getDurationSeconds() { return durationSeconds; }
        public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
    }
}
