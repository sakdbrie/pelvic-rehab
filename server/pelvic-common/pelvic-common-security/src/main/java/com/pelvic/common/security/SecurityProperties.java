package com.pelvic.common.security;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/** 安全配置：pelvic.security.* */
@Data
@Component
@ConfigurationProperties(prefix = "pelvic.security")
public class SecurityProperties {

    /** 免登录路径（前缀匹配） */
    private List<String> whitelist = new ArrayList<>();
    /** accessToken 有效期（秒）：默认平台兜底（登录时固定，不续期） */
    private long tokenTtlSeconds = 7200;
    /** 网页后台（WEB_ADMIN）accessToken 有效期（秒）：5 小时，每次鉴权滑动续期（2026-12-30 起） */
    private long webAdminTokenTtlSeconds = 18000;
    /** 患者端小程序（MINI_PATIENT）accessToken 有效期（秒）：30 天，每次鉴权滑动续期 */
    private long miniPatientTokenTtlSeconds = 2592000;
    /** 医生端小程序（MINI_DOCTOR）accessToken 有效期（秒）：30 天，每次鉴权滑动续期（2026-12-30 起） */
    private long miniDoctorTokenTtlSeconds = 2592000;
}
