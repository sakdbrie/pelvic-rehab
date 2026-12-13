package com.pelvic.appointment.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 跨表辅助查询 */
@Mapper
public interface AppointmentQueryMapper {

    @Select("SELECT 患者ID FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectPatientIdByAccountId(Long accountId);

    @Select("SELECT 医生ID FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorIdByAccountId(Long accountId);

    /** 预约成功 → 患者"预约提醒"通知（功能文档 15：提前 30 分钟提醒，计划发送时间=时段开始-30 分钟） */
    @Insert("INSERT INTO notification (接收账号ID, 预约ID, 通知渠道, 通知内容, 发送状态, 计划发送时间) "
            + "SELECT p.账号ID, #{appointmentId}, '小程序', #{content}, '待发送', "
            + "DATE_SUB(s.开始时间, INTERVAL 30 MINUTE) "
            + "FROM patient p JOIN appointment a ON a.患者ID = p.患者ID "
            + "JOIN appointment_slot s ON s.时段ID = a.时段ID "
            + "WHERE a.预约ID = #{appointmentId}")
    int insertAppointmentNotification(Long appointmentId, String content);
}
