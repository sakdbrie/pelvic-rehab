package com.pelvic.system.dto;

import lombok.Data;

import java.util.List;

/**
 * 管理员批量重置密码请求（后端实现逻辑.md 第 8 节）：
 * userIds 为用户编号列表（患者编号 或 D001 格式医生编号，与列表页行 id 一致）。
 */
@Data
public class ResetPasswordRequest {

    /** 选中的用户编号（单选/多选/全选） */
    private List<String> userIds;
}
