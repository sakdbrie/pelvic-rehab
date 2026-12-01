package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.ObstetricHistory;
import org.apache.ibatis.annotations.Mapper;

/** 孕产史摘要（女性专属，每位患者最多一条） */
@Mapper
public interface ObstetricHistoryMapper extends BaseMapper<ObstetricHistory> {
}
