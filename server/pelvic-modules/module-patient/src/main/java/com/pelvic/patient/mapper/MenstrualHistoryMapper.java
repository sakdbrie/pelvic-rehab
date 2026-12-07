package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.MenstrualHistory;
import org.apache.ibatis.annotations.Mapper;

/** 月经史（女性专属，每位患者最多一条） */
@Mapper
public interface MenstrualHistoryMapper extends BaseMapper<MenstrualHistory> {
}
