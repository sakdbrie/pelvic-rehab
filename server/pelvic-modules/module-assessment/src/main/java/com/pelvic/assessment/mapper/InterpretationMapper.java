package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireInterpretation;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface InterpretationMapper extends BaseMapper<QuestionnaireInterpretation> {

    @Select("SELECT 解读ID AS id, 量表ID AS scaleId, 适用分值 AS scoreTarget, 维度ID AS dimensionId, "
            + "分值下限 AS min, 分值上限 AS max, 结论文案 AS text, 排序号 AS sortNo "
            + "FROM questionnaire_interpretation WHERE 量表ID = #{scaleId} ORDER BY 排序号, 解读ID")
    List<QuestionnaireInterpretation> selectByScale(Long scaleId);
}
