package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireQuestionCol;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface QuestionColMapper extends BaseMapper<QuestionnaireQuestionCol> {

    @Select("SELECT c.题目列ID AS id, c.题目ID AS questionId, c.列文字 AS text, c.维度ID AS dimensionId, "
            + "c.排序号 AS sortNo, c.逻辑删除 AS deleted "
            + "FROM questionnaire_question_col c JOIN questionnaire_question q ON q.题目ID = c.题目ID "
            + "WHERE q.量表ID = #{scaleId} AND c.逻辑删除 = 0 AND q.逻辑删除 = 0 "
            + "ORDER BY q.排序号, c.排序号, c.题目列ID")
    List<QuestionnaireQuestionCol> selectByScale(Long scaleId);
}
