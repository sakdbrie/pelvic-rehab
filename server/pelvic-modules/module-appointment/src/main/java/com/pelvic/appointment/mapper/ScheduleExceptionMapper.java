package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.ScheduleException;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.time.LocalDate;

@Mapper
public interface ScheduleExceptionMapper extends BaseMapper<ScheduleException> {

    @Select("SELECT 排班例外ID AS id, 例外日期 AS date, 是否开放预约 AS open, 例外说明 AS note, 操作账号ID AS operatorAccountId "
            + "FROM schedule_exception WHERE 例外日期 = #{date} LIMIT 1")
    ScheduleException selectByDate(LocalDate date);
}
