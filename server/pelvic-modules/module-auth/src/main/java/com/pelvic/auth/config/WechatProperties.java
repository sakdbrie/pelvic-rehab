package com.pelvic.auth.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/** 微信小程序配置：pelvic.wechat.*（AppID/AppSecret 仅存服务端，勿提交 git） */
@Data
@Component
@ConfigurationProperties(prefix = "pelvic.wechat")
public class WechatProperties {

    /** code2session 接口地址 */
    private String code2sessionUrl = "https://api.weixin.qq.com/sns/jscode2session";

    /** access_token 获取地址（getPhoneNumber 换号用，契约 #A） */
    private String tokenUrl = "https://api.weixin.qq.com/cgi-bin/token";

    /** getuserphonenumber 接口地址（getPhoneNumber 换号用，契约 #A） */
    private String phoneNumberUrl = "https://api.weixin.qq.com/wxa/business/getuserphonenumber";

    /** 小程序配置：key 为平台（MINI_PATIENT / MINI_DOCTOR） */
    private Map<String, App> apps = new HashMap<>();

    @Data
    public static class App {
        private String appId;
        private String secret;
    }

    public App requireApp(String platform) {
        App app = apps.get(platform);
        if (app == null || app.getAppId() == null || app.getAppId().isBlank()) {
            throw new com.pelvic.common.core.exception.BizException("微信登录未配置（" + platform + "），请检查 pelvic.wechat.apps");
        }
        return app;
    }
}
