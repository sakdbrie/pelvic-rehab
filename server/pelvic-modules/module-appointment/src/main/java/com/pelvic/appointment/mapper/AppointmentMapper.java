package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.Appointment;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface AppointmentMapper extends BaseMapper<Appointment> {

    /** 患者预约列表投影（join 时段/项目/院区，按 开始时间 倒序） */
    @Select("SELECT a.预约ID AS appointmentId, ti.项目ID AS itemId, DATE_FORMAT(s.开始时间, '%Y-%m-%d') AS date, "
            + "COALESCE(tc.分类名称, ti.项目分类, '其他') AS type, ti.项目名称 AS itemName, "
            + "DATE_FORMAT(s.开始时间, '%H:%i') AS slotTime, cl.院区名称 AS area, a.预约状态 AS status "
            + "FROM appointment a "
            + "JOIN appointment_slot s ON s.时段ID = a.时段ID "
            + "JOIN treatment_item ti ON ti.项目ID = s.项目ID "
            + "LEFT JOIN treatment_item_category tc ON tc.分类ID = ti.分类ID "
            + "LEFT JOIN clinic_location cl ON cl.院区ID = a.院区ID "
            + "WHERE a.患者ID = #{patientId} AND a.预约状态 IN ('待就诊','已完成') "
            + "ORDER BY s.开始时间 DESC LIMIT 100")
    List<PatientApptRow> selectPatientAppointments(Long patientId);

    /** 患者预约行 */
    class PatientApptRow {
        public Long appointmentId;
        public Long itemId;
        public String date;
        public String type;
        public String itemName;
        public String slotTime;
        public String area;
        public String status;
    }

    /** 项目历史预约次数（患者端项目列表"预约过 N 次"） */
    @Select("SELECT COUNT(1) FROM appointment a JOIN appointment_slot s ON s.时段ID = a.时段ID "
            + "WHERE s.项目ID = #{itemId} AND a.预约状态 <> '已取消'")
    int countActiveBySlotOfItem(Long itemId);

    /** 某日全部预约（医生端排班：join 患者/项目/时段/院区） */
    @Select("SELECT a.预约ID AS id, a.预约状态 AS status, p.姓名 AS patientName, ti.项目名称 AS itemName, "
            + "DATE_FORMAT(s.开始时间, '%H:%i') AS slotTime, cl.院区名称 AS locationName "
            + "FROM appointment a "
            + "JOIN patient p ON p.患者ID = a.患者ID "
            + "JOIN appointment_slot s ON s.时段ID = a.时段ID "
            + "JOIN treatment_item ti ON ti.项目ID = s.项目ID "
            + "LEFT JOIN clinic_location cl ON cl.院区ID = a.院区ID "
            + "WHERE s.开始时间 >= #{from} AND s.开始时间 < #{to} "
            + "ORDER BY s.开始时间")
    List<ScheduleRow> selectScheduleRows(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** 排班行 */
    class ScheduleRow {
        public Long id;
        public String status;
        public String patientName;
        public String itemName;
        public String slotTime;
        public String locationName;
    }

    /** 有预约的日期列表（医生端 29 页日历绿点标记，一次返回全部有预约的日期，yyyy-MM-dd 升序去重；口径同 selectScheduleRows 含全部状态） */
    @Select("SELECT DISTINCT DATE_FORMAT(s.开始时间, '%Y-%m-%d') AS apptDate FROM appointment a "
            + "JOIN appointment_slot s ON s.时段ID = a.时段ID ORDER BY apptDate")
    List<String> selectAppointmentDates();

    @Update("UPDATE appointment SET 预约状态 = #{status} WHERE 预约ID = #{appointmentId}")
    int updateStatus(@Param("appointmentId") Long appointmentId, @Param("status") String status);

    /** 核销二维码：每次获取重新生成令牌（数据库只存哈希） */
    @Update("UPDATE appointment SET 预约二维码令牌哈希 = #{hash} WHERE 预约ID = #{appointmentId}")
    int updateQrTokenHash(@Param("appointmentId") Long appointmentId, @Param("hash") String hash);

    /** 核销：记录操作人账号ID与核销时间 */
    @Update("UPDATE appointment SET 核销操作人账号ID = #{accountId}, 核销时间 = NOW() WHERE 预约ID = #{appointmentId}")
    int updateVerifyInfo(@Param("appointmentId") Long appointmentId, @Param("accountId") Long accountId);

    /** 按二维码令牌哈希定位预约（29 页扫码核销：令牌→预约） */
    @Select("SELECT 预约ID AS id, 患者ID AS patientId, 时段ID AS slotId, 院区ID AS locationId, "
            + "预约状态 AS status, 预约二维码令牌哈希 AS qrTokenHash, 预约时间 AS bookTime, "
            + "核销操作人账号ID AS verifyAccountId, 核销时间 AS verifyTime, 创建时间 AS createTime "
            + "FROM appointment WHERE 预约二维码令牌哈希 = #{hash} LIMIT 1")
    Appointment selectByTokenHash(String hash);
}
