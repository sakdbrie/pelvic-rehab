package com.pelvic.diary.service;

import com.pelvic.common.core.exception.BizException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.diary.dto.DefecationSubmitRequest;
import com.pelvic.diary.dto.DiaryRecordDetailResponse;
import com.pelvic.diary.dto.DiaryRecordRow;
import com.pelvic.diary.dto.UrinationSubmitRequest;
import com.pelvic.diary.entity.Alert;
import com.pelvic.diary.entity.AlertRule;
import com.pelvic.diary.entity.DefecationRecord;
import com.pelvic.diary.entity.UrinationRecord;
import com.pelvic.diary.mapper.DiaryAlertMapper;
import com.pelvic.diary.mapper.AlertRuleMapper;
import com.pelvic.diary.mapper.DiaryDefecationRecordMapper;
import com.pelvic.diary.mapper.DiaryQueryMapper;
import com.pelvic.diary.mapper.DiaryUrinationRecordMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 排尿/排便日记（后端实现逻辑-小程序患者端.md 第 5~8 节、医生端第 8 节"膀胱监测"）：
 * 提交记录 → 按 alert_rule 实时评估异常 → 落 alert；查询/详情/删除走未删除数据（删除为逻辑删除）。
 */
@Service
public class DiaryService {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Autowired
    private DiaryQueryMapper queryMapper;
    @Autowired
    private DiaryUrinationRecordMapper urinationMapper;
    @Autowired
    private DiaryDefecationRecordMapper defecationMapper;
    @Autowired
    private AlertRuleMapper alertRuleMapper;
    @Autowired
    private DiaryAlertMapper diaryAlertMapper;
    @Autowired
    private ObjectMapper objectMapper;

    /** 当前登录账号 → 患者ID（未建档时引导去 02 个人信息页） */
    public Long requirePatientId(Long accountId) {
        Long patientId = queryMapper.selectPatientIdByAccountId(accountId);
        if (patientId == null) {
            throw new BizException(404, "尚未创建患者档案");
        }
        return patientId;
    }

    // ---------- 提交 ----------

    @Transactional(rollbackFor = Exception.class)
    public Long submitUrination(Long patientId, UrinationSubmitRequest request) {
        UrinationRecord record = new UrinationRecord();
        record.setPatientId(patientId);
        record.setRecordType(resolveUrineType(request));
        record.setOccurTime(parseTime(request.getTime()));
        record.setWaterMl(request.getWater());
        record.setUrineMl(request.getUrine());
        record.setLeakMl(request.getLeak());
        record.setCatheterMl(request.getCatheter());
        record.setResidualMl(request.getResidual());
        record.setRemark(request.getRemark());
        urinationMapper.insert(record);
        evaluateUrinationAlerts(patientId, record);
        return record.getId();
    }

    @Transactional(rollbackFor = Exception.class)
    public Long submitDefecation(Long patientId, DefecationSubmitRequest request) {
        DefecationRecord record = new DefecationRecord();
        record.setPatientId(patientId);
        record.setOccurTime(parseTime(request.getTime()));
        record.setStoolType(request.getStoolType());
        record.setSpeed(request.getSpeed());
        record.setAmount(request.getAmount());
        record.setRemark(request.getRemark());
        defecationMapper.insert(record);
        evaluateDefecationAlerts(patientId, record);
        return record.getId();
    }

    private String resolveUrineType(UrinationSubmitRequest request) {
        if (nz(request.getCatheter()) > 0) {
            return "间歇导尿";
        }
        if (nz(request.getUrine()) > 0) {
            return "自主排尿";
        }
        if (nz(request.getLeak()) > 0) {
            return "漏尿";
        }
        return "饮水";
    }

    private int nz(Integer value) {
        return value == null ? 0 : value;
    }

    // ---------- 历史记录列表（患者端 05 / 医生端膀胱监测共用） ----------

    public List<DiaryRecordRow> list(Long patientId, String date, String type) {
        LocalDateTime[] range = dateRange(date);
        List<DiaryRecordRow> rows = new ArrayList<>();
        if (type == null || type.isBlank() || "urine".equals(type)) {
            rows.addAll(urinationMapper.selectListByPatient(patientId, range[0], range[1]).stream()
                    .map(r -> toRow(r, null)).collect(Collectors.toList()));
        }
        if (type == null || type.isBlank() || "stool".equals(type)) {
            rows.addAll(defecationMapper.selectListByPatient(patientId, range[0], range[1]).stream()
                    .map(r -> toRow(null, r)).collect(Collectors.toList()));
        }
        Set<Long> alertUrine = diaryAlertMapper.selectUrinationRecordIdsWithAlert(patientId).stream().collect(Collectors.toSet());
        Set<Long> alertStool = diaryAlertMapper.selectDefecationRecordIdsWithAlert(patientId).stream().collect(Collectors.toSet());
        for (DiaryRecordRow row : rows) {
            boolean abnormal = "urine".equals(row.getType())
                    ? alertUrine.contains(row.getRecordId())
                    : alertStool.contains(row.getRecordId());
            row.setAbnormal(abnormal);
        }
        rows.sort(Comparator.comparing(DiaryRecordRow::getTime).reversed());
        return rows;
    }

    /** 医生端膀胱监测：在患者端列表基础上按状态（正常/异常）过滤 */
    public List<DiaryRecordRow> listForDoctor(Long patientId, String date, String type, String status) {
        List<DiaryRecordRow> rows = list(patientId, date, type);
        if ("正常".equals(status)) {
            rows.removeIf(r -> Boolean.TRUE.equals(r.getAbnormal()));
        } else if ("异常".equals(status)) {
            rows.removeIf(r -> !Boolean.TRUE.equals(r.getAbnormal()));
        }
        return rows;
    }

    // ---------- 详情 / 删除 ----------

    public DiaryRecordDetailResponse detail(Long patientId, String type, Long recordId) {
        if ("urine".equals(type)) {
            UrinationRecord r = requireUrination(patientId, recordId);
            List<DiaryRecordDetailResponse.Line> lines = List.of(
                    new DiaryRecordDetailResponse.Line("排尿时间", r.getOccurTime().format(TIME_FMT)),
                    new DiaryRecordDetailResponse.Line("进水量", ml(r.getWaterMl())),
                    new DiaryRecordDetailResponse.Line("漏尿量", ml(r.getLeakMl())),
                    new DiaryRecordDetailResponse.Line("自排尿量", ml(r.getUrineMl())),
                    new DiaryRecordDetailResponse.Line("导尿量", ml(r.getCatheterMl())),
                    new DiaryRecordDetailResponse.Line("残余尿量", ml(r.getResidualMl())),
                    new DiaryRecordDetailResponse.Line("其他描述", orDash(r.getRemark())));
            DiaryRecordDetailResponse response = new DiaryRecordDetailResponse();
            response.setCap("排尿记录详情");
            response.setLines(lines);
            return response;
        }
        if ("stool".equals(type)) {
            DefecationRecord r = requireDefecation(patientId, recordId);
            List<DiaryRecordDetailResponse.Line> lines = List.of(
                    new DiaryRecordDetailResponse.Line("排便时间", r.getOccurTime().format(TIME_FMT)),
                    new DiaryRecordDetailResponse.Line("大便类型", orDash(r.getStoolType())),
                    new DiaryRecordDetailResponse.Line("排便速度", orDash(r.getSpeed())),
                    new DiaryRecordDetailResponse.Line("排便量", orDash(r.getAmount())),
                    new DiaryRecordDetailResponse.Line("其他描述", orDash(r.getRemark())));
            DiaryRecordDetailResponse response = new DiaryRecordDetailResponse();
            response.setCap("排便记录详情");
            response.setLines(lines);
            return response;
        }
        throw new BizException("记录类型不正确");
    }

    public void delete(Long patientId, String type, Long recordId) {
        if ("urine".equals(type)) {
            requireUrination(patientId, recordId);
            urinationMapper.softDelete(recordId);
            return;
        }
        if ("stool".equals(type)) {
            requireDefecation(patientId, recordId);
            defecationMapper.softDelete(recordId);
            return;
        }
        throw new BizException("记录类型不正确");
    }

    private UrinationRecord requireUrination(Long patientId, Long recordId) {
        UrinationRecord record = urinationMapper.selectById(recordId);
        if (record == null || record.getDeleteTime() != null || !patientId.equals(record.getPatientId())) {
            throw new BizException(404, "记录不存在");
        }
        return record;
    }

    private DefecationRecord requireDefecation(Long patientId, Long recordId) {
        DefecationRecord record = defecationMapper.selectById(recordId);
        if (record == null || record.getDeleteTime() != null || !patientId.equals(record.getPatientId())) {
            throw new BizException(404, "记录不存在");
        }
        return record;
    }

    // ---------- 预警评估（开发方案 3.9：写入时按 alert_rule 实时评估） ----------

    private void evaluateUrinationAlerts(Long patientId, UrinationRecord record) {
        for (AlertRule rule : alertRuleMapper.selectEnabled()) {
            // 超时扫描型规则（如导尿间隔超时）由 pelvic-job 定时任务评估，写入时不触发
            if (rule.getTimeoutHours() != null) {
                continue;
            }
            BigDecimal value = switch (rule.getMetricType()) {
                case "单次排尿量" -> bd(record.getUrineMl());
                case "单次漏尿量" -> bd(record.getLeakMl());
                case "饮水量" -> bd(record.getWaterMl());
                case "导尿量" -> bd(record.getCatheterMl());
                case "残余尿量" -> bd(record.getResidualMl());
                default -> null;
            };
            if (value != null && value.signum() > 0 && compare(rule, value)) {
                insertAlert(patientId, rule, value, record.getId(), null);
            }
        }
    }

    private void evaluateDefecationAlerts(Long patientId, DefecationRecord record) {
        for (AlertRule rule : alertRuleMapper.selectEnabled()) {
            BigDecimal value;
            if ("排便次数".equals(rule.getMetricType())) {
                int window = rule.getWindowMinutes() == null ? 0 : rule.getWindowMinutes();
                LocalDateTime from = record.getOccurTime().minusMinutes(window > 0 ? window : 60);
                value = BigDecimal.valueOf(defecationMapper.countSince(patientId, from));
            } else {
                continue; // 其余指标仅与排尿记录相关
            }
            if (compare(rule, value)) {
                insertAlert(patientId, rule, value, null, record.getId());
            }
        }
    }

    private boolean compare(AlertRule rule, BigDecimal value) {
        BigDecimal threshold = rule.getThreshold();
        if (threshold == null) {
            return false;
        }
        int cmp = value.compareTo(threshold);
        return switch (rule.getComparator()) {
            case ">" -> cmp > 0;
            case ">=" -> cmp >= 0;
            case "<" -> cmp < 0;
            case "<=" -> cmp <= 0;
            case "=" -> cmp == 0;
            default -> false;
        };
    }

    private void insertAlert(Long patientId, AlertRule rule, BigDecimal value, Long urinationId, Long defecationId) {
        Alert alert = new Alert();
        alert.setPatientId(patientId);
        alert.setRuleId(rule.getId());
        alert.setUrinationRecordId(urinationId);
        alert.setDefecationRecordId(defecationId);
        alert.setAlertTime(LocalDateTime.now());
        alert.setContent(rule.getRuleName() + "：指标「" + rule.getMetricType() + "」" + rule.getComparator()
                + rule.getThreshold() + "，当前 " + value + "（" + rule.getLevel() + "）");
        alert.setStatus("待处理");
        diaryAlertMapper.insert(alert);
        // 异常预警闭环（开发方案 3.9）：患者 + 全体医生站内通知（暂无患者-医生绑定表，绑定上线后再精确推送）
        String templateData = buildAlertTemplateData(alert.getContent());
        queryMapper.insertAlertNotification(patientId, alert.getId(), alert.getContent(), templateData);
        queryMapper.insertAlertDoctorNotifications(alert.getId(), alert.getContent(), templateData);
    }

    /** 订阅消息模板数据 JSON（模板字段键 thing1/thing2 为占位，申请模板后按实际字段调整） */
    private String buildAlertTemplateData(String content) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "thing1", Map.of("value", "排尿异常提醒"),
                    "thing2", Map.of("value", content.length() > 20 ? content.substring(0, 20) : content)));
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- 工具 ----------

    private DiaryRecordRow toRow(UrinationRecord r, DefecationRecord d) {
        DiaryRecordRow row = new DiaryRecordRow();
        if (r != null) {
            row.setRecordId(r.getId());
            row.setType("urine");
            row.setTime(r.getOccurTime().format(TIME_FMT));
            row.setWater(r.getWaterMl());
            row.setUrine(r.getUrineMl());
            row.setLeak(r.getLeakMl());
            row.setCatheter(r.getCatheterMl());
            row.setResidual(r.getResidualMl());
        } else {
            row.setRecordId(d.getId());
            row.setType("stool");
            row.setTime(d.getOccurTime().format(TIME_FMT));
            row.setStoolType(d.getStoolType());
            row.setSpeed(d.getSpeed());
            row.setAmount(d.getAmount());
        }
        return row;
    }

    private LocalDateTime parseTime(String time) {
        try {
            return LocalDateTime.parse(time, TIME_FMT);
        } catch (Exception e) {
            throw new BizException("时间格式不正确");
        }
    }

    private LocalDateTime[] dateRange(String date) {
        if (date == null || date.isBlank()) {
            return new LocalDateTime[]{null, null};
        }
        try {
            LocalDateTime from = LocalDateTime.parse(date + " 00:00:00", DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
            return new LocalDateTime[]{from, from.plusDays(1)};
        } catch (Exception e) {
            throw new BizException("日期格式不正确");
        }
    }

    private BigDecimal bd(Integer value) {
        return value == null ? null : BigDecimal.valueOf(value);
    }

    private String ml(Integer value) {
        return (value == null ? 0 : value) + " ml";
    }

    private String orDash(String value) {
        return value == null || value.isBlank() ? "—" : value;
    }
}
