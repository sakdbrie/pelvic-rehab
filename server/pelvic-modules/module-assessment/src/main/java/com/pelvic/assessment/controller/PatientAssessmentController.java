package com.pelvic.assessment.controller;

import com.pelvic.assessment.dto.SaveSubmissionRequest;
import com.pelvic.assessment.dto.ScaleDetailResponse;
import com.pelvic.assessment.dto.ScaleSummaryRow;
import com.pelvic.assessment.dto.SubmissionDetailResponse;
import com.pelvic.assessment.dto.SubmissionIdResponse;
import com.pelvic.assessment.dto.SubmissionRow;
import com.pelvic.assessment.service.AssessmentService;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.web.audit.OperateLog;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 患者端量表接口（后端实现逻辑-小程序患者端.md 第 9~11 节；前缀 /api/patient/v1/assessment/**） */
@RestController
@RequestMapping("/patient/v1/assessment")
@OperateLog(module = "量表", resourceType = "量表填写记录", action = "VIEW")
public class PatientAssessmentController {

    @Autowired
    private AssessmentService assessmentService;

    /** 已发布量表清单（含最近填写时间） */
    @GetMapping("/scales")
    public Result<List<ScaleSummaryRow>> scales() {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(assessmentService.listScales(patientId));
    }

    /** 量表题目与选项 */
    @GetMapping("/scales/{scaleId}")
    public Result<ScaleDetailResponse> scaleDetail(@PathVariable Long scaleId) {
        return Result.ok(assessmentService.scaleDetail(scaleId));
    }

    /** 我的填写记录（status=未完成|已提交；scaleId 可选） */
    @GetMapping("/submissions")
    public Result<List<SubmissionRow>> submissions(@RequestParam(required = false) String status,
                                                   @RequestParam(required = false) Long scaleId) {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(assessmentService.listSubmissions(patientId, status, scaleId));
    }

    /** 填写记录详情（量表查看） */
    @GetMapping("/submissions/{submissionId}")
    public Result<SubmissionDetailResponse> submissionDetail(@PathVariable Long submissionId) {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(assessmentService.submissionDetail(patientId, submissionId));
    }

    /** 保存草稿（状态=未完成；已有草稿则覆盖答案） */
    @OperateLog(module = "量表", resourceType = "量表填写记录", action = "CREATE")
    @PostMapping("/submissions")
    public Result<SubmissionIdResponse> save(@Valid @RequestBody SaveSubmissionRequest request) {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(new SubmissionIdResponse(assessmentService.save(patientId, request)));
    }

    /** 提交（校验必答→计算总分→置已提交） */
    @OperateLog(module = "量表", resourceType = "量表填写记录", action = "UPDATE")
    @PutMapping("/submissions/{submissionId}/submit")
    public Result<Void> submit(@PathVariable Long submissionId, @Valid @RequestBody SaveSubmissionRequest request) {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        assessmentService.submit(patientId, submissionId, request);
        return Result.ok();
    }

    /** 删除填写记录 */
    @OperateLog(module = "量表", resourceType = "量表填写记录", action = "DELETE")
    @DeleteMapping("/submissions/{submissionId}")
    public Result<Void> delete(@PathVariable Long submissionId) {
        Long patientId = assessmentService.requirePatientId(AuthContext.require().getAccountId());
        assessmentService.delete(patientId, submissionId);
        return Result.ok();
    }
}
