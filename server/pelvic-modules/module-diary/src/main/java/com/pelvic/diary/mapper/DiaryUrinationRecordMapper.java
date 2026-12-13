package com.pelvic.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.diary.entity.UrinationRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface DiaryUrinationRecordMapper extends BaseMapper<UrinationRecord> {

    /** 历史记录：按患者+日期（可空）+未删除，时间倒序，最多 100 条 */
    @Select("<script>"
            + "SELECT 排尿记录ID AS id, 患者ID AS patientId, 记录类型 AS recordType, 发生时间 AS occurTime, "
            + "饮水量ml AS waterMl, 自主排尿量ml AS urineMl, 漏尿量ml AS leakMl, 导尿量ml AS catheterMl, "
            + "残余尿量ml AS residualMl, 备注 AS remark, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM urination_record WHERE 患者ID = #{patientId} AND 删除时间 IS NULL "
            + "<if test='from != null'> AND 发生时间 &gt;= #{from} </if>"
            + "<if test='to != null'> AND 发生时间 &lt; #{to} </if>"
            + "ORDER BY 发生时间 DESC LIMIT 100"
            + "</script>")
    List<UrinationRecord> selectListByPatient(Long patientId, LocalDateTime from, LocalDateTime to);

    /** 统计窗口内记录数（预警规则"排便次数/排尿次数"用，本表用于排尿类指标） */
    @Select("SELECT COUNT(1) FROM urination_record WHERE 患者ID = #{patientId} AND 删除时间 IS NULL "
            + "AND 发生时间 &gt;= #{from}")
    int countSince(Long patientId, LocalDateTime from);

    /** 逻辑删除 */
    @Update("UPDATE urination_record SET 删除时间 = NOW() WHERE 排尿记录ID = #{id} AND 删除时间 IS NULL")
    int softDelete(Long id);
}
