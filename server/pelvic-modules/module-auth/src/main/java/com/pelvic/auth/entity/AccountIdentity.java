package com.pelvic.auth.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 账号登录身份绑定（微信 openid 等第三方身份与账号的 1:N 关系，开发方案 3.5） */
@Data
@TableName("account_identity")
public class AccountIdentity {

    @TableId(value = "身份绑定ID", type = IdType.AUTO)
    private Long id;

    @TableField("账号ID")
    private Long accountId;

    /** PHONE / WECHAT_OPENID / WECHAT_UNIONID */
    @TableField("身份类型")
    private String identityType;

    /** LOCAL / WECHAT */
    @TableField("身份提供方")
    private String provider;

    @TableField("小程序AppID")
    private String appId;

    /** 身份值密文（openid 等，AES 加密存储） */
    @TableField("身份值密文或标识")
    private String identityCipher;

    /** 身份查询哈希（登录时按哈希反查账号） */
    @TableField("身份查询哈希")
    private String identityHash;

    @TableField("验证时间")
    private LocalDateTime verifiedAt;

    @TableField("绑定状态")
    private String bindStatus;

    @TableField("创建时间")
    private LocalDateTime createTime;

    @TableField("更新时间")
    private LocalDateTime updateTime;
}
