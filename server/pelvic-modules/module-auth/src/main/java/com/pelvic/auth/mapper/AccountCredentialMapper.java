package com.pelvic.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.auth.entity.AccountCredential;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface AccountCredentialMapper extends BaseMapper<AccountCredential> {

    @Select("SELECT 凭证ID AS id, 账号ID AS accountId, 网页登录名 AS loginName, 密码哈希 AS passwordHash, "
            + "密码更新时间 AS passwordUpdateTime, 连续失败次数 AS failCount, 锁定截止时间 AS lockedUntil, "
            + "创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM account_credential WHERE 账号ID = #{accountId} LIMIT 1")
    AccountCredential selectByAccountId(Long accountId);

    @Update("UPDATE account_credential SET 连续失败次数 = #{failCount}, 锁定截止时间 = #{lockedUntil} WHERE 账号ID = #{accountId}")
    int updateFail(Long accountId, Integer failCount, java.time.LocalDateTime lockedUntil);

    @Update("UPDATE account_credential SET 密码哈希 = #{hash}, 密码更新时间 = NOW() WHERE 账号ID = #{accountId}")
    int updatePassword(Long accountId, String hash);

    /**
     * 管理员重置密码（后端实现逻辑.md 第 8 节）：
     * 不存在凭证则新建，已存在则覆盖密码哈希；同时清零失败次数并解除锁定。
     * 依赖 account_credential.账号ID 唯一键，原子 upsert。
     */
    @Insert("INSERT INTO account_credential (账号ID, 网页登录名, 密码哈希, 密码更新时间, 连续失败次数, 锁定截止时间) "
            + "VALUES (#{accountId}, #{loginName}, #{hash}, NOW(), 0, NULL) "
            + "ON DUPLICATE KEY UPDATE 网页登录名 = VALUES(网页登录名), 密码哈希 = VALUES(密码哈希), "
            + "密码更新时间 = NOW(), 连续失败次数 = 0, 锁定截止时间 = NULL")
    int upsertReset(@Param("accountId") Long accountId, @Param("loginName") String loginName, @Param("hash") String hash);
}
