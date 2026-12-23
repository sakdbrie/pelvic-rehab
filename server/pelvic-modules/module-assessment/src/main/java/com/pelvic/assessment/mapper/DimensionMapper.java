package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireDimension;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface DimensionMapper extends BaseMapper<QuestionnaireDimension> {

    @Select("SELECT 维度ID AS id, 量表ID AS scaleId, 维度名称 AS name, 计分方式 AS method, "
            + "维度系数 AS factor, 是否计入总分 AS inTotal, 排序号 AS sortNo "
            + "FROM questionnaire_dimension WHERE 量表ID = #{scaleId} ORDER BY 排序号, 维度ID")
    List<QuestionnaireDimension> selectByScale(Long scaleId);
}
