package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.AuxiliaryExamination;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

/** 辅助检查记录 */
@Mapper
public interface AuxiliaryExaminationMapper extends BaseMapper<AuxiliaryExamination> {

    /** 某次检查的辅助检查记录（按创建时间正序） */
    @Select("SELECT 辅助检查ID AS id, 检查ID AS examinationId, 检查类型 AS examType, "
            + "检查日期 AS examDate, 检查结果或说明 AS result, 创建时间 AS createTime "
            + "FROM auxiliary_examination WHERE 检查ID = #{examinationId} ORDER BY 辅助检查ID")
    List<AuxiliaryExamination> selectByExaminationId(Long examinationId);
}
