package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.dto.SubmissionRow;
import com.pelvic.assessment.entity.QuestionnaireSubmission;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.math.BigDecimal;
import java.util.List;

@Mapper
public interface SubmissionMapper extends BaseMapper<QuestionnaireSubmission> {

    /** 患者端：填写记录列表（状态/量表可选筛选） */
    @Select("<script>"
            + "SELECT s.填写记录ID AS id, s.量表ID AS scaleId, q.量表名称 AS scaleName, "
            + "s.填写时间 AS fillTime, s.提交时间 AS submitTime, s.填写状态 AS status, s.总分 AS totalScore, "
            + "(SELECT COUNT(1) FROM questionnaire_answer a WHERE a.填写记录ID = s.填写记录ID) AS answeredCount, "
            + "(SELECT COUNT(1) FROM questionnaire_question qq WHERE qq.量表ID = s.量表ID AND qq.逻辑删除 = 0) AS questionCount "
            + "FROM questionnaire_submission s JOIN questionnaire q ON q.量表ID = s.量表ID "
            + "WHERE s.患者ID = #{patientId} AND q.逻辑删除 = 0 "
            + "<if test='status != null and status != \"\"'> AND s.填写状态 = #{status} </if>"
            + "<if test='scaleId != null'> AND s.量表ID = #{scaleId} </if>"
            + "ORDER BY s.填写时间 DESC"
            + "</script>")
    List<SubmissionRow> selectRows(Long patientId, String status, Long scaleId);

    /** 该患者该量表未完成的草稿（保存时复用） */
    @Select("SELECT 填写记录ID AS id, 患者ID AS patientId, 量表ID AS scaleId, 填写时间 AS fillTime, "
            + "填写状态 AS status, 总分 AS totalScore, 标准分 AS standardScore, "
            + "维度得分快照 AS dimensionSnapshot, 评估结果 AS resultText, "
            + "提交时间 AS submitTime, 医生点评 AS doctorComment, 点评医生ID AS commentDoctorId, 点评时间 AS commentTime, "
            + "创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM questionnaire_submission WHERE 患者ID = #{patientId} AND 量表ID = #{scaleId} "
            + "AND 填写状态 = '未完成' ORDER BY 填写记录ID DESC LIMIT 1")
    QuestionnaireSubmission selectDraft(Long patientId, Long scaleId);

    /** 草稿复用：刷新填写时间 */
    @Update("UPDATE questionnaire_submission SET 填写时间 = NOW() WHERE 填写记录ID = #{submissionId}")
    int touchDraft(Long submissionId);

    /** 提交：置状态/总分/标准分/维度得分快照/评估结果/提交时间 */
    @Update("UPDATE questionnaire_submission SET 填写状态 = '已提交', 总分 = #{totalScore}, "
            + "标准分 = #{standardScore}, 维度得分快照 = #{dimensionSnapshot}, 评估结果 = #{resultText}, "
            + "提交时间 = NOW() WHERE 填写记录ID = #{submissionId}")
    int markSubmitted(@Param("submissionId") Long submissionId, @Param("totalScore") BigDecimal totalScore,
                      @Param("standardScore") BigDecimal standardScore,
                      @Param("dimensionSnapshot") String dimensionSnapshot,
                      @Param("resultText") String resultText);

    @Delete("DELETE FROM questionnaire_submission WHERE 填写记录ID = #{submissionId}")
    int deleteBySubmission(Long submissionId);
}
