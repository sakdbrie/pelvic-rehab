package com.pelvic.auth.dto;

/** 登录态校验响应（契约 #4：登录页启动自动分流，GET /patient/v1/auth/session） */
public record SessionInfoResponse(Long accountId, Boolean hasPatientProfile) {
}
