package com.pelvic.training.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.training.dto.ContentDetailResponse;
import com.pelvic.training.dto.DayCheckinRow;
import com.pelvic.training.dto.TrainingPlanResponse;
import com.pelvic.training.dto.TrainingStatsResponse;
import com.pelvic.training.service.TrainingService;
import com.pelvic.common.web.audit.OperateLog;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 患者端训练打卡（后端实现逻辑-小程序患者端.md 第 12/13 节；前缀 /api/patient/v1/training/**） */
@RestController
@RequestMapping("/patient/v1/training")
@OperateLog(module = "训练", resourceType = "训练打卡", action = "VIEW")
public class PatientTrainingController {

    @Autowired
    private TrainingService trainingService;

    /** 训练计划（已发布内容，按模块/分类分组） */
    @GetMapping("/plan")
    public Result<TrainingPlanResponse> plan() {
        return Result.ok(trainingService.plan());
    }

    /** 打卡统计：本月打卡天数 / 本月训练次数 / 连续打卡天数 */
    @GetMapping("/stats")
    public Result<TrainingStatsResponse> stats() {
        Long patientId = trainingService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(trainingService.stats(patientId));
    }

    /** 当月有打卡的日期列表 */
    @GetMapping("/checkin-dates")
    public Result<List<String>> checkinDates(@RequestParam int year, @RequestParam int month) {
        Long patientId = trainingService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(trainingService.checkinDates(patientId, year, month));
    }

    /** 当日打卡记录 */
    @GetMapping("/checkins")
    public Result<List<DayCheckinRow>> checkins(@RequestParam String date) {
        Long patientId = trainingService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(trainingService.dayCheckins(patientId, date));
    }

    /** 训练内容详情（播放页：含媒体地址、今日是否已打卡） */
    @GetMapping("/contents/{contentId}")
    public Result<ContentDetailResponse> contentDetail(@PathVariable Long contentId) {
        Long patientId = trainingService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(trainingService.patientContentDetail(contentId, patientId));
    }

    /** 打卡（看完视频后点击【打卡】按钮） */
    @OperateLog(module = "训练", resourceType = "训练打卡", action = "CREATE")
    @PostMapping("/contents/{contentId}/watched")
    public Result<Void> watched(@PathVariable Long contentId) {
        Long patientId = trainingService.requirePatientId(AuthContext.require().getAccountId());
        trainingService.reportWatched(patientId, contentId);
        return Result.ok();
    }
}
