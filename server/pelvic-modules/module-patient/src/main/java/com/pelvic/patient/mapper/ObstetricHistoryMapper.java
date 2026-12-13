package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.ObstetricHistory;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 孕产史摘要（女性专属，每位患者最多一条） */
@Mapper
public interface ObstetricHistoryMapper extends BaseMapper<ObstetricHistory> {

    @Select("SELECT 孕产史ID AS id, 患者ID AS patientId, 怀孕次数 AS pregnancyCount, 分娩次数 AS deliveryCount, "
            + "流产次数 AS abortionCount, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM obstetric_history WHERE 患者ID = #{patientId} LIMIT 1")
    ObstetricHistory selectByPatientId(Long patientId);
}
