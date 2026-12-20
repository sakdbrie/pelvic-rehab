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
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 微信手机号快速验证（getPhoneNumber 组件 code 换取，契约 #A）：
 * ① cgi-bin/token 取 access_token——进程内缓存（有效期 7200s，提前 300s 过期，双检锁防并发重取）；
 * ② wxa/business/getuserphonenumber 用 code 换 purePhoneNumber（countryCode 须为 86）。
 * code 一次性、5 分钟有效，同一 code 不可重复调用。微信错误 message 可展示，一律走 BizException（HTTP 200 code=400），不落 500。
 */
@Service
public class WechatPhoneService {

    /** access_token 类 errcode：作废缓存后重取一次 */
    private static final int ERR_INVALID_CREDENTIAL = 40001;
    private static final int ERR_TOKEN_EXPIRED = 42001;
    private static final int ERR_TOKEN_CHECK_FAIL = 40014;
    /** 提前过期时间（秒）：避免边界时刻用旧 token 失败 */
    private static final long EXPIRE_AHEAD_SECONDS = 300;

    @Autowired
    private WechatProperties wechatProperties;
    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    /** 进程内 access_token 缓存：platform → 令牌与过期时间（epoch millis） */
    private final Map<String, TokenCache> tokenCache = new ConcurrentHashMap<>();

    private static class TokenCache {
        volatile String token;
        volatile long expireAt;
    }

    public record PhoneResult(String phone) {
    }

    /** getPhoneNumber code → 完整手机号（失败抛 BizException，message 可直接展示） */
    public PhoneResult exchange(String platform, String code) {
        String token = getAccessToken(platform);
        JsonNode node = callGetPhoneNumber(platform, token, code);
        if (node == null) {
            // access_token 失效：作废缓存重取一次（防并发重取靠 getAccessToken 内双检锁）
            invalidateToken(platform);
            token = getAccessToken(platform);
            node = callGetPhoneNumber(platform, token, code);
            if (node == null) {
                throw new BizException("微信接口凭证异常，请稍后重试");
            }
        }
        return parsePhone(node);
    }

    /** @return 成功响应节点；access_token 类错误返回 null；其余错误抛 BizException */
    private JsonNode callGetPhoneNumber(String platform, String token, String code) {
        String url = wechatProperties.getPhoneNumberUrl() + "?access_token=" + enc(token);
        String payload;
        try {
            payload = objectMapper.writeValueAsString(Map.of("code", code));
        } catch (Exception e) {
            throw new BizException("获取微信手机号失败：请求构造异常");
        }
        String body;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            body = response.body();
        } catch (Exception e) {
            throw new BizException("获取微信手机号请求失败，请稍后重试");
        }
        JsonNode node;
        try {
            node = objectMapper.readTree(body);
        } catch (Exception e) {
            throw new BizException("获取微信手机号响应异常，请稍后重试");
        }
        if (node.hasNonNull("errcode") && node.get("errcode").asInt() != 0) {
            int errcode = node.get("errcode").asInt();
            if (errcode == ERR_INVALID_CREDENTIAL || errcode == ERR_TOKEN_EXPIRED || errcode == ERR_TOKEN_CHECK_FAIL) {
                return null;
            }
            throw new BizException(friendlyMessage(errcode, node));
        }
        return node;
    }

    /** 常见错误码转用户可读文案；未知错误带微信 errmsg 原样透出 */
    private String friendlyMessage(int errcode, JsonNode node) {
        switch (errcode) {
            case 40013:
                return "微信 AppID 无效，请联系管理员";
            case 40029:
            case 40051:
            case 40163:
                return "code 无效或已过期，请重新授权手机号";
            case 61021:
                return "当前小程序未认证，暂无法使用微信手机号快速验证";
            case 40125:
                return "微信手机号快速验证额度已用完，请联系管理员";
            default:
                String msg = node.hasNonNull("errmsg") ? node.get("errmsg").asText() : "未知错误";
                return "获取微信手机号失败：" + msg;
        }
    }

    /** 解析 phone_info.purePhoneNumber（countryCode 须为 86） */
    private PhoneResult parsePhone(JsonNode node) {
        JsonNode phoneInfo = node.get("phone_info");
        if (phoneInfo == null || !phoneInfo.hasNonNull("purePhoneNumber")
                || phoneInfo.get("purePhoneNumber").asText().isBlank()) {
            throw new BizException("获取微信手机号失败：未获取到手机号");
        }
        String phone = phoneInfo.get("purePhoneNumber").asText();
        String countryCode = phoneInfo.hasNonNull("countryCode") ? phoneInfo.get("countryCode").asText() : null;
        if (countryCode != null && !"86".equals(countryCode)) {
            throw new BizException("仅支持中国大陆手机号");
        }
        return new PhoneResult(phone);
    }

    /** 取 access_token：缓存有效直接返回；过期/缺失时双检锁内重取，防并发重复调微信 */
    private String getAccessToken(String platform) {
        WechatProperties.App app = wechatProperties.requireApp(platform);
        TokenCache cache = tokenCache.computeIfAbsent(platform, k -> new TokenCache());
        long now = System.currentTimeMillis();
        if (cache.token != null && now < cache.expireAt) {
            return cache.token;
        }
        synchronized (cache) {
            if (cache.token != null && System.currentTimeMillis() < cache.expireAt) {
                return cache.token;
            }
            TokenResult result = fetchAccessToken(app);
            cache.token = result.token();
            cache.expireAt = result.expireAt();
            return cache.token;
        }
    }

    private void invalidateToken(String platform) {
        TokenCache cache = tokenCache.get(platform);
        if (cache != null) {
            synchronized (cache) {
                cache.token = null;
                cache.expireAt = 0;
            }
        }
    }

    private TokenResult fetchAccessToken(WechatProperties.App app) {
        String url = wechatProperties.getTokenUrl()
                + "?grant_type=client_credential"
                + "&appid=" + enc(app.getAppId())
                + "&secret=" + enc(app.getSecret());
        String body;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            body = response.body();
        } catch (Exception e) {
            throw new BizException("获取微信接口凭证失败，请稍后重试");
        }
        JsonNode node;
        try {
            node = objectMapper.readTree(body);
        } catch (Exception e) {
            throw new BizException("获取微信接口凭证响应异常，请稍后重试");
        }
        if (node.hasNonNull("errcode") && node.get("errcode").asInt() != 0) {
            String msg = node.hasNonNull("errmsg") ? node.get("errmsg").asText() : "未知错误";
            throw new BizException("获取微信接口凭证失败：" + msg);
        }
        String token = node.hasNonNull("access_token") ? node.get("access_token").asText() : null;
        if (token == null || token.isBlank()) {
            throw new BizException("获取微信接口凭证失败：未返回 access_token");
        }
        long expiresIn = node.hasNonNull("expires_in") ? node.get("expires_in").asLong(7200) : 7200;
        long expireAt = System.currentTimeMillis() + Math.max(expiresIn - EXPIRE_AHEAD_SECONDS, 60) * 1000L;
        return new TokenResult(token, expireAt);
    }

    private record TokenResult(String token, long expireAt) {
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
