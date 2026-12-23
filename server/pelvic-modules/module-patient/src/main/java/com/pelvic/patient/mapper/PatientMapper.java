package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.Patient;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface PatientMapper extends BaseMapper<Patient> {

    /** 当前登录账号对应的医生档案ID（补充信息需记录录入医生） */
    @Select("SELECT 医生ID FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorId(Long accountId);

    /** 患者账号手机号密文（详情页脱敏展示） */
    @Select("SELECT 手机号密文 FROM account WHERE 账号ID = #{accountId}")
    String selectPhoneCipherByAccountId(Long accountId);

    /** 当前登录账号对应的患者档案（患者端小程序用） */
    @Select("SELECT 患者ID AS id, 账号ID AS accountId, 患者编号 AS patientNo, 住院号 AS hospitalNo, "
            + "姓名 AS name, 性别 AS gender, 出生年月 AS birthYearMonth, 身高cm AS heightCm, 体重kg AS weightKg, "
            + "婚姻状况 AS marriage, 教育程度 AS education, 从事职业 AS job, 备注 AS remark, "
            + "是否删除 AS deleted, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM patient WHERE 账号ID = #{accountId} AND 是否删除 = 0 LIMIT 1")
    Patient selectByAccountId(Long accountId);

    /** 全部未删除患者（医生端 27 页列表；姓名模糊过滤） */
    @Select("<script>"
            + "SELECT 患者ID AS id, 账号ID AS accountId, 患者编号 AS patientNo, 姓名 AS name, 性别 AS gender "
            + "FROM patient WHERE 是否删除 = 0 "
            + "<if test='name != null and name != \"\"'> AND 姓名 LIKE CONCAT('%', #{name}, '%') </if>"
            + "ORDER BY 患者ID DESC LIMIT 100"
            + "</script>")
    List<Patient> selectActiveList(String name);
}
