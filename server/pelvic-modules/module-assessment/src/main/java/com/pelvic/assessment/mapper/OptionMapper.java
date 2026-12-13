package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.QuestionnaireOption;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;

@Mapper
public interface OptionMapper extends BaseMapper<QuestionnaireOption> {

    /** 量表全部有效选项（关联题目，供按题目分组） */
    @Select("SELECT o.选项ID AS id, o.题目ID AS questionId, o.选项文字 AS text, o.选项分值 AS score, "
            + "o.排序号 AS sortNo, o.字典组合ID AS dictGroupId, o.逻辑删除 AS deleted, "
            + "o.创建时间 AS createTime, o.更新时间 AS updateTime "
            + "FROM questionnaire_option o JOIN questionnaire_question q ON q.题目ID = o.题目ID "
            + "WHERE q.量表ID = #{scaleId} AND o.逻辑删除 = 0 AND q.逻辑删除 = 0 "
            + "ORDER BY o.排序号, o.选项ID")
    List<QuestionnaireOption> selectActiveByScale(Long scaleId);

    /** 医生端编辑：量表下全部选项置逻辑删除 */
    @Update("UPDATE questionnaire_option SET 逻辑删除 = 1 WHERE 题目ID IN "
            + "(SELECT 题目ID FROM questionnaire_question WHERE 量表ID = #{scaleId}) AND 逻辑删除 = 0")
    int softDeleteByScale(Long scaleId);
}
