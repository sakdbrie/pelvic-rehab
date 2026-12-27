package com.pelvic.training.controller;

import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.security.RequireRole;
import com.pelvic.training.dto.CategoryCreateRequest;
import com.pelvic.training.dto.ContentDetailResponse;
import com.pelvic.training.dto.ContentSaveRequest;
import com.pelvic.training.dto.DoctorCategoryListResponse;
import com.pelvic.training.dto.VideoUploadResponse;
import com.pelvic.training.service.TrainingService;
import com.pelvic.common.web.audit.OperateLog;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 医生端训练内容管理（后端实现逻辑-小程序医生端.md 第 3/4 节；前缀 /api/doctor/v1/training/**） */
@RestController
@RequestMapping("/doctor/v1/training")
@OperateLog(module = "训练管理", resourceType = "训练内容", action = "VIEW")
public class DoctorTrainingController {

    @Autowired
    private TrainingService trainingService;

    /** 分类与内容列表（含未发布） */
    @GetMapping("/categories")
    @RequireRole("DOCTOR")
    public Result<DoctorCategoryListResponse> categories() {
        return Result.ok(trainingService.doctorCategories());
    }

    /** 新增分类 */
    @PostMapping("/categories")
    @OperateLog(module = "训练管理", resourceType = "训练分类", action = "CREATE")
    @RequireRole("DOCTOR")
    public Result<Long> createCategory(@Valid @RequestBody CategoryCreateRequest request) {
        return Result.ok(trainingService.createCategory(request));
    }

    /** 删除分类（含分类下内容；有打卡记录则拒绝） */
    @DeleteMapping("/categories/{categoryId}")
    @OperateLog(module = "训练管理", resourceType = "训练分类", action = "DELETE")
    @RequireRole("DOCTOR")
    public Result<Void> deleteCategory(@PathVariable Long categoryId) {
        trainingService.deleteCategory(categoryId);
        return Result.ok();
    }

    /** 内容详情（编辑回显） */
    @GetMapping("/contents/{contentId}")
    @RequireRole("DOCTOR")
    public Result<ContentDetailResponse> contentDetail(@PathVariable Long contentId) {
        return Result.ok(trainingService.contentDetail(contentId));
    }

    /** 新增内容 */
    @PostMapping("/contents")
    @OperateLog(module = "训练管理", resourceType = "训练内容", action = "CREATE")
    @RequireRole("DOCTOR")
    public Result<Long> createContent(@Valid @RequestBody ContentSaveRequest request) {
        Long doctorId = trainingService.requireDoctorId(AuthContext.require().getAccountId());
        return Result.ok(trainingService.createContent(doctorId, request));
    }

    /** 修改内容 */
    @PutMapping("/contents/{contentId}")
    @OperateLog(module = "训练管理", resourceType = "训练内容", action = "UPDATE")
    @RequireRole("DOCTOR")
    public Result<Void> updateContent(@PathVariable Long contentId, @Valid @RequestBody ContentSaveRequest request) {
        trainingService.updateContent(contentId, request);
        return Result.ok();
    }

    /** 删除内容（有打卡记录则拒绝） */
    @DeleteMapping("/contents/{contentId}")
    @OperateLog(module = "训练管理", resourceType = "训练内容", action = "DELETE")
    @RequireRole("DOCTOR")
    public Result<Void> deleteContent(@PathVariable Long contentId) {
        trainingService.deleteContent(contentId);
        return Result.ok();
    }

    /**
     * 上传训练视频（multipart/form-data，文件字段名 file，单个不超过 200MB）。
     * 返回站内相对地址 /files/training/videos/yyyyMM/uuid.ext，新建/修改内容时作为 url 提交。
     */
    @PostMapping(value = "/upload/video", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @OperateLog(module = "训练管理", resourceType = "训练内容", action = "CREATE")
    @RequireRole("DOCTOR")
    public Result<VideoUploadResponse> uploadVideo(@RequestParam(value = "file", required = false) MultipartFile file) {
        return Result.ok(trainingService.uploadVideo(file));
    }

    /** 丢弃尚未保存的上传视频（编辑时取消/替换上传由前端清理；幂等，仅删本地上传目录内文件） */
    @DeleteMapping("/upload/video")
    @OperateLog(module = "训练管理", resourceType = "训练内容", action = "DELETE")
    @RequireRole("DOCTOR")
    public Result<Void> deleteUploadedVideo(@RequestParam(value = "url", required = false) String url) {
        trainingService.deleteUploadedVideo(url);
        return Result.ok();
    }
}
