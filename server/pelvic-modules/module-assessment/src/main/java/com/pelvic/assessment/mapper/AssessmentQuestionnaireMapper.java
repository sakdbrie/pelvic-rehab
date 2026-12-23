package com.pelvic.assessment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.assessment.dto.DoctorScaleRow;
import com.pelvic.assessment.dto.ScaleSummaryRow;
import com.pelvic.assessment.entity.Questionnaire;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;

@Mapper
public interface AssessmentQuestionnaireMapper extends BaseMapper<Questionnaire> {

    /** 患者端：已发布且未删除的量表清单 */
    @Select("SELECT 量表ID AS id, 量表名称 AS name FROM questionnaire "
            + "WHERE 状态 = '已发布' AND 逻辑删除 = 0 ORDER BY 量表ID")
    List<ScaleSummaryRow> selectPublished();

    /** 患者端：该患者各量表最近填写日期（未填写为 null） */
    @Select("SELECT 量表ID AS scaleId, MAX(COALESCE(提交时间, 填写时间)) AS lastTime "
            + "FROM questionnaire_submission WHERE 患者ID = #{patientId} GROUP BY 量表ID")
    List<ScaleSummaryRow.LastTimeRow> selectLastTimes(Long patientId);

    /** 医生端：全部未删除量表 */
    @Select("SELECT q.量表ID AS id, q.量表名称 AS name, q.量表编码 AS code, q.状态 AS status, "
            + "(SELECT COUNT(1) FROM questionnaire_question qq WHERE qq.量表ID = q.量表ID AND qq.逻辑删除 = 0) AS questionCount, "
            + "q.创建时间 AS createTime "
            + "FROM questionnaire q WHERE q.逻辑删除 = 0 ORDER BY q.量表ID")
    List<DoctorScaleRow> selectAllForDoctor();

    /** 医生端：逻辑删除量表（题目选项不动） */
    @Update("UPDATE questionnaire SET 逻辑删除 = 1 WHERE 量表ID = #{scaleId} AND 逻辑删除 = 0")
    int softDelete(Long scaleId);
}
