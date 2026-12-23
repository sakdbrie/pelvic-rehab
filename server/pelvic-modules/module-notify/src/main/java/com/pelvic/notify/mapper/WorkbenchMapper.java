package com.pelvic.notify.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 医生工作台摘要查询 */
@Mapper
public interface WorkbenchMapper {

    @Select("SELECT d.姓名 FROM doctor d WHERE d.账号ID = #{accountId} LIMIT 1")
    String selectDoctorName(Long accountId);

    @Select("SELECT dep.科室名称 FROM doctor d JOIN department dep ON dep.科室ID = d.科室ID WHERE d.账号ID = #{accountId} LIMIT 1")
    String selectDepartmentName(Long accountId);
}
