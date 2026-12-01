package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.GeneralInspection;
import org.apache.ibatis.annotations.Mapper;

/** 一般视诊（男女通用，每检查最多一条） */
@Mapper
public interface GeneralInspectionMapper extends BaseMapper<GeneralInspection> {
}
