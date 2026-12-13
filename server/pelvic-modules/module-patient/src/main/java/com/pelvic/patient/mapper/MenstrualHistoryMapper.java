package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.MenstrualHistory;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 月经史（女性专属，每位患者最多一条） */
@Mapper
public interface MenstrualHistoryMapper extends BaseMapper<MenstrualHistory> {

    @Select("SELECT 月经史ID AS id, 患者ID AS patientId, 是否绝经 AS menopause, 月经持续天数 AS menstruationDays, "
            + "月经周期天数 AS cycleDays, 痛经是否存在 AS dysmenorrheaExists, 痛经VAS AS dysmenorrheaVas, "
            + "末次月经年月 AS lastMenstrualYearMonth, 绝经年龄 AS menopauseAge, "
            + "创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM menstrual_history WHERE 患者ID = #{patientId} LIMIT 1")
    MenstrualHistory selectByPatientId(Long patientId);
}
