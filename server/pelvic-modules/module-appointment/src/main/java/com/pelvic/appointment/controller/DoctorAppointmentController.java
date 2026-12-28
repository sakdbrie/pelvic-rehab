package com.pelvic.appointment.controller;

import com.pelvic.appointment.dto.DoctorCategoryGroup;
import com.pelvic.appointment.dto.ItemCategoryCreateRequest;
import com.pelvic.appointment.dto.ItemDetailResponse;
import com.pelvic.appointment.dto.ItemSaveRequest;
import com.pelvic.appointment.dto.MyAppointmentRow;
import com.pelvic.appointment.dto.OpenDayRequest;
import com.pelvic.appointment.dto.ScheduleDayResponse;
import com.pelvic.appointment.dto.VerifyRequest;
import com.pelvic.appointment.service.AppointmentDoctorService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 医生端预约管理接口（后端实现逻辑-小程序医生端.md 第 9~11 节；前缀 /api/doctor/v1/**） */
@RestController
@RequestMapping("/doctor/v1")
@OperateLog(module = "预约管理", resourceType = "治疗项目", action = "VIEW")
@RequireRole("DOCTOR")
public class DoctorAppointmentController {

    @Autowired
    private AppointmentDoctorService appointmentService;

    // ---------- 30/31 页：分类与项目 ----------

    @GetMapping("/appointment/item-categories")
    public Result<List<DoctorCategoryGroup>> categories() {
        return Result.ok(appointmentService.categories());
    }

    @OperateLog(module = "预约管理", resourceType = "项目分类", action = "CREATE")
    @PostMapping("/appointment/item-categories")
    public Result<Long> createCategory(@Valid @RequestBody ItemCategoryCreateRequest request) {
        return Result.ok(appointmentService.createCategory(request.getName()));
    }

    @OperateLog(module = "预约管理", resourceType = "项目分类", action = "DELETE")
    @DeleteMapping("/appointment/item-categories/{categoryId}")
    public Result<Void> deleteCategory(@PathVariable Long categoryId) {
        appointmentService.deleteCategory(categoryId);
        return Result.ok();
    }

    @GetMapping("/appointment/items/{itemId}")
    public Result<ItemDetailResponse> itemDetail(@PathVariable Long itemId) {
        return Result.ok(appointmentService.itemDetail(itemId));
    }

    @OperateLog(module = "预约管理", resourceType = "治疗项目", action = "CREATE")
    @PostMapping("/appointment/items")
    public Result<Long> createItem(@Valid @RequestBody ItemSaveRequest request) {
        return Result.ok(appointmentService.createItem(request));
    }

    @OperateLog(module = "预约管理", resourceType = "治疗项目", action = "UPDATE")
    @PutMapping("/appointment/items/{itemId}")
    public Result<Void> updateItem(@PathVariable Long itemId, @Valid @RequestBody ItemSaveRequest request) {
        appointmentService.updateItem(itemId, request);
        return Result.ok();
    }

    @OperateLog(module = "预约管理", resourceType = "治疗项目", action = "DELETE")
    @DeleteMapping("/appointment/items/{itemId}")
    public Result<Void> deleteItem(@PathVariable Long itemId) {
        appointmentService.deleteItem(itemId);
        return Result.ok();
    }

    // ---------- 29 页：排班 ----------

    @GetMapping("/schedule")
    public Result<ScheduleDayResponse> schedule(@RequestParam String date) {
        return Result.ok(appointmentService.schedule(date));
    }

    /** 有预约的日期列表（日历绿点标记：一次返回全部有预约的日期 yyyy-MM-dd） */
    @GetMapping("/schedule/appointment-dates")
    public Result<List<String>> appointmentDates() {
        return Result.ok(appointmentService.appointmentDates());
    }

    /** 手动开放预约权限（任意日期均可开放，含周末/过去日期） */
    @OperateLog(module = "排班", resourceType = "排班例外", action = "CREATE")
    @PostMapping("/schedule/open-day")
    public Result<Void> openDay(@Valid @RequestBody OpenDayRequest request) {
        appointmentService.openDay(request.getDate(), AuthContext.require().getAccountId());
        return Result.ok();
    }

    /** 手动关闭预约权限（任意日期均可关闭，含工作日/已开放日期；仅阻止新预约，不影响已有预约） */
    @OperateLog(module = "排班", resourceType = "排班例外", action = "UPDATE")
    @PostMapping("/schedule/close-day")
    public Result<Void> closeDay(@Valid @RequestBody OpenDayRequest request) {
        appointmentService.closeDay(request.getDate(), AuthContext.require().getAccountId());
        return Result.ok();
    }

    // ---------- 28 页：患者预约记录 ----------

    @OperateLog(module = "预约管理", resourceType = "患者预约", action = "VIEW", patientParam = "patientId")
    @GetMapping("/patients/{patientId}/appointments")
    public Result<List<MyAppointmentRow>> patientAppointments(@PathVariable Long patientId,
                                                              @RequestParam(required = false) String date,
                                                              @RequestParam(required = false) String type,
                                                              @RequestParam(required = false) String area) {
        return Result.ok(appointmentService.patientAppointments(patientId, date, type, area));
    }

    // ---------- 28/29 页：扫码核销 ----------

    @OperateLog(module = "预约管理", resourceType = "预约", action = "UPDATE")
    @PostMapping("/appointments/{appointmentId}/verify")
    public Result<Void> verify(@PathVariable Long appointmentId, @Valid @RequestBody VerifyRequest request) {
        appointmentService.verify(appointmentId, request.getQrToken(), AuthContext.require().getAccountId());
        return Result.ok();
    }

    /** 按令牌核销（29 页扫码：无预约上下文） */
    @OperateLog(module = "预约管理", resourceType = "预约", action = "UPDATE")
    @PostMapping("/appointments/verify-by-token")
    public Result<Void> verifyByToken(@Valid @RequestBody VerifyRequest request) {
        appointmentService.verifyByToken(request.getQrToken(), AuthContext.require().getAccountId());
        return Result.ok();
    }
}
