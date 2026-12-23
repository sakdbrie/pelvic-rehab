package com.pelvic.diary.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.RequireRole;
import com.pelvic.diary.dto.DiaryRecordRow;
import com.pelvic.diary.service.DiaryService;
import com.pelvic.common.web.audit.OperateLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端膀胱监测（后端实现逻辑-小程序医生端.md 第 8 节；前缀 /api/doctor/v1/**） */
@RestController
@RequestMapping("/doctor/v1/patients/{patientId}/bladder-records")
@OperateLog(module = "膀胱监测", resourceType = "排尿/排便记录", action = "VIEW", patientParam = "patientId")
public class DoctorDiaryController {

    @Autowired
    private DiaryService diaryService;

    /** 患者排尿/排便记录（date=YYYY-MM-DD；type=urine/stool；status=正常/异常） */
    @GetMapping
    @RequireRole("DOCTOR")
    public Result<List<DiaryRecordRow>> list(@PathVariable Long patientId,
                                             @RequestParam(required = false) String date,
                                             @RequestParam(required = false) String type,
                                             @RequestParam(required = false) String status) {
        return Result.ok(diaryService.listForDoctor(patientId, date, type, status));
    }
}
