package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireQuestion;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;

@Mapper
public interface QuestionMapper extends BaseMapper<QuestionnaireQuestion> {

    @Select("SELECT 题目ID AS id, 量表ID AS scaleId, 题号 AS questionNo, 题目内容 AS title, 题型 AS type, "
            + "是否必答 AS required, 是否反向计分 AS reverseScored, 维度ID AS dimensionId, 排序号 AS sortNo, "
            + "逻辑删除 AS deleted, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM questionnaire_question WHERE 量表ID = #{scaleId} AND 逻辑删除 = 0 ORDER BY 排序号, 题目ID")
    List<QuestionnaireQuestion> selectByScale(Long scaleId);

    /** 医生端编辑：整表题目置逻辑删除（选项由 OptionMapper 同批置删） */
    @Update("UPDATE questionnaire_question SET 逻辑删除 = 1 WHERE 量表ID = #{scaleId} AND 逻辑删除 = 0")
    int softDeleteByScale(Long scaleId);
}
