package com.pelvic.auth.dto;

import lombok.Data;

/** getPhoneNumber 换号响应（契约 #A）：完整手机号 + 是否已被其他账号占用（供选号确认弹窗） */
@Data
public class PhoneExchangeResponse {

    /** 微信返回的完整手机号（purePhoneNumber） */
    private String phone;

    /** 该手机号是否已被「其他」账号占用（本人账号不计） */
    private Boolean phoneTaken;
}
