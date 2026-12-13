package com.pelvic.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.diary.entity.Alert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface DiaryAlertMapper extends BaseMapper<Alert> {

    /** 患者已触发预警的排尿记录ID集合（历史记录异常标红批量判断用） */
    @Select("SELECT DISTINCT 触发排尿记录ID FROM alert WHERE 患者ID = #{patientId} AND 触发排尿记录ID IS NOT NULL")
    List<Long> selectUrinationRecordIdsWithAlert(Long patientId);

    /** 患者已触发预警的排便记录ID集合 */
    @Select("SELECT DISTINCT 触发排便记录ID FROM alert WHERE 患者ID = #{patientId} AND 触发排便记录ID IS NOT NULL")
    List<Long> selectDefecationRecordIdsWithAlert(Long patientId);
}
