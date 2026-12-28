package com.pelvic.common.web;

import com.pelvic.common.security.AuthInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;
import java.util.concurrent.TimeUnit;

/** Web MVC 配置：注册鉴权拦截器（/api/**）、开发跨域、本地静态文件映射 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Autowired
    private AuthInterceptor authInterceptor;

    /** 本地上传文件根目录（训练视频等） */
    @Value("${pelvic.upload.dir:./uploads}")
    private String uploadDir;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // context-path=/api，拦截器匹配的是应用内路径；
        // 覆盖网页后台 + 患者端小程序 + 医生端小程序（开发方案 3.6 接口规范）
        registry.addInterceptor(authInterceptor)
                .addPathPatterns("/admin/v1/**", "/patient/v1/**", "/doctor/v1/**");
    }

    /**
     * 本地上传文件访问：/api/files/** → ${pelvic.upload.dir}/（训练视频等）。
     * 不在鉴权拦截范围（/<video> 组件无法携带 Authorization 头，患者端播放需要直接访问）；
     * 文件名为上传时服务端生成的随机 UUID，不可枚举，后续接入 COS 后可改为签名 URL。
     */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Paths.get(uploadDir).toAbsolutePath().normalize().toUri().toString();
        if (!location.endsWith("/")) {
            location += "/";
        }
        registry.addResourceHandler("/files/**")
                .addResourceLocations(location)
                .setCacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic());
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }
}
