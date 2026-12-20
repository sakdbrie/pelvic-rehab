package com.pelvic.common.web.audit;

/**
 * 操作日志动态操作类型覆盖：同一接口按实际行为记录不同操作类型时
 * （如 POST /profile 新档案=CREATE、已建档=UPDATE），Controller 调用链内先
 * {@link #set(String)}，OperateLogAspect 写日志时优先取覆盖值（默认用注解值）。
 * 请求结束由 Aspect 清理；无注解方法也兜底清理，不泄漏 ThreadLocal。
 */
public final class OperateLogActionOverride {

    private static final ThreadLocal<String> HOLDER = new ThreadLocal<>();

    private OperateLogActionOverride() {
    }

    /** 设置本请求的操作类型覆盖值（仅影响当前线程当前请求，如 CREATE / UPDATE） */
    public static void set(String action) {
        HOLDER.set(action);
    }

    /** 取覆盖值并清理（OperateLogAspect 调用） */
    public static String getAndClear() {
        String value = HOLDER.get();
        HOLDER.remove();
        return value;
    }

    /** 清理（无注解方法兜底，防 ThreadLocal 泄漏） */
    public static void clear() {
        HOLDER.remove();
    }
}
