package com.pelvic.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.auth.entity.Account;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface AccountMapper extends BaseMapper<Account> {

    @Select("SELECT 账号ID AS id, 手机号密文 AS phoneCipher, 手机号HMAC AS phoneHmac, "
            + "账号状态 AS status, 注册来源 AS registerSource, "
            + "最后登录时间 AS lastLoginTime, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM account WHERE 手机号HMAC = #{hmac} LIMIT 1")
    Account selectByPhoneHmac(String hmac);

    @Update("UPDATE account SET 最后登录时间 = NOW() WHERE 账号ID = #{accountId}")
    int updateLastLoginTime(Long accountId);

    /** 换绑改号：更新手机号密文/HMAC（并发由唯一索引 uk_account_phone_hmac 兜底） */
    @Update("UPDATE account SET 手机号密文 = #{phoneCipher}, 手机号HMAC = #{phoneHmac}, 更新时间 = NOW() "
            + "WHERE 账号ID = #{accountId}")
    int updatePhone(Long accountId, String phoneCipher, String phoneHmac);

    /** 医生/患者业务身份（登录响应 user.userId 用） */
    @Select("SELECT 医生ID FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorId(Long accountId);

    @Select("SELECT 编号 FROM doctor WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectDoctorNo(Long accountId);

    @Select("SELECT 患者ID FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectPatientId(Long accountId);

    /** 患者档案姓名（账号显示名来源之一；未填档案为 null） */
    @Select("SELECT 姓名 FROM patient WHERE 账号ID = #{accountId} AND 是否删除 = 0 LIMIT 1")
    String selectPatientName(Long accountId);

    @Select("SELECT 患者编号 FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    String selectPatientNo(Long accountId);

    /** 当前用户信息（GET /auth/me） */
    @Select("SELECT d.姓名 FROM doctor d WHERE d.账号ID = #{accountId} LIMIT 1")
    String selectDoctorName(Long accountId);

    @Select("SELECT d.职称 FROM doctor d WHERE d.账号ID = #{accountId} LIMIT 1")
    String selectDoctorTitle(Long accountId);

    @Select("SELECT dep.科室名称 FROM doctor d JOIN department dep ON dep.科室ID = d.科室ID WHERE d.账号ID = #{accountId} LIMIT 1")
    String selectDeptName(Long accountId);

    /** 初次短信登录：授予默认医生角色（角色ID=2 见种子数据） */
    @Insert("INSERT INTO sys_user_role (账号ID, 角色ID, 授权时间) VALUES (#{accountId}, 2, NOW())")
    int grantDefaultDoctorRole(Long accountId);

    /** 小程序注册新患者：授予默认患者角色（角色ID=3 见种子数据） */
    @Insert("INSERT INTO sys_user_role (账号ID, 角色ID, 授权时间) VALUES (#{accountId}, 3, NOW())")
    int grantDefaultPatientRole(Long accountId);

    /** 医生信息校验（功能文档 21）：姓名 + 科室名称 + 医生编号 → 账号ID（仅审核通过的医生） */
    @Select("SELECT d.账号ID FROM doctor d JOIN department dep ON dep.科室ID = d.科室ID "
            + "WHERE d.姓名 = #{name} AND dep.科室名称 = #{department} AND d.编号 = #{doctorNo} "
            + "AND d.审核状态 = '审核通过' LIMIT 1")
    Long selectDoctorAccountIdByInfo(String name, String department, Long doctorNo);
}
