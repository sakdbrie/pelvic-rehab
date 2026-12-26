package com.pelvic.appointment.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** 跨表辅助查询 */
@Mapper
public interface AppointmentQueryMapper {

    @Select("SELECT 患者ID FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectPatientIdByAccountId(Long accountId);

    @Select("SELECT 医生ID FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorIdByAccountId(Long accountId);

    /** 预约成功 → 患者"预约提醒"通知（功能文档 15：提前量可配置，默认 120 分钟；pelvic.appointment.remind-advance-minutes） */
    @Insert("INSERT INTO notification (接收账号ID, 预约ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "SELECT p.账号ID, #{appointmentId}, '小程序', #{content}, '待发送', "
            + "DATE_SUB(s.开始时间, INTERVAL #{advanceMinutes} MINUTE), #{templateData} "
            + "FROM patient p JOIN appointment a ON a.患者ID = p.患者ID "
            + "JOIN appointment_slot s ON s.时段ID = a.时段ID "
            + "WHERE a.预约ID = #{appointmentId}")
    int insertAppointmentNotification(Long appointmentId, String content, String templateData, int advanceMinutes);

    /** 取消预约 → 撤销未发送的预约提醒 */
    @Update("UPDATE notification SET 发送状态 = '已取消' WHERE 预约ID = #{appointmentId} AND 发送状态 = '待发送'")
    int cancelPendingNotifications(Long appointmentId);
}
