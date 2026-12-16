package com.pelvic.assessment.controller;

import com.pelvic.assessment.dto.DoctorScaleDetailResponse;
import com.pelvic.assessment.dto.DoctorScaleRow;
import com.pelvic.assessment.dto.ScaleSaveRequest;
import com.pelvic.assessment.dto.SubmissionIdResponse;
import com.pelvic.assessment.service.AssessmentService;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.security.RequireRole;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端量表管理接口（后端实现逻辑-小程序医生端.md 第 5~6 节；前缀 /api/doctor/v1/assessment/**） */
@RestController
@RequestMapping("/doctor/v1/assessment")
@OperateLog(module = "量表管理", resourceType = "量表", action = "VIEW")
@RequireRole("DOCTOR")
public class DoctorAssessmentController {

    @Autowired
    private AssessmentService assessmentService;

    /** 全部量表 */
    @GetMapping("/scales")
    public Result<List<DoctorScaleRow>> scales() {
        return Result.ok(assessmentService.manageList());
    }

    /** 量表编辑回显（题目+选项） */
    @GetMapping("/scales/{scaleId}")
    public Result<DoctorScaleDetailResponse> scaleDetail(@PathVariable Long scaleId) {
        return Result.ok(assessmentService.manageDetail(scaleId));
    }

    /** 新建量表 */
    @OperateLog(module = "量表管理", resourceType = "量表", action = "CREATE")
    @PostMapping("/scales")
    public Result<SubmissionIdResponse> create(@Valid @RequestBody ScaleSaveRequest request) {
        return Result.ok(new SubmissionIdResponse(
                assessmentService.createScale(AuthContext.require().getAccountId(), request)));
    }

    /** 修改量表（题目选项全量替换） */
    @OperateLog(module = "量表管理", resourceType = "量表", action = "UPDATE")
    @PutMapping("/scales/{scaleId}")
    public Result<Void> update(@PathVariable Long scaleId, @Valid @RequestBody ScaleSaveRequest request) {
        assessmentService.updateScale(scaleId, request);
        return Result.ok();
    }

    /** 删除量表（逻辑删除） */
    @OperateLog(module = "量表管理", resourceType = "量表", action = "DELETE")
    @DeleteMapping("/scales/{scaleId}")
    public Result<Void> delete(@PathVariable Long scaleId) {
        assessmentService.deleteScale(scaleId);
        return Result.ok();
    }
}
