package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireQuestionRow;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface QuestionRowMapper extends BaseMapper<QuestionnaireQuestionRow> {

    @Select("SELECT r.题目行ID AS id, r.题目ID AS questionId, r.行文字 AS text, r.排序号 AS sortNo, "
            + "r.逻辑删除 AS deleted "
            + "FROM questionnaire_question_row r JOIN questionnaire_question q ON q.题目ID = r.题目ID "
            + "WHERE q.量表ID = #{scaleId} AND r.逻辑删除 = 0 AND q.逻辑删除 = 0 "
            + "ORDER BY q.排序号, r.排序号, r.题目行ID")
    List<QuestionnaireQuestionRow> selectByScale(Long scaleId);
}
