package com.pelvic.patient.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.patient.dto.BasicInfoRequest;
import com.pelvic.patient.dto.MedicalHistoryRequest;
import com.pelvic.patient.dto.PersonalInfoRequest;
import com.pelvic.patient.dto.PregnancyRequest;
import com.pelvic.patient.dto.ProfileResponse;
import com.pelvic.patient.service.ProfileService;
import com.pelvic.common.web.audit.OperateLog;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 患者端档案接口（后端实现逻辑-小程序患者端.md 第 3、18~21 节；前缀 /api/patient/v1/profile/**） */
@RestController
@RequestMapping("/patient/v1/profile")
@OperateLog(module = "患者档案", resourceType = "患者档案", action = "VIEW")
public class PatientMiniController {

    @Autowired
    private ProfileService profileService;

    /** 患者档案（登录后判断是否已建档；个人中心/首页展示） */
    @GetMapping
    public Result<ProfileResponse> get() {
        return Result.ok(profileService.get(AuthContext.require().getAccountId()));
    }

    /** 02 个人信息页保存（02-03/02-04 转正 2026-12-20）：新档案=CREATE；已建档=更新不拒绝（操作日志按实际 CREATE/UPDATE） */
    @OperateLog(module = "患者档案", resourceType = "患者档案", action = "CREATE")
    @PostMapping
    public Result<Void> savePersonalInfo(@Valid @RequestBody PersonalInfoRequest request) {
        profileService.savePersonalInfo(AuthContext.require().getAccountId(), request);
        return Result.ok();
    }

    /** 17 基本信息保存 */
    @OperateLog(module = "患者档案", resourceType = "患者档案", action = "UPDATE")
    @PutMapping("/basic")
    public Result<Void> saveBasic(@RequestBody BasicInfoRequest request) {
        profileService.saveBasic(AuthContext.require().getAccountId(), request);
        return Result.ok();
    }

    /** 18 病史保存 */
    @OperateLog(module = "患者档案", resourceType = "病史", action = "UPDATE")
    @PutMapping("/medical-history")
    public Result<Void> saveMedicalHistory(@RequestBody MedicalHistoryRequest request) {
        profileService.saveMedicalHistory(AuthContext.require().getAccountId(), request);
        return Result.ok();
    }

    /** 19 孕产情况保存 */
    @OperateLog(module = "患者档案", resourceType = "孕产情况", action = "UPDATE")
    @PutMapping("/pregnancy")
    public Result<Void> savePregnancy(@RequestBody PregnancyRequest request) {
        profileService.savePregnancy(AuthContext.require().getAccountId(), request);
        return Result.ok();
    }
}
