package com.pelvic.auth.dto;

import lombok.Data;

import java.util.List;

/** 当前登录用户信息（GET /auth/me，后端实现逻辑.md 第 26 节） */
@Data
public class MeInfoResponse {

    private Long accountId;
    private String accountNo;
    private String nickname;
    /** 展示姓名（医生档案姓名，无档案时为昵称） */
    private String name;
    /** 业务身份编号：医生 D001 格式 / 患者编号 */
    private String userId;
    private String roleCode;
    private String roleName;
    /** 手机号（脱敏，默认展示） */
    private String phone;
    /** 手机号（完整，个人主页“展示手机号”开关用；解密失败为 null，前端隐藏开关） */
    private String phoneFull;
    private String deptName;
    private String title;
    private List<String> permissions;
}
