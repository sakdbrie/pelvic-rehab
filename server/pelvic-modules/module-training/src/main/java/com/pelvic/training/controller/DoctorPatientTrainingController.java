package com.pelvic.training.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.RequireRole;
import com.pelvic.training.dto.DayCheckinRow;
import com.pelvic.training.dto.TrainingStatsResponse;
import com.pelvic.training.service.TrainingService;
import com.pelvic.common.web.audit.OperateLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端患者打卡（后端实现逻辑-小程序医生端.md 第 8 节"打卡记录"；前缀 /api/doctor/v1/**） */
@RestController
@RequestMapping("/doctor/v1/patients/{patientId}")
@OperateLog(module = "患者打卡", resourceType = "打卡记录", action = "VIEW", patientParam = "patientId")
@RequireRole("DOCTOR")
public class DoctorPatientTrainingController {

    @Autowired
    private TrainingService trainingService;

    /** 患者某日打卡记录（date=YYYY-MM-DD） */
    @GetMapping("/checkins")
    public Result<List<DayCheckinRow>> checkins(@PathVariable Long patientId, @RequestParam String date) {
        return Result.ok(trainingService.dayCheckins(patientId, date));
    }

    /** 患者某月有打卡的日期（日历标记点） */
    @GetMapping("/checkin-dates")
    public Result<List<String>> checkinDates(@PathVariable Long patientId,
                                             @RequestParam int year, @RequestParam int month) {
        return Result.ok(trainingService.checkinDates(patientId, year, month));
    }

    /** 患者打卡统计（本月打卡天数/训练次数/连续打卡天数） */
    @GetMapping("/stats")
    public Result<TrainingStatsResponse> stats(@PathVariable Long patientId) {
        return Result.ok(trainingService.stats(patientId));
    }
}
