package com.pelvic.job.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.common.web.wechat.WechatTokenProvider;
import com.pelvic.job.config.JobProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 微信订阅消息发送（subscribeMessage.send）：
 * access_token 走公共缓存 {@link WechatTokenProvider}（与手机号快速验证共享，避免同 appid 重取 token 互相作废）；
 * 一次性订阅：用户每次授权只对应一条消息，发送失败（用户未订阅/拒绝等）直接落失败原因，不自动重发。
 */
@Service
public class WechatSubscribeService {

    /** access_token 类 errcode：作废缓存后重取一次 */
    private static final int ERR_INVALID_CREDENTIAL = 40001;
    private static final int ERR_TOKEN_EXPIRED = 42001;
    private static final int ERR_TOKEN_CHECK_FAIL = 40014;
    /** 用户未订阅/拒绝订阅（一次性订阅未授权即用） */
    private static final int ERR_NO_SUBSCRIPTION = 43101;

    @Autowired
    private WechatTokenProvider tokenProvider;
    @Autowired
    private JobProperties jobProperties;
    @Autowired
    private ObjectMapper objectMapper;

    @Value("${pelvic.wechat.apps.MINI_PATIENT.app-id:}")
    private String patientAppId;
    @Value("${pelvic.wechat.apps.MINI_PATIENT.secret:}")
    private String patientSecret;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public record SendResult(boolean ok, String message) {
    }

    /** 发送订阅消息；返回 ok=false 时 message 为失败原因（可入库展示） */
    public SendResult send(String openid, String templateId, String templateDataJson, String page) {
        if (patientAppId == null || patientAppId.isBlank()) {
            return new SendResult(false, "微信小程序未配置");
        }
        if (templateId == null || templateId.isBlank()) {
            return new SendResult(false, "订阅消息模板ID未配置");
        }
        if (openid == null || openid.isBlank()) {
            return new SendResult(false, "账号未绑定微信身份");
        }
        JsonNode dataNode = null;
        if (templateDataJson != null && !templateDataJson.isBlank()) {
            try {
                dataNode = objectMapper.readTree(templateDataJson);
            } catch (Exception ignored) {
                // 模板数据解析失败时忽略 data 字段，仍尝试发送
            }
        }
        String token = tokenProvider.getAccessToken(patientAppId, patientSecret);
        JsonNode resp = post(token, openid, templateId, dataNode, page);
        if (resp == null) {
            tokenProvider.invalidate(patientAppId);
            token = tokenProvider.getAccessToken(patientAppId, patientSecret);
            resp = post(token, openid, templateId, dataNode, page);
            if (resp == null) {
                return new SendResult(false, "微信接口凭证异常");
            }
        }
        if (!resp.hasNonNull("errcode") || resp.get("errcode").asInt() == 0) {
            return new SendResult(true, null);
        }
        int errcode = resp.get("errcode").asInt();
        if (errcode == ERR_NO_SUBSCRIPTION) {
            return new SendResult(false, "用户未订阅或已拒绝订阅");
        }
        String msg = resp.hasNonNull("errmsg") ? resp.get("errmsg").asText() : "未知错误";
        return new SendResult(false, "微信推送失败：" + msg);
    }

    /** @return 微信响应节点；access_token 类错误返回 null；其余错误返回带 errcode 的节点由调用方解读 */
    private JsonNode post(String token, String openid, String templateId, JsonNode dataNode, String page) {
        String url = jobProperties.getSubscribeMessageUrl() + "?access_token=" + token;
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("touser", openid);
        payload.put("template_id", templateId);
        payload.put("page", page == null ? "" : page);
        if (dataNode != null) {
            payload.put("data", dataNode);
        }
        payload.put("miniprogram_state", jobProperties.getMiniprogramState());
        String bodyStr;
        try {
            bodyStr = objectMapper.writeValueAsString(payload);
        } catch (Exception e) {
            return null;
        }
        String body;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(bodyStr))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            body = response.body();
        } catch (Exception e) {
            return null;
        }
        JsonNode node;
        try {
            node = objectMapper.readTree(body);
        } catch (Exception e) {
            return null;
        }
        if (node.hasNonNull("errcode") && node.get("errcode").asInt() != 0) {
            int errcode = node.get("errcode").asInt();
            if (errcode == ERR_INVALID_CREDENTIAL || errcode == ERR_TOKEN_EXPIRED || errcode == ERR_TOKEN_CHECK_FAIL) {
                return null;
            }
        }
        return node;
    }
}
