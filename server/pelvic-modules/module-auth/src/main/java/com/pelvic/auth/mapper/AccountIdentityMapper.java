package com.pelvic.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.auth.entity.AccountIdentity;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface AccountIdentityMapper extends BaseMapper<AccountIdentity> {

    /** 同一 AppID 下同一 openid 只保留一个有效绑定：解绑其他账号上的旧绑定 */
    @Update("UPDATE account_identity SET 绑定状态 = '已解绑', 更新时间 = NOW() "
            + "WHERE 身份查询哈希 = #{identityHash} AND 小程序AppID = #{appId} "
            + "AND 账号ID <> #{accountId} AND 绑定状态 = '有效'")
    int unbindOtherAccounts(String identityHash, String appId, Long accountId);

    /** 按查询哈希查找有效绑定（登录时反查账号；openid 按 AppID 隔离） */
    @Select("SELECT 身份绑定ID AS id, 账号ID AS accountId, 身份类型 AS identityType, 身份提供方 AS provider, "
            + "小程序AppID AS appId, 身份值密文或标识 AS identityCipher, 身份查询哈希 AS identityHash, "
            + "验证时间 AS verifiedAt, 绑定状态 AS bindStatus, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM account_identity "
            + "WHERE 身份类型 = #{identityType} AND 身份查询哈希 = #{identityHash} AND 小程序AppID = #{appId} "
            + "AND 绑定状态 = '有效' LIMIT 1")
    AccountIdentity selectByHash(String identityType, String identityHash, String appId);

    /** 该账号是否已绑定该小程序微信身份（防重复绑定） */
    @Select("SELECT COUNT(1) FROM account_identity WHERE 账号ID = #{accountId} AND 身份类型 = 'WECHAT_OPENID' "
            + "AND 小程序AppID = #{appId} AND 绑定状态 = '有效'")
    int countWechatBinding(Long accountId, String appId);

    /** 该账号全部有效身份绑定数（合并前校验「仅一条 openid 绑定」） */
    @Select("SELECT COUNT(1) FROM account_identity WHERE 账号ID = #{accountId} AND 绑定状态 = '有效'")
    int countBindings(Long accountId);

    /** 账号合并：把原账号的全部有效身份绑定转移到目标账号 */
    @Update("UPDATE account_identity SET 账号ID = #{toAccountId}, 更新时间 = NOW() "
            + "WHERE 账号ID = #{fromAccountId} AND 绑定状态 = '有效'")
    int transferBindings(Long fromAccountId, Long toAccountId);
}
