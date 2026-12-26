package com.pelvic.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.auth.config.WechatProperties;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.web.wechat.WechatTokenProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;

/**
 * 微信手机号快速验证（getPhoneNumber 组件 code 换取，契约 #A）：
 * ① access_token 走公共缓存 {@link WechatTokenProvider}（与订阅消息推送共享，避免同 appid 重取 token 互相作废）；
 * ② wxa/business/getuserphonenumber 用 code 换 purePhoneNumber（countryCode 须为 86）。
 * code 一次性、5 分钟有效，同一 code 不可重复调用。微信错误 message 可展示，一律走 BizException（HTTP 200 code=400），不落 500。
 */
@Service
public class WechatPhoneService {

    /** access_token 类 errcode：作废缓存后重取一次 */
    private static final int ERR_INVALID_CREDENTIAL = 40001;
    private static final int ERR_TOKEN_EXPIRED = 42001;
    private static final int ERR_TOKEN_CHECK_FAIL = 40014;

    @Autowired
    private WechatProperties wechatProperties;
    @Autowired
    private WechatTokenProvider tokenProvider;
    @Autowired
    private ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public record PhoneResult(String phone) {
    }

    /** getPhoneNumber code → 完整手机号（失败抛 BizException，message 可直接展示） */
    public PhoneResult exchange(String platform, String code) {
        WechatProperties.App app = wechatProperties.requireApp(platform);
        String token = tokenProvider.getAccessToken(app.getAppId(), app.getSecret());
        JsonNode node = callGetPhoneNumber(token, code);
        if (node == null) {
            // access_token 失效：作废缓存重取一次
            tokenProvider.invalidate(app.getAppId());
            token = tokenProvider.getAccessToken(app.getAppId(), app.getSecret());
            node = callGetPhoneNumber(token, code);
            if (node == null) {
                throw new BizException("微信接口凭证异常，请稍后重试");
            }
        }
        return parsePhone(node);
    }

    /** @return 成功响应节点；access_token 类错误返回 null；其余错误抛 BizException */
    private JsonNode callGetPhoneNumber(String token, String code) {
        String url = wechatProperties.getPhoneNumberUrl() + "?access_token=" + token;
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
}
