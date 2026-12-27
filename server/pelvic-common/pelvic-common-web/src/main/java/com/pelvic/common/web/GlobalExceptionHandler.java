package com.pelvic.common.web;

import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.web.audit.ErrorLogRecord;
import com.pelvic.common.web.audit.ErrorLogWriter;
import com.pelvic.common.web.audit.OperateLogBodyFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.io.PrintWriter;
import java.io.StringWriter;

/** 全局异常处理：业务异常 → 400 + 用户友好提示；校验异常 → 400；其余 → 500（自动写 sys_error_log 并返回错误编号） */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @Autowired
    private ErrorLogWriter errorLogWriter;

    /** 上传文件大小上限（MB），用于超限提示文案（与 pelvic.upload.video-max-mb 一致） */
    @Value("${pelvic.upload.video-max-mb:200}")
    private long uploadMaxMb;

    @ExceptionHandler(BizException.class)
    public Result<Void> handleBiz(BizException e, HttpServletResponse response) {
        if (e.getCode() == 401) {
            // 与鉴权拦截器 401 口径一致：HTTP 401 + body code=401（前端 request 层据此清 token 回登录页）
            response.setStatus(401);
        }
        return Result.error(e.getCode(), e.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public Result<Void> handleValid(MethodArgumentNotValidException e) {
        FieldError fe = e.getBindingResult().getFieldError();
        String message = fe != null ? fe.getDefaultMessage() : "参数校验失败";
        return Result.error(400, message);
    }

    /** 请求参数缺失（如 @RequestParam 未传）→ 400 而非兜底 500 */
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public Result<Void> handleMissingParam(MissingServletRequestParameterException e) {
        return Result.error(400, "缺少请求参数：" + e.getParameterName());
    }

    /** 请求体不可读（JSON 解析失败/空 body）→ 400 而非兜底 500 */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public Result<Void> handleUnreadable(HttpMessageNotReadableException e) {
        return Result.error(400, "请求体格式不正确");
    }

    /** 参数类型不匹配（如 ID 应为数字）→ 400 而非兜底 500 */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public Result<Void> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        return Result.error(400, "请求参数格式不正确：" + e.getName());
    }

    /** 请求方法不支持（如 GET 调了 POST 接口）→ 400 而非兜底 500 */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public Result<Void> handleMethodNotSupported(HttpRequestMethodNotSupportedException e) {
        return Result.error(400, "请求方式不支持");
    }

    /** 路径不存在（如已下线接口）→ HTTP 404 + code=404，不落 sys_error_log（避免兜底 500 污染错误日志） */
    @ExceptionHandler(NoResourceFoundException.class)
    public Result<Void> handleNotFound(NoResourceFoundException e, HttpServletResponse response) {
        response.setStatus(404);
        return Result.error(404, "接口不存在");
    }

    /** 上传文件超过容器限制（spring.servlet.multipart.max-file-size 等）→ 友好提示而非兜底 500 */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public Result<Void> handleUploadTooLarge(MaxUploadSizeExceededException e) {
        return Result.error(400, "上传文件过大，请压缩后重试（单个视频不能超过 " + uploadMaxMb + "MB）");
    }

    /** 请求 Content-Type 不支持（如上传接口未用 multipart/form-data）→ 400 */
    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public Result<Void> handleMediaTypeNotSupported(HttpMediaTypeNotSupportedException e) {
        return Result.error(400, "请求格式不支持（Content-Type 不正确）");
    }

    @ExceptionHandler(Exception.class)
    public Result<Void> handleOther(Exception e) {
        log.error("服务器内部错误", e);
        // 错误日志落库：请求上下文 + 异常信息 + 堆栈摘要，返回错误编号供用户报障
        Long errorId = writeErrorLog(e);
        if (errorId != null) {
            return Result.error(500, "服务器内部错误，请稍后重试（错误编号：" + errorId + "）");
        }
        return Result.error(500, "服务器内部错误，请稍后重试");
    }

    private Long writeErrorLog(Exception e) {
        try {
            ErrorLogRecord record = new ErrorLogRecord();
            ServletRequestAttributes attrs =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            HttpServletRequest request = attrs != null ? attrs.getRequest() : null;
            AuthContext ctx = AuthContext.get();
            if (ctx != null) {
                record.setAccountId(ctx.getAccountId());
                record.setClientType(ctx.getClientType());
            }
            if (request != null) {
                record.setMethod(request.getMethod());
                record.setUri(request.getRequestURI());
                record.setParams(buildParams(request));
                record.setIp(clientIp(request));
            }
            record.setExceptionType(e.getClass().getName());
            record.setMessage(e.getMessage());
            record.setStackSummary(stackSummary(e, 2000));
            return errorLogWriter.write(record);
        } catch (Exception ex) {
            log.warn("写入错误日志失败", ex);
            return null;
        }
    }

    private String buildParams(HttpServletRequest request) {
        StringBuilder sb = new StringBuilder();
        if (request.getQueryString() != null) {
            sb.append(request.getQueryString());
        }
        Object body = request.getAttribute(OperateLogBodyFilter.BODY_ATTR);
        if (body != null) {
            if (sb.length() > 0) {
                sb.append(' ');
            }
            sb.append("body=").append(trim(String.valueOf(body), 1500));
        }
        return trim(sb.toString(), 2000);
    }

    private String stackSummary(Throwable e, int max) {
        StringWriter sw = new StringWriter();
        e.printStackTrace(new PrintWriter(sw));
        return trim(sw.toString(), max);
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
