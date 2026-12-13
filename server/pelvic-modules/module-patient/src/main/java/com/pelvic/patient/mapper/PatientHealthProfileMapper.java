package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.PatientHealthProfile;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface PatientHealthProfileMapper extends BaseMapper<PatientHealthProfile> {

    @Select("SELECT 健康档案ID AS id, 患者ID AS patientId, 既往运动情况 AS exerciseHistory, 大便情况 AS stool, "
            + "小便情况 AS urine, 性生活频率次每周 AS sexFrequencyWeekly, 性生活频率次每月 AS sexFrequencyMonthly, "
            + "冶游史 AS promiscuityHistory, 既往史状态 AS pastHistoryStatus, 手术史状态 AS surgeryStatus, "
            + "男性性功能障碍状态 AS maleSexualDysfunctionStatus, 吸烟支每天 AS smokingPerDay, "
            + "饮酒ml每天 AS alcoholMlPerDay, 茶咖啡ml每天 AS teaCoffeeMlPerDay, 久坐小时每天 AS sedentaryHoursPerDay, "
            + "久站小时每天 AS standingHoursPerDay, 其他习惯 AS otherHabits, 逻辑删除 AS deleted, "
            + "创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM patient_health_profile WHERE 患者ID = #{patientId} AND 逻辑删除 = 0 LIMIT 1")
    PatientHealthProfile selectByPatientId(Long patientId);
}
