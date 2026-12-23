package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.AppointmentSlot;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface AppointmentSlotMapper extends BaseMapper<AppointmentSlot> {

    @Select("SELECT 时段ID AS id, 项目ID AS itemId, 开始时间 AS startTime, 结束时间 AS endTime, "
            + "可预约人数 AS capacity, 已预约人数 AS bookedCount, 时段状态 AS status "
            + "FROM appointment_slot WHERE 项目ID = #{itemId} AND 开始时间 >= #{from} AND 开始时间 < #{to} "
            + "ORDER BY 开始时间")
    List<AppointmentSlot> selectByItemAndRange(Long itemId, LocalDateTime from, LocalDateTime to);

    @Select("SELECT 时段ID AS id, 项目ID AS itemId, 开始时间 AS startTime, 结束时间 AS endTime, "
            + "可预约人数 AS capacity, 已预约人数 AS bookedCount, 时段状态 AS status "
            + "FROM appointment_slot WHERE 项目ID = #{itemId} AND 开始时间 = #{startTime} LIMIT 1")
    AppointmentSlot selectByItemAndStart(Long itemId, LocalDateTime startTime);

    /** 并发安全占座：仅在未满且开放时成功（影响行数=1 表示抢到） */
    @Update("UPDATE appointment_slot SET 已预约人数 = 已预约人数 + 1 "
            + "WHERE 时段ID = #{slotId} AND 已预约人数 < 可预约人数 AND 时段状态 = '开放'")
    int incrementBooked(Long slotId);

    @Update("UPDATE appointment_slot SET 已预约人数 = GREATEST(已预约人数 - 1, 0) WHERE 时段ID = #{slotId}")
    int decrementBooked(Long slotId);
}
