package com.pelvic.appointment.service;

import com.pelvic.appointment.dto.CreateAppointmentRequest;
import com.pelvic.appointment.dto.ItemDetailResponse;
import com.pelvic.appointment.dto.MyAppointmentRow;
import com.pelvic.appointment.dto.PatientItemGroup;
import com.pelvic.appointment.dto.QrTokenResponse;
import com.pelvic.appointment.dto.SlotQueryResponse;
import com.pelvic.appointment.entity.Appointment;
import com.pelvic.appointment.entity.AppointmentSlot;
import com.pelvic.appointment.entity.ClinicLocation;
import com.pelvic.appointment.entity.ScheduleException;
import com.pelvic.appointment.entity.TreatmentItem;
import com.pelvic.appointment.entity.TreatmentItemCategory;
import com.pelvic.appointment.mapper.AppointmentMapper;
import com.pelvic.appointment.mapper.AppointmentQueryMapper;
import com.pelvic.appointment.mapper.AppointmentSlotMapper;
import com.pelvic.appointment.mapper.ClinicLocationMapper;
import com.pelvic.appointment.mapper.ScheduleExceptionMapper;
import com.pelvic.appointment.mapper.TreatmentItemCategoryMapper;
import com.pelvic.appointment.mapper.TreatmentItemMapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.security.TokenUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 患者端预约（后端实现逻辑-小程序患者端.md 第 14~16 节）：
 * 固定时段方案（功能文档 13 推荐方式一）：每天 09:00~17:20 按 40 分钟网格生成时段，
 * 首次查询某项目某日期时按需物化 appointment_slot 行；占用通过原子更新防超额。
 */
@Service
public class AppointmentPatientService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    /** 固定网格（跳过午休 12:00-14:00） */
    private static final List<LocalTime> SLOT_STARTS = List.of(
            LocalTime.of(9, 0), LocalTime.of(9, 40), LocalTime.of(10, 20), LocalTime.of(11, 0), LocalTime.of(11, 40),
            LocalTime.of(14, 0), LocalTime.of(14, 40), LocalTime.of(15, 20), LocalTime.of(16, 0), LocalTime.of(16, 40),
            LocalTime.of(17, 20));

    @Autowired
    private AppointmentQueryMapper queryMapper;
    @Autowired
    private TreatmentItemCategoryMapper categoryMapper;
    @Autowired
    private TreatmentItemMapper itemMapper;
    @Autowired
    private AppointmentSlotMapper slotMapper;
    @Autowired
    private AppointmentMapper appointmentMapper;
    @Autowired
    private ClinicLocationMapper locationMapper;
    @Autowired
    private ScheduleExceptionMapper exceptionMapper;
    @Autowired
    private ObjectMapper objectMapper;

    /** 预约提醒提前量（分钟）：预约开始前 X 分钟推送，可配置 */
    @Value("${pelvic.appointment.remind-advance-minutes:120}")
    private int remindAdvanceMinutes;

    public Long requirePatientId(Long accountId) {
        Long patientId = queryMapper.selectPatientIdByAccountId(accountId);
        if (patientId == null) {
            throw new BizException(404, "尚未创建患者档案");
        }
        return patientId;
    }

    // ---------- 12 页：预约项目 ----------

    public List<PatientItemGroup> items() {
        List<TreatmentItemCategory> categories = categoryMapper.selectEnabled();
        List<TreatmentItem> items = itemMapper.selectEnabled();
        Map<Long, List<TreatmentItem>> byCategory = items.stream()
                .filter(i -> i.getCategoryId() != null)
                .collect(Collectors.groupingBy(TreatmentItem::getCategoryId));
        List<PatientItemGroup> groups = new ArrayList<>();
        for (TreatmentItemCategory category : categories) {
            PatientItemGroup group = new PatientItemGroup();
            group.setCategoryId(category.getId());
            group.setName(category.getName());
            group.setRows((byCategory.getOrDefault(category.getId(), List.of())).stream()
                    .map(this::toItemRow).collect(Collectors.toList()));
            groups.add(group);
        }
        // 兼容旧数据：分类ID 为空的项目归入"其他"
        List<TreatmentItem> legacy = items.stream().filter(i -> i.getCategoryId() == null).collect(Collectors.toList());
        if (!legacy.isEmpty()) {
            PatientItemGroup group = new PatientItemGroup();
            group.setCategoryId(null);
            group.setName("其他");
            group.setRows(legacy.stream().map(this::toItemRow).collect(Collectors.toList()));
            groups.add(group);
        }
        return groups;
    }

    private PatientItemGroup.ItemRow toItemRow(TreatmentItem item) {
        PatientItemGroup.ItemRow row = new PatientItemGroup.ItemRow();
        row.setId(item.getId());
        row.setName(item.getName());
        row.setDurationMinutes(item.getDurationMinutes());
        row.setBookedCount(appointmentMapper.countActiveBySlotOfItem(item.getId()));
        return row;
    }

    // ---------- 13 页：项目详情（项目分类、项目说明/适应症） ----------

    public ItemDetailResponse patientItemDetail(Long itemId) {
        TreatmentItem item = itemMapper.selectById(itemId);
        if (item == null || !Boolean.TRUE.equals(item.getEnabled())) {
            throw new BizException(404, "项目不存在或已停用");
        }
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

    // ---------- 13 页：可预约时段 ----------

    public SlotQueryResponse slots(Long itemId, String date) {
        TreatmentItem item = itemMapper.selectById(itemId);
        if (item == null || !Boolean.TRUE.equals(item.getEnabled())) {
            throw new BizException(404, "项目不存在或已停用");
        }
        LocalDate day = parseDate(date);
        boolean open = isDateOpen(day);
        SlotQueryResponse response = new SlotQueryResponse();
        response.setOpen(open);
        response.setDate(date);
        List<SlotQueryResponse.Slot> slots = new ArrayList<>();
        if (open) {
            ensureSlots(item, day);
            List<AppointmentSlot> rows = slotMapper.selectByItemAndRange(itemId,
                    day.atStartOfDay(), day.plusDays(1).atStartOfDay());
            for (AppointmentSlot row : rows) {
                SlotQueryResponse.Slot slot = new SlotQueryResponse.Slot();
                slot.setTime(row.getStartTime().format(TIME_FMT) + "-" + row.getEndTime().format(TIME_FMT));
                slot.setStart(row.getStartTime().format(TIME_FMT));
                boolean full = row.getBookedCount() >= row.getCapacity() || !"开放".equals(row.getStatus());
                slot.setDis(full);
                slots.add(slot);
            }
        }
        response.setSlots(slots);
        return response;
    }

    /** 该日期是否开放：排班例外优先；无例外时工作日开放、周末关闭 */
    public boolean isDateOpen(LocalDate day) {
        ScheduleException exception = exceptionMapper.selectByDate(day);
        if (exception != null) {
            return Boolean.TRUE.equals(exception.getOpen());
        }
        DayOfWeek week = day.getDayOfWeek();
        return week != DayOfWeek.SATURDAY && week != DayOfWeek.SUNDAY;
    }

    /** 首次查询时按固定网格物化时段行 */
    private void ensureSlots(TreatmentItem item, LocalDate day) {
        int capacity = "可并行".equals(item.getReservationType())
                ? (item.getCapacity() == null ? 1 : item.getCapacity())
                : 1;
        for (LocalTime start : SLOT_STARTS) {
            AppointmentSlot exists = slotMapper.selectByItemAndStart(item.getId(), day.atTime(start));
            if (exists == null) {
                AppointmentSlot slot = new AppointmentSlot();
                slot.setItemId(item.getId());
                slot.setStartTime(day.atTime(start));
                slot.setEndTime(day.atTime(start.plusMinutes(40)));
                slot.setCapacity(capacity);
                slot.setBookedCount(0);
                slot.setStatus("开放");
                slotMapper.insert(slot);
            }
        }
    }

    // ---------- 13 页：新建预约 ----------

    @Transactional(rollbackFor = Exception.class)
    public Long create(Long patientId, CreateAppointmentRequest request) {
        LocalDate day = parseDate(request.getDate());
        if (!isDateOpen(day)) {
            throw new BizException("该日期未开放预约");
        }
        TreatmentItem item = itemMapper.selectById(request.getItemId());
        if (item == null || !Boolean.TRUE.equals(item.getEnabled())) {
            throw new BizException(404, "项目不存在或已停用");
        }
        LocalTime start = parseTime(request.getStartTime());
        ensureSlots(item, day);
        AppointmentSlot slot = slotMapper.selectByItemAndStart(item.getId(), day.atTime(start));
        if (slot == null) {
            throw new BizException("所选时段不可预约");
        }
        if (slotMapper.incrementBooked(slot.getId()) != 1) {
            throw new BizException("该时段已约满，请选择其他时段");
        }
        ClinicLocation location = locationMapper.selectByName(request.getArea());
        if (location == null) {
            throw new BizException("院区不存在");
        }
        String token = TokenUtil.randomToken();
        Appointment appointment = new Appointment();
        appointment.setPatientId(patientId);
        appointment.setSlotId(slot.getId());
        appointment.setLocationId(location.getId());
        appointment.setStatus("待就诊");
        appointment.setQrTokenHash(TokenUtil.hash(token));
        appointment.setBookTime(LocalDateTime.now());
        appointmentMapper.insert(appointment);
        // 功能文档 15：预约成功即写入"预约提醒"通知（计划发送时间=时段开始前 remind-advance-minutes 分钟，默认 2 小时）
        queryMapper.insertAppointmentNotification(appointment.getId(),
                "您预约的「" + item.getName() + "」将于 " + request.getDate() + " " + request.getStartTime()
                        + " 开始，请准时到院（" + location.getName() + "）",
                buildAppointmentTemplateData(item.getName(), request.getDate() + " " + request.getStartTime(), location.getName()),
                remindAdvanceMinutes);
        return appointment.getId();
    }

    /** 订阅消息模板数据 JSON（模板字段键 thing1/time2/thing3 为占位，申请模板后按实际字段调整） */
    private String buildAppointmentTemplateData(String itemName, String time, String area) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "thing1", Map.of("value", itemName),
                    "time2", Map.of("value", time),
                    "thing3", Map.of("value", area)));
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- 12 页：我的预约 ----------

    public List<MyAppointmentRow> myAppointments(Long patientId, String date, String type) {
        List<AppointmentMapper.PatientApptRow> rows = appointmentMapper.selectPatientAppointments(patientId);
        return rows.stream()
                .filter(r -> (date == null || date.isBlank() || date.equals(r.date))
                        && (type == null || type.isBlank() || type.equals(r.type)))
                .map(r -> {
                    MyAppointmentRow row = new MyAppointmentRow();
                    row.setId(r.appointmentId);
                    row.setItemId(r.itemId);
                    row.setDate(r.date);
                    row.setType(r.type);
                    row.setItemName(r.itemName);
                    row.setSlotTime(r.slotTime);
                    row.setArea(r.area);
                    row.setStatus("已完成".equals(r.status) ? "已核销" : r.status);
                    return row;
                }).collect(Collectors.toList());
    }

    /** 取消预约：仅待就诊可取消，时段名额回退，未发送的预约提醒一并撤销 */
    @Transactional(rollbackFor = Exception.class)
    public void cancel(Long patientId, Long appointmentId) {
        Appointment appointment = appointmentMapper.selectById(appointmentId);
        if (appointment == null || !patientId.equals(appointment.getPatientId())) {
            throw new BizException(404, "预约不存在");
        }
        if (!"待就诊".equals(appointment.getStatus())) {
            throw new BizException("当前状态不可取消");
        }
        appointmentMapper.updateStatus(appointmentId, "已取消");
        slotMapper.decrementBooked(appointment.getSlotId());
        queryMapper.cancelPendingNotifications(appointmentId);
    }

    // ---------- 14 页：核销二维码（每次获取重新生成令牌，5 分钟刷新由前端倒计时触发） ----------

    public QrTokenResponse qrToken(Long patientId, Long appointmentId) {
        Appointment appointment = appointmentMapper.selectById(appointmentId);
        if (appointment == null || !patientId.equals(appointment.getPatientId())) {
            throw new BizException(404, "预约不存在");
        }
        if (!"待就诊".equals(appointment.getStatus())) {
            throw new BizException("预约已核销或已取消");
        }
        String token = TokenUtil.randomToken();
        appointmentMapper.updateQrTokenHash(appointmentId, TokenUtil.hash(token));
        QrTokenResponse response = new QrTokenResponse();
        response.setAppointmentId(appointmentId);
        response.setToken(token);
        return response;
    }

    // ---------- 工具 ----------

    private LocalDate parseDate(String date) {
        try {
            return LocalDate.parse(date, DATE_FMT);
        } catch (Exception e) {
            throw new BizException("日期格式不正确");
        }
    }

    private LocalTime parseTime(String time) {
        try {
            return LocalTime.parse(time, TIME_FMT);
        } catch (Exception e) {
            throw new BizException("时间格式不正确");
        }
    }
}
