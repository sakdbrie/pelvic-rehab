package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.ExaminationMedication;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/** 临床用药记录 */
@Mapper
public interface ExaminationMedicationMapper extends BaseMapper<ExaminationMedication> {

    /** 某次检查的用药明细（按创建时间正序） */
    @Select("SELECT 用药记录ID AS id, 检查ID AS examinationId, 用药类别 AS category, "
            + "药物名称或说明 AS nameOrDescription, 创建时间 AS createTime "
            + "FROM examination_medication WHERE 检查ID = #{examinationId} ORDER BY 用药记录ID")
    List<ExaminationMedication> selectByExaminationId(Long examinationId);
}
