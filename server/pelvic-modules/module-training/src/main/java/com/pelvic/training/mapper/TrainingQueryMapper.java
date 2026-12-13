package com.pelvic.training.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 跨表辅助查询 */
@Mapper
public interface TrainingQueryMapper {

    /** 当前登录账号对应的患者ID */
    @Select("SELECT 患者ID FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectPatientIdByAccountId(Long accountId);

    /** 当前登录账号对应的医生ID */
    @Select("SELECT 医生ID FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorIdByAccountId(Long accountId);
}
