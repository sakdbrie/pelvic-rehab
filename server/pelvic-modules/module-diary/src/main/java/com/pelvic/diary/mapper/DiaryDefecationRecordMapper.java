package com.pelvic.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.diary.entity.DefecationRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface DiaryDefecationRecordMapper extends BaseMapper<DefecationRecord> {

    @Select("<script>"
            + "SELECT 排便记录ID AS id, 患者ID AS patientId, 发生时间 AS occurTime, 大便性状 AS stoolType, "
            + "排便速度 AS speed, 排便量 AS amount, 备注 AS remark, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM defecation_record WHERE 患者ID = #{patientId} AND 删除时间 IS NULL "
            + "<if test='from != null'> AND 发生时间 &gt;= #{from} </if>"
            + "<if test='to != null'> AND 发生时间 &lt; #{to} </if>"
            + "ORDER BY 发生时间 DESC LIMIT 100"
            + "</script>")
    List<DefecationRecord> selectListByPatient(Long patientId, LocalDateTime from, LocalDateTime to);

    /** 统计窗口内排便次数（预警规则"排便次数"用） */
    @Select("SELECT COUNT(1) FROM defecation_record WHERE 患者ID = #{patientId} AND 删除时间 IS NULL "
            + "AND 发生时间 &gt;= #{from}")
    int countSince(Long patientId, LocalDateTime from);

    /** 逻辑删除 */
    @Update("UPDATE defecation_record SET 删除时间 = NOW() WHERE 排便记录ID = #{id} AND 删除时间 IS NULL")
    int softDelete(Long id);
}
