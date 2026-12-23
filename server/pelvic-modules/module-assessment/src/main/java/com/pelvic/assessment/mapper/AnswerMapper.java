package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.dto.AnswerDetailRow;
import com.pelvic.assessment.entity.QuestionnaireAnswer;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface AnswerMapper extends BaseMapper<QuestionnaireAnswer> {

    /** 某填写记录的全部答案（关联题目内容与题号，按题号排序；矩阵题答案带行列ID） */
    @Select("SELECT a.答案ID AS answerId, a.题目ID AS questionId, q.题目内容 AS title, "
            + "a.文本或数值答案 AS textValue, a.得分 AS score, q.题号 AS questionNo, "
            + "a.题目行ID AS rowId, a.题目列ID AS colId "
            + "FROM questionnaire_answer a JOIN questionnaire_question q ON q.题目ID = a.题目ID "
            + "WHERE a.填写记录ID = #{submissionId} ORDER BY q.排序号, q.题目ID, a.答案ID")
    List<AnswerDetailRow> selectDetailRows(Long submissionId);

    /** 某答案所选选项文字 */
    @Select("SELECT o.选项文字 FROM answer_option ao JOIN questionnaire_option o ON o.选项ID = ao.选项ID "
            + "WHERE ao.答案ID = #{answerId} ORDER BY o.排序号")
    List<String> selectOptionTexts(Long answerId);

    @Delete("DELETE FROM questionnaire_answer WHERE 填写记录ID = #{submissionId}")
    int deleteBySubmission(Long submissionId);
}
