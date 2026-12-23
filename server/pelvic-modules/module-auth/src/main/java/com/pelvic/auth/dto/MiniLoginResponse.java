package com.pelvic.auth.dto;

import lombok.Data;
import lombok.EqualsAndHashCode;

/** 小程序登录响应：在通用 LoginResponse 上增加微信绑定引导字段 */
@Data
@EqualsAndHashCode(callSuper = true)
public class MiniLoginResponse extends LoginResponse {

    /** 微信身份未绑定任何账号：true 时无 token，需走绑定流程（患者端 bind-phone / 医生端 login） */
    private boolean needBind;

    /** 绑定令牌：needBind=true 时携带，10 分钟有效，用于绑定手机号时回传 */
    private String bindToken;

    /** 当前账号是否已有患者档案（患者端据此决定进首页还是 02 个人信息页） */
    private Boolean hasPatientProfile;

    /** 绑定/换绑结果（契约 #B）：true=已并入已有账号，前端提示「已绑定到已有账号」 */
    private Boolean merged;

    /** 账号是否有手机号（账号 手机号HMAC 非空；2026-12-20 #26 新增，直登/needBind 均返回，needBind 恒 false） */
    private Boolean hasPhone;

    public static MiniLoginResponse needBind(String bindToken) {
        MiniLoginResponse response = new MiniLoginResponse();
        response.setNeedBind(true);
        response.setBindToken(bindToken);
        response.setHasPhone(false);
        return response;
    }
}
