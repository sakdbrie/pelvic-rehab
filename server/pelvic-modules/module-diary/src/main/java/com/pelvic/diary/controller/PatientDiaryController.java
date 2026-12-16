package com.pelvic.diary.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.web.audit.OperateLog;
import com.pelvic.common.security.AuthContext;
import com.pelvic.diary.dto.DefecationSubmitRequest;
import com.pelvic.diary.dto.DiaryRecordDetailResponse;
import com.pelvic.diary.dto.DiaryRecordRow;
import com.pelvic.diary.dto.UrinationSubmitRequest;
import com.pelvic.diary.service.DiaryService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 患者端日记接口（后端实现逻辑-小程序患者端.md 第 5~8 节；前缀 /api/patient/v1/diary/**） */
@RestController
@RequestMapping("/patient/v1/diary")
@OperateLog(module = "日记", resourceType = "日记记录", action = "VIEW")
public class PatientDiaryController {

    @Autowired
    private DiaryService diaryService;

    /** 提交排尿记录（返回记录ID，供跳转详情页） */
    @OperateLog(module = "日记", resourceType = "排尿记录", action = "CREATE")
    @PostMapping("/urination-records")
    public Result<Long> submitUrination(@Valid @RequestBody UrinationSubmitRequest request) {
        Long patientId = diaryService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(diaryService.submitUrination(patientId, request));
    }

    /** 提交排便记录 */
    @OperateLog(module = "日记", resourceType = "排便记录", action = "CREATE")
    @PostMapping("/defecation-records")
    public Result<Long> submitDefecation(@Valid @RequestBody DefecationSubmitRequest request) {
        Long patientId = diaryService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(diaryService.submitDefecation(patientId, request));
    }

    /** 历史记录列表（date=YYYY-MM-DD 可选；type=urine/stool 可选） */
    @GetMapping("/records")
    public Result<List<DiaryRecordRow>> list(@RequestParam(required = false) String date,
                                             @RequestParam(required = false) String type) {
        Long patientId = diaryService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(diaryService.list(patientId, date, type));
    }

    /** 历史记录详情（type=urine/stool） */
    @GetMapping("/records/{recordId}")
    public Result<DiaryRecordDetailResponse> detail(@PathVariable Long recordId,
                                                    @RequestParam String type) {
        Long patientId = diaryService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(diaryService.detail(patientId, type, recordId));
    }

    /** 删除记录（逻辑删除） */
    @OperateLog(module = "日记", resourceType = "日记记录", action = "DELETE")
    @DeleteMapping("/records/{recordId}")
    public Result<Void> delete(@PathVariable Long recordId, @RequestParam String type) {
        Long patientId = diaryService.requirePatientId(AuthContext.require().getAccountId());
        diaryService.delete(patientId, type, recordId);
        return Result.ok();
    }
}
