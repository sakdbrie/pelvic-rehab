package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.entity.AnswerOption;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface AnswerOptionMapper extends BaseMapper<AnswerOption> {

    @Delete("DELETE FROM answer_option WHERE 答案ID IN "
            + "(SELECT 答案ID FROM questionnaire_answer WHERE 填写记录ID = #{submissionId})")
    int deleteBySubmission(Long submissionId);
}
