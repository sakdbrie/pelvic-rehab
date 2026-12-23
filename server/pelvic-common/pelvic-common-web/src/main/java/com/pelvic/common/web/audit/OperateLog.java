package com.pelvic.common.web.audit;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 操作审计日志注解：标注在 Controller 类或方法上，每次请求自动写 sys_operate_log
 * （验收标准"应查询哪个日志"列的数据来源）。
 * 未登录（AuthContext 为空）的请求不记录——登录本身由 sys_login_log 覆盖。
 */
@Documented
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface OperateLog {

    /** 业务模块（如 日记、量表、训练、预约、消息、患者档案） */
    String module() default "";

    /** 资源类型（如 排尿记录、量表填写记录、预约、训练内容） */
    String resourceType() default "";

    /** 操作类型：VIEW / CREATE / UPDATE / DELETE / OTHER */
    String action() default "VIEW";

    /** 请求参数/路径变量/JSON 字段中携带患者ID 的参数名（用于记录关联患者ID，无则留空） */
    String patientParam() default "";
}
