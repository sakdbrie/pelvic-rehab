package com.pelvic.common.web.audit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingRequestWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * 请求体暂存过滤器：@RequestBody 的 JSON 内容读取后缓存到请求属性，
 * 供 OperateLogAspect 记录请求参数与提取关联患者ID（参数记录上限 2000 字符）。
 */
@Component
public class OperateLogBodyFilter extends OncePerRequestFilter {

    public static final String BODY_ATTR = "__operateLogBody__";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (request instanceof ContentCachingRequestWrapper) {
            chain.doFilter(request, response);
            return;
        }
        // 文件上传（multipart/form-data）不缓存请求体：视频文件可达数百 MB，缓存会占满内存且无审计价值
        String contentType = request.getContentType();
        if (contentType != null && contentType.toLowerCase(java.util.Locale.ROOT).startsWith("multipart/")) {
            chain.doFilter(request, response);
            return;
        }
        ContentCachingRequestWrapper wrapped = new ContentCachingRequestWrapper(request);
        chain.doFilter(wrapped, response);
        byte[] body = wrapped.getContentAsByteArray();
        if (body.length > 0) {
            request.setAttribute(BODY_ATTR, new String(body, StandardCharsets.UTF_8));
        }
    }
}
