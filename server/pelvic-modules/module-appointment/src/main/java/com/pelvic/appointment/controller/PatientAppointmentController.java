package com.pelvic.appointment.controller;

import com.pelvic.appointment.dto.CreateAppointmentRequest;
import com.pelvic.appointment.dto.ItemDetailResponse;
import com.pelvic.appointment.dto.MyAppointmentRow;
import com.pelvic.appointment.dto.PatientItemGroup;
import com.pelvic.appointment.dto.QrTokenResponse;
import com.pelvic.appointment.dto.SlotQueryResponse;
import com.pelvic.appointment.entity.ClinicLocation;
import com.pelvic.appointment.mapper.ClinicLocationMapper;
import com.pelvic.appointment.service.AppointmentPatientService;
import com.pelvic.common.core.result.Result;
import com.pelvic.common.security.AuthContext;
import com.pelvic.common.web.audit.OperateLog;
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

/** 患者端预约接口（后端实现逻辑-小程序患者端.md 第 14~16 节；前缀 /api/patient/v1/appointment/**） */
@RestController
@RequestMapping("/patient/v1/appointment")
@OperateLog(module = "预约", resourceType = "预约", action = "VIEW")
public class PatientAppointmentController {

    @Autowired
    private AppointmentPatientService appointmentService;
    @Autowired
    private ClinicLocationMapper locationMapper;

    /** 院区列表（13 页"选择预约区"chips 数据源） */
    @GetMapping("/locations")
    public Result<List<ClinicLocation>> locations() {
        return Result.ok(locationMapper.selectEnabled());
    }

    /** 预约项目（按分类分组） */
    @GetMapping("/items")
    public Result<List<PatientItemGroup>> items() {
        return Result.ok(appointmentService.items());
    }

    /** 预约项目详情（13 页：项目分类、项目说明/适应症） */
    @GetMapping("/items/{itemId}")
    public Result<ItemDetailResponse> itemDetail(@PathVariable Long itemId) {
        return Result.ok(appointmentService.patientItemDetail(itemId));
    }

    /** 可预约时段（固定时段方案；date=YYYY-MM-DD） */
    @GetMapping("/slots")
    public Result<SlotQueryResponse> slots(@RequestParam Long itemId, @RequestParam String date) {
        return Result.ok(appointmentService.slots(itemId, date));
    }

    /** 新建预约（返回预约ID） */
    @OperateLog(module = "预约", resourceType = "预约", action = "CREATE")
    @PostMapping
    public Result<Long> create(@Valid @RequestBody CreateAppointmentRequest request) {
        Long patientId = appointmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(appointmentService.create(patientId, request));
    }

    /** 我的预约（date/type 可选筛选） */
    @GetMapping("/mine")
    public Result<List<MyAppointmentRow>> mine(@RequestParam(required = false) String date,
                                               @RequestParam(required = false) String type) {
        Long patientId = appointmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(appointmentService.myAppointments(patientId, date, type));
    }

    /** 取消预约（仅待就诊可取消） */
    @OperateLog(module = "预约", resourceType = "预约", action = "DELETE")
    @DeleteMapping("/{appointmentId}")
    public Result<Void> cancel(@PathVariable Long appointmentId) {
        Long patientId = appointmentService.requirePatientId(AuthContext.require().getAccountId());
        appointmentService.cancel(patientId, appointmentId);
        return Result.ok();
    }

    /** 核销二维码令牌（每次获取重新生成，前端 5 分钟倒计时刷新） */
    @GetMapping("/{appointmentId}/qr-token")
    public Result<QrTokenResponse> qrToken(@PathVariable Long appointmentId) {
        Long patientId = appointmentService.requirePatientId(AuthContext.require().getAccountId());
        return Result.ok(appointmentService.qrToken(patientId, appointmentId));
    }
}
