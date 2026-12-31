package com.pelvic.common.web.audit;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.servlet.HandlerMapping;

import java.util.Map;

/**
 * 操作审计切面：拦截标注 @OperateLog 的控制器方法，每次请求写一条 sys_operate_log。
 * - 方法级注解优先于类级注解；
 * - 未登录请求（AuthContext 为空）不记录（登录由 sys_login_log 覆盖）；
 * - 操作结果：返回 Result.code=0 → SUCCESS；异常 → FAILED（含原因）；
 * - 关联患者ID：优先从路径变量/查询参数/JSON 请求体中按 patientParam 提取；
 * - VIEW 降噪（2026-12-30）：仅记录可定位到具体患者（patientId 非空）的查看；
 *   患者端（PATIENT 角色 / /patient/ 路径）患者查看自己的资料不记录；写操作始终记录。
 */
@Aspect
@Component
public class OperateLogAspect {

    @Autowired
    private AuditLogWriter auditLogWriter;
    @Autowired
    private ObjectMapper objectMapper;

    private static final int MAX_PARAM_LENGTH = 2000;

    @Around("@annotation(com.pelvic.common.web.audit.OperateLog) "
            + "|| @within(com.pelvic.common.web.audit.OperateLog)")
    public Object around(ProceedingJoinPoint joinPoint) throws Throwable {
        OperateLog annotation = resolveAnnotation(joinPoint);
        AuthContext ctx = AuthContext.get();
        long start = System.currentTimeMillis();
        OperateLogRecord record = new OperateLogRecord();
        boolean shouldLog = ctx != null && annotation != null;
        try {
            Object result = joinPoint.proceed();
            if (shouldLog) {
                record.setResult(isSuccess(result) ? "SUCCESS" : "FAILED");
                record.setCostMs((int) (System.currentTimeMillis() - start));
            }
            return result;
        } catch (Throwable e) {
            if (shouldLog) {
                record.setResult("FAILED");
                record.setReason(trim(e.getMessage(), 250));
                record.setCostMs((int) (System.currentTimeMillis() - start));
            }
            throw e;
        } finally {
            if (shouldLog) {
                fillRecord(record, annotation, ctx);
                if (shouldAudit(record, ctx)) {
                    auditLogWriter.write(record);
                }
            } else {
                OperateLogActionOverride.clear();
            }
        }
    }

    private OperateLog resolveAnnotation(ProceedingJoinPoint joinPoint) {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        OperateLog methodAnn = signature.getMethod().getAnnotation(OperateLog.class);
        if (methodAnn != null) {
            return methodAnn;
        }
        return joinPoint.getTarget().getClass().getAnnotation(OperateLog.class);
    }

    private void fillRecord(OperateLogRecord record, OperateLog annotation, AuthContext ctx) {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        HttpServletRequest request = attrs != null ? attrs.getRequest() : null;
        record.setAccountId(ctx.getAccountId());
        record.setModule(annotation.module());
        record.setResourceType(annotation.resourceType());
        // 动态覆盖优先（同一接口按实际行为记录 CREATE/UPDATE），默认用注解值
        String actionOverride = OperateLogActionOverride.getAndClear();
        record.setAction(actionOverride != null ? actionOverride : annotation.action());
        if (request != null) {
            record.setMethod(request.getMethod());
            record.setPath(request.getRequestURI());
            record.setParams(collectParams(request));
            record.setIp(clientIp(request));
            if (!annotation.patientParam().isBlank()) {
                record.setPatientId(resolvePatientId(request, annotation.patientParam()));
            }
        }
    }

    private String collectParams(HttpServletRequest request) {
        StringBuilder sb = new StringBuilder();
        Map<String, String[]> query = request.getParameterMap();
        if (query != null && !query.isEmpty()) {
            for (Map.Entry<String, String[]> e : query.entrySet()) {
                sb.append(e.getKey()).append('=').append(String.join(",", e.getValue())).append(';');
            }
        }
        Object body = request.getAttribute("__operateLogBody__");
        if (body != null) {
            sb.append("body=").append(trim(String.valueOf(body), MAX_PARAM_LENGTH - sb.length()));
        }
        return trim(sb.toString(), MAX_PARAM_LENGTH);
    }

    private Long resolvePatientId(HttpServletRequest request, String paramName) {
        Object pathVars = request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        if (pathVars instanceof Map<?, ?> vars) {
            Object value = vars.get(paramName);
            if (value != null) {
                return parseLong(String.valueOf(value));
            }
        }
        String query = request.getParameter(paramName);
        if (query != null) {
            return parseLong(query);
        }
        // JSON 请求体字段（@RequestBody 场景；body 由 BodyCaptureFilter 暂存）
        Object body = request.getAttribute("__operateLogBody__");
        if (body != null) {
            try {
                JsonNode node = objectMapper.readTree(String.valueOf(body));
                JsonNode field = node.get(paramName);
                if (field != null && field.isNumber()) {
                    return field.asLong();
                }
            } catch (Exception ignored) {
                // 非 JSON 请求体，忽略
            }
        }
        return null;
    }

    /**
     * 是否落库：VIEW 仅保留「非患者端 + 能定位到具体患者」的查看记录；
     * CREATE/UPDATE/DELETE/EXPORT 等其他操作始终记录。
     */
    private boolean shouldAudit(OperateLogRecord record, AuthContext ctx) {
        if (!"VIEW".equals(record.getAction())) {
            return true;
        }
        if (record.getPatientId() == null) {
            return false;
        }
        if (ctx.getRoleCodes() != null && ctx.getRoleCodes().contains("PATIENT")) {
            return false;
        }
        String path = record.getPath();
        return path == null || !(path.startsWith("/api/patient/") || path.startsWith("/patient/"));
    }

    private boolean isSuccess(Object result) {
        if (result instanceof Result<?> r) {
            return r.getCode() == 0;
        }
        return true;
    }

    private Long parseLong(String value) {
        try {
            return Long.parseLong(value.trim());
        } catch (Exception e) {
            return null;
        }
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private String trim(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
