package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.ClinicLocation;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface ClinicLocationMapper extends BaseMapper<ClinicLocation> {

    @Select("SELECT 院区ID AS id, 院区名称 AS name, 地址 AS address, 是否启用 AS enabled "
            + "FROM clinic_location WHERE 是否启用 = 1 ORDER BY 院区ID")
    List<ClinicLocation> selectEnabled();

    @Select("SELECT 院区ID AS id, 院区名称 AS name, 地址 AS address, 是否启用 AS enabled "
            + "FROM clinic_location WHERE 院区名称 = #{name} LIMIT 1")
    ClinicLocation selectByName(String name);
}
