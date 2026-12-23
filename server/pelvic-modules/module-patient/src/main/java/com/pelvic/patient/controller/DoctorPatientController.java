package com.pelvic.patient.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.RequireRole;
import com.pelvic.patient.dto.DoctorPatientDetailResponse;
import com.pelvic.patient.dto.DoctorPatientRow;
import com.pelvic.patient.service.DoctorPatientService;
import com.pelvic.common.web.audit.OperateLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端患者管理接口（后端实现逻辑-小程序医生端.md 第 7~8 节；前缀 /api/doctor/v1/patients/**） */
@RestController
@RequestMapping("/doctor/v1/patients")
@OperateLog(module = "患者管理", resourceType = "患者", action = "VIEW", patientParam = "patientId")
@RequireRole("DOCTOR")
public class DoctorPatientController {

    @Autowired
    private DoctorPatientService doctorPatientService;

    /** 患者列表（name 可选，姓名模糊查询） */
    @GetMapping
    public Result<List<DoctorPatientRow>> list(@RequestParam(required = false) String name) {
        return Result.ok(doctorPatientService.list(name));
    }

    /** 患者详情（基本信息/病史/孕产情况三组字段） */
    @GetMapping("/{patientId}")
    public Result<DoctorPatientDetailResponse> detail(@PathVariable Long patientId) {
        return Result.ok(doctorPatientService.detail(patientId));
    }
}
