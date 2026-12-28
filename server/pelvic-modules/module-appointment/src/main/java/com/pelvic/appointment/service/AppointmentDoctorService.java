package com.pelvic.appointment.service;

import com.pelvic.appointment.dto.DoctorCategoryGroup;
import com.pelvic.appointment.dto.ItemDetailResponse;
import com.pelvic.appointment.dto.ItemSaveRequest;
import com.pelvic.appointment.dto.ScheduleDayResponse;
import com.pelvic.appointment.entity.Appointment;
import com.pelvic.appointment.entity.ScheduleException;
import com.pelvic.appointment.entity.TreatmentItem;
import com.pelvic.appointment.entity.TreatmentItemCategory;
import com.pelvic.appointment.mapper.AppointmentMapper;
import com.pelvic.appointment.mapper.AppointmentQueryMapper;
import com.pelvic.appointment.mapper.ScheduleExceptionMapper;
import com.pelvic.appointment.mapper.TreatmentItemCategoryMapper;
import com.pelvic.appointment.mapper.TreatmentItemMapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.security.TokenUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 医生端预约管理（后端实现逻辑-小程序医生端.md 第 9~11 节）：
 * 分类/项目维护（treatment_item_category，ER 增量 #5）、排班查询与手动开放/关闭、扫码核销
 * （按 appointment.预约二维码令牌哈希 校验）。
 */
@Service
public class AppointmentDoctorService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Autowired
    private AppointmentQueryMapper queryMapper;
    @Autowired
    private TreatmentItemCategoryMapper categoryMapper;
    @Autowired
    private TreatmentItemMapper itemMapper;
    @Autowired
    private AppointmentMapper appointmentMapper;
    @Autowired
    private ScheduleExceptionMapper exceptionMapper;
    @Autowired
    private AppointmentPatientService patientService;

    // ---------- 30/31 页：分类与项目维护 ----------

    public List<DoctorCategoryGroup> categories() {
        List<DoctorCategoryGroup> groups = new ArrayList<>();
        for (TreatmentItemCategory category : categoryMapper.selectEnabled()) {
            DoctorCategoryGroup group = new DoctorCategoryGroup();
            group.setCategoryId(category.getId());
            group.setName(category.getName());
            group.setItems(itemMapper.selectByCategory(category.getId()).stream()
                    .map(this::toDoctorItem).collect(Collectors.toList()));
            groups.add(group);
        }
        return groups;
    }

    private DoctorCategoryGroup.Item toDoctorItem(TreatmentItem item) {
        DoctorCategoryGroup.Item row = new DoctorCategoryGroup.Item();
        row.setId(item.getId());
        row.setName(item.getName());
        row.setDurationMinutes(item.getDurationMinutes());
        row.setReservationType(item.getReservationType());
        row.setCapacity(item.getCapacity());
        row.setEnabled(item.getEnabled());
        return row;
    }

    @Transactional(rollbackFor = Exception.class)
    public Long createCategory(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty()) {
            throw new BizException("分类名称不能为空");
        }
        // 重名检查：防止重复新增产生近似分类（如"盆底治疗-1797172970"这类脏数据）
        List<TreatmentItemCategory> exists = categoryMapper.selectByName(trimmed);
        if (!exists.isEmpty()) {
            throw new BizException("已存在同名分类：" + trimmed);
        }
        TreatmentItemCategory category = new TreatmentItemCategory();
        category.setName(trimmed);
        category.setSortNo(0);
        category.setEnabled(true);
        categoryMapper.insert(category);
        return category.getId();
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteCategory(Long categoryId) {
        try {
            // 分类下项目存在预约时外键保护，捕获后转业务提示
            itemMapper.deleteByCategory(categoryId);
            categoryMapper.deleteById(categoryId);
        } catch (DataIntegrityViolationException e) {
            throw new BizException("该分类下存在预约记录，无法删除");
        }
    }

    public ItemDetailResponse itemDetail(Long itemId) {
        TreatmentItem item = itemMapper.selectById(itemId);
        if (item == null) {
            throw new BizException(404, "项目不存在");
        }
        return toDetail(item);
    }

    private ItemDetailResponse toDetail(TreatmentItem item) {
        ItemDetailResponse response = new ItemDetailResponse();
        response.setId(item.getId());
        response.setCategoryId(item.getCategoryId());
        TreatmentItemCategory category = item.getCategoryId() == null ? null : categoryMapper.selectById(item.getCategoryId());
        response.setCategoryName(category != null ? category.getName() : item.getCategoryName());
        response.setName(item.getName());
        response.setDurationMinutes(item.getDurationMinutes());
        response.setDescription(item.getDescription());
        response.setReservationType(item.getReservationType());
        response.setCapacity(item.getCapacity());
        response.setEnabled(item.getEnabled());
        return response;
    }

    @Transactional(rollbackFor = Exception.class)
    public Long createItem(ItemSaveRequest request) {
        TreatmentItemCategory category = categoryMapper.selectById(request.getCategoryId());
        if (category == null) {
            throw new BizException("项目分类不存在");
        }
        TreatmentItem item = new TreatmentItem();
        item.setCategoryId(category.getId());
        item.setCategoryName(category.getName());
        item.setName(request.getName().trim());
        item.setDurationMinutes(request.getDurationMinutes());
        item.setDescription(request.getDescription());
        item.setReservationType(request.getReservationType() == null ? "单独预约" : request.getReservationType());
        item.setCapacity("可并行".equals(item.getReservationType())
                ? (request.getCapacity() == null ? 1 : request.getCapacity()) : 1);
        item.setEnabled(true);
        itemMapper.insert(item);
        return item.getId();
    }

    @Transactional(rollbackFor = Exception.class)
    public void updateItem(Long itemId, ItemSaveRequest request) {
        TreatmentItem item = itemMapper.selectById(itemId);
        if (item == null) {
            throw new BizException(404, "项目不存在");
        }
        TreatmentItemCategory category = categoryMapper.selectById(request.getCategoryId());
        if (category == null) {
            throw new BizException("项目分类不存在");
        }
        item.setCategoryId(category.getId());
        item.setCategoryName(category.getName());
        item.setName(request.getName().trim());
        item.setDurationMinutes(request.getDurationMinutes());
        item.setDescription(request.getDescription());
        item.setReservationType(request.getReservationType() == null ? item.getReservationType() : request.getReservationType());
        item.setCapacity("可并行".equals(item.getReservationType())
                ? (request.getCapacity() == null ? 1 : request.getCapacity()) : 1);
        itemMapper.updateById(item);
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteItem(Long itemId) {
        try {
            itemMapper.deleteById(itemId);
        } catch (DataIntegrityViolationException e) {
            throw new BizException("该项目存在预约记录，无法删除");
        }
    }

    // ---------- 29 页：排班 ----------

    public ScheduleDayResponse schedule(String date) {
        LocalDate day = parseDate(date);
        ScheduleDayResponse response = new ScheduleDayResponse();
        response.setDate(date);
        response.setOpen(patientService.isDateOpen(day));
        List<ScheduleDayResponse.Appt> appts = appointmentMapper
                .selectScheduleRows(day.atStartOfDay(), day.plusDays(1).atStartOfDay()).stream().map(r -> {
                    ScheduleDayResponse.Appt appt = new ScheduleDayResponse.Appt();
                    appt.setAppointmentId(r.id);
                    appt.setName(r.patientName);
                    appt.setItem(r.itemName);
                    appt.setTime(r.slotTime);
                    appt.setLoc(r.locationName);
                    appt.setDone("已完成".equals(r.status));
                    appt.setStatus(r.status);
                    return appt;
                }).collect(Collectors.toList());
        response.setAppointments(appts);
        return response;
    }

    /** 有预约的日期列表（29 页日历绿点标记：进入页面一次拿全，不需要逐日点击）；口径与当日排班查询一致（含全部预约状态） */
    public List<String> appointmentDates() {
        return appointmentMapper.selectAppointmentDates();
    }

    /** 手动开放预约：upsert 排班例外（开放=1）；任意日期均可开放（含周末、过去日期） */
    @Transactional(rollbackFor = Exception.class)
    public void openDay(String date, Long operatorAccountId) {
        setDayOpen(date, true, "医生手动开放", operatorAccountId);
    }

    /**
     * 手动关闭预约：upsert 排班例外（开放=0）；任意日期均可关闭（含工作日、已手动开放的日期）。
     * 关闭后仅阻止患者新预约（患者端 isDateOpen 为 false），当日已有预约记录不受影响。
     */
    @Transactional(rollbackFor = Exception.class)
    public void closeDay(String date, Long operatorAccountId) {
        setDayOpen(date, false, "医生手动关闭", operatorAccountId);
    }

    /** 按日期 upsert 排班例外：无记录插入、有记录更新 是否开放预约/例外说明/操作账号ID（开始/结束时间列不动） */
    private void setDayOpen(String date, boolean open, String note, Long operatorAccountId) {
        LocalDate day = parseDate(date);
        ScheduleException exception = exceptionMapper.selectByDate(day);
        if (exception == null) {
            exception = new ScheduleException();
            exception.setDate(day);
            exception.setOpen(open);
            exception.setNote(note);
            exception.setOperatorAccountId(operatorAccountId);
            exceptionMapper.insert(exception);
        } else {
            exception.setOpen(open);
            exception.setNote(note);
            exception.setOperatorAccountId(operatorAccountId);
            exceptionMapper.updateById(exception);
        }
    }

    // ---------- 核销（28/29 页扫码） ----------

    @Transactional(rollbackFor = Exception.class)
    public void verify(Long appointmentId, String qrToken, Long accountId) {
        Appointment appointment = appointmentMapper.selectById(appointmentId);
        if (appointment == null) {
            throw new BizException(404, "预约不存在");
        }
        doVerify(appointment, qrToken, accountId);
    }

    /** 按令牌核销（29 页扫码：无预约上下文，凭令牌哈希定位预约） */
    @Transactional(rollbackFor = Exception.class)
    public void verifyByToken(String qrToken, Long accountId) {
        if (qrToken == null || qrToken.isBlank()) {
            throw new BizException("二维码令牌缺失");
        }
        Appointment appointment = appointmentMapper.selectByTokenHash(TokenUtil.hash(qrToken));
        if (appointment == null) {
            throw new BizException("二维码无效或已过期，请刷新后重试");
        }
        doVerify(appointment, qrToken, accountId);
    }

    private void doVerify(Appointment appointment, String qrToken, Long accountId) {
        if (!"待就诊".equals(appointment.getStatus())) {
            throw new BizException("该预约已核销或已取消");
        }
        if (!TokenUtil.hash(qrToken).equals(appointment.getQrTokenHash())) {
            throw new BizException("二维码无效或已过期，请刷新后重试");
        }
        appointmentMapper.updateStatus(appointment.getId(), "已完成");
        appointmentMapper.updateVerifyInfo(appointment.getId(), accountId);
    }

    /** 医生端患者预约记录（28 页"预约记录"：按预约时间/类型/院区筛选） */
    public List<com.pelvic.appointment.dto.MyAppointmentRow> patientAppointments(Long patientId, String date,
                                                                                 String type, String area) {
        List<com.pelvic.appointment.dto.MyAppointmentRow> rows = patientService.myAppointments(patientId, date, type);
        if (area == null || area.isBlank()) {
            return rows;
        }
        rows.removeIf(r -> !area.equals(r.getArea()));
        return rows;
    }

    private LocalDate parseDate(String date) {
        try {
            return LocalDate.parse(date, DATE_FMT);
        } catch (Exception e) {
            throw new BizException("日期格式不正确");
        }
    }
}
