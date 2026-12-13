package com.pelvic.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.auth.config.WechatProperties;
import com.pelvic.common.core.exception.BizException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * 微信小程序登录态换取（开发方案 3.5）：
 * wx.login 的 code → jscode2session → openid（session_key 仅用于解密，本项目不存）。
 * 注意：code 一次性、5 分钟有效，同一 code 不可重复调用。
 */
@Service
public class WechatCodeService {

    @Autowired
    private WechatProperties wechatProperties;
    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public record WechatSession(String openid, String unionid) {
    }

    public WechatSession code2session(String platform, String code) {
        WechatProperties.App app = wechatProperties.requireApp(platform);
        String url = wechatProperties.getCode2sessionUrl()
                + "?appid=" + enc(app.getAppId())
                + "&secret=" + enc(app.getSecret())
                + "&js_code=" + enc(code)
                + "&grant_type=authorization_code";
        String body;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            body = response.body();
        } catch (Exception e) {
            throw new BizException("微信登录请求失败，请稍后重试");
        }
        JsonNode node;
        try {
            node = objectMapper.readTree(body);
        } catch (Exception e) {
            throw new BizException("微信登录响应异常，请稍后重试");
        }
        if (node.hasNonNull("errcode") && node.get("errcode").asInt() != 0) {
            String msg = node.hasNonNull("errmsg") ? node.get("errmsg").asText() : "未知错误";
            throw new BizException("微信登录失败：" + msg);
        }
        String openid = node.hasNonNull("openid") ? node.get("openid").asText() : null;
        if (openid == null || openid.isBlank()) {
            throw new BizException("微信登录失败：未获取到 openid");
        }
        String unionid = node.hasNonNull("unionid") ? node.get("unionid").asText() : null;
        return new WechatSession(openid, unionid);
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
