package com.pelvic.common.web.wechat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 微信 access_token 公共缓存（按 appId 维度）：
 * 微信规定同一 appid 重新获取 token 会使旧 token 失效，因此全应用必须共享同一份缓存——
 * 手机号快速验证（module-auth）与订阅消息推送（pelvic-job）都走这里，避免互相作废。
 * 缓存有效期 7200s、提前 300s 过期、双检锁防并发重取（模式沿用原 WechatPhoneService）。
 */
@Component
public class WechatTokenProvider {

    /** 提前过期时间（秒）：避免边界时刻用旧 token 失败 */
    private static final long EXPIRE_AHEAD_SECONDS = 300;

    @Value("${pelvic.wechat.token-url:https://api.weixin.qq.com/cgi-bin/token}")
    private String tokenUrl;

    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    /** appId → 令牌与过期时间（epoch millis） */
    private final Map<String, TokenCache> cache = new ConcurrentHashMap<>();

    private static class TokenCache {
        volatile String token;
        volatile long expireAt;
    }

    private record TokenResult(String token, long expireAt) {
    }

    /** 取 access_token：缓存有效直接返回；过期/缺失时双检锁内重取 */
    public String getAccessToken(String appId, String secret) {
        TokenCache entry = cache.computeIfAbsent(appId, k -> new TokenCache());
        if (entry.token != null && System.currentTimeMillis() < entry.expireAt) {
            return entry.token;
        }
        synchronized (entry) {
            if (entry.token != null && System.currentTimeMillis() < entry.expireAt) {
                return entry.token;
            }
            TokenResult result = fetch(appId, secret);
            entry.token = result.token();
            entry.expireAt = result.expireAt();
            return result.token();
        }
    }

    /** access_token 类错误（40001/42001/40014）后调用：作废缓存，下次调用重新获取 */
    public void invalidate(String appId) {
        TokenCache entry = cache.get(appId);
        if (entry != null) {
            synchronized (entry) {
                entry.token = null;
                entry.expireAt = 0;
            }
        }
    }

    private TokenResult fetch(String appId, String secret) {
        String url = tokenUrl + "?grant_type=client_credential"
                + "&appid=" + enc(appId)
                + "&secret=" + enc(secret);
        String body;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            body = response.body();
        } catch (Exception e) {
            throw new IllegalStateException("获取微信接口凭证失败，请稍后重试");
        }
        JsonNode node;
        try {
            node = objectMapper.readTree(body);
        } catch (Exception e) {
            throw new IllegalStateException("获取微信接口凭证响应异常，请稍后重试");
        }
        if (node.hasNonNull("errcode") && node.get("errcode").asInt() != 0) {
            String msg = node.hasNonNull("errmsg") ? node.get("errmsg").asText() : "未知错误";
            throw new IllegalStateException("获取微信接口凭证失败：" + msg);
        }
        String token = node.hasNonNull("access_token") ? node.get("access_token").asText() : null;
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("获取微信接口凭证失败：未返回 access_token");
        }
        long expiresIn = node.hasNonNull("expires_in") ? node.get("expires_in").asLong(7200) : 7200;
        long expireAt = System.currentTimeMillis() + Math.max(expiresIn - EXPIRE_AHEAD_SECONDS, 60) * 1000L;
        return new TokenResult(token, expireAt);
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
