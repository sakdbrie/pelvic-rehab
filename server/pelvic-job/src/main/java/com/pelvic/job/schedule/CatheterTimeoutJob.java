package com.pelvic.job.schedule;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.job.dto.BucketRuleRow;
import com.pelvic.job.dto.CatheterRow;
import com.pelvic.job.entity.AlertLite;
import com.pelvic.job.mapper.JobAlertMapper;
import com.pelvic.job.mapper.JobMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 导尿时间超时预警（meeting-materials/消息/间歇导尿预警值.doc，表格口径）：
 * 按最近一次「自行排尿量 + 残余尿量」分档（4h/6h/8h，重叠取更短间隔=保守早提醒），
 * 距上次间歇导尿超过档位间隔仍未导尿 → 落 alert + 患者/全体医生站内通知（订阅消息由 NotifyPushJob 推送）。
 * 同一患者同一规则已有未闭环预警（待处理/处理中）不重复触发。
 */
@Slf4j
@Component
public class CatheterTimeoutJob {

    @Autowired
    private JobMapper jobMapper;
    @Autowired
    private JobAlertMapper alertMapper;
    @Autowired
    private ObjectMapper objectMapper;

    @Scheduled(fixedDelayString = "${pelvic.job.catheter-scan-ms:1800000}",
            initialDelayString = "${pelvic.job.catheter-scan-initial-ms:60000}")
    public void run() {
        List<BucketRuleRow> rules = jobMapper.selectBucketRules();
        if (rules.isEmpty()) {
            return;
        }
        List<Long> patientIds = jobMapper.selectCatheterPatientIds();
        int created = 0;
        for (Long patientId : patientIds) {
            CatheterRow latest = jobMapper.selectLatestCatheter(patientId);
            if (latest == null || latest.getResidualMl() == null || latest.getResidualMl() <= 0) {
                continue;
            }
            Integer selfVoid = jobMapper.selectLatestSelfVoidMl(patientId, latest.getOccurTime());
            if (selfVoid == null || selfVoid <= 0) {
                continue;
            }
            BucketRuleRow matched = matchBucket(rules, selfVoid, latest.getResidualMl());
            if (matched == null) {
                continue;
            }
            long minutes = (long) (matched.getTimeoutHours().doubleValue() * 60);
            LocalDateTime deadline = latest.getOccurTime().plusMinutes(minutes);
            if (!LocalDateTime.now().isAfter(deadline)) {
                continue;
            }
            if (jobMapper.countOpenAlert(patientId, matched.getId()) > 0) {
                continue;
            }
            createAlert(patientId, matched, latest, selfVoid, deadline);
            created++;
        }
        if (created > 0) {
            log.info("导尿超时预警扫描 patients={} created={}", patientIds.size(), created);
        }
    }

    /** 分档匹配：两个条件同时满足；多档命中取间隔更短（保守） */
    private BucketRuleRow matchBucket(List<BucketRuleRow> rules, Integer selfVoid, Integer residual) {
        BucketRuleRow matched = null;
        for (BucketRuleRow rule : rules) {
            BigDecimal v1 = valueOf(rule.getMetricType(), selfVoid, residual);
            BigDecimal v2 = valueOf(rule.getMetricType2(), selfVoid, residual);
            if (v1 == null || v2 == null) {
                continue;
            }
            if (!compare(rule.getComparator(), rule.getThreshold(), v1)) {
                continue;
            }
            if (!compare(rule.getComparator2(), rule.getThreshold2(), v2)) {
                continue;
            }
            if (matched == null || rule.getTimeoutHours().compareTo(matched.getTimeoutHours()) < 0) {
                matched = rule;
            }
        }
        return matched;
    }

    private void createAlert(Long patientId, BucketRuleRow rule, CatheterRow latest, Integer selfVoid, LocalDateTime deadline) {
        String hours = rule.getTimeoutHours().stripTrailingZeros().toPlainString();
        String content = rule.getRuleName() + "：自行排尿量 " + selfVoid + " ml、残余尿量 " + latest.getResidualMl()
                + " ml，按 " + hours + " 小时档位应于 " + deadline.toLocalTime().withNano(0)
                + " 前再次导尿，当前已超时（" + rule.getLevel() + "）";
        AlertLite alert = new AlertLite();
        alert.setPatientId(patientId);
        alert.setRuleId(rule.getId());
        alert.setUrinationRecordId(latest.getId());
        alert.setAlertTime(LocalDateTime.now());
        alert.setContent(content);
        alert.setStatus("待处理");
        alertMapper.insert(alert);
        String templateData = buildTemplateData(content);
        jobMapper.insertAlertPatientNotification(patientId, alert.getId(), content, templateData);
        jobMapper.insertAlertDoctorNotifications(alert.getId(), content, templateData);
    }

    /** 订阅消息模板数据 JSON（模板字段键 thing1/thing2 为占位，申请模板后按实际字段调整） */
    private String buildTemplateData(String content) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "thing1", Map.of("value", "排尿异常提醒"),
                    "thing2", Map.of("value", content.length() > 20 ? content.substring(0, 20) : content)));
        } catch (Exception e) {
            return null;
        }
    }

    private BigDecimal valueOf(String metricType, Integer selfVoid, Integer residual) {
        if ("单次排尿量".equals(metricType)) {
            return BigDecimal.valueOf(selfVoid);
        }
        if ("残余尿量".equals(metricType)) {
            return BigDecimal.valueOf(residual);
        }
        return null;
    }

    private boolean compare(String comparator, BigDecimal threshold, BigDecimal value) {
        if (threshold == null) {
            return false;
        }
        int cmp = value.compareTo(threshold);
        return switch (comparator) {
            case ">" -> cmp > 0;
            case ">=" -> cmp >= 0;
            case "<" -> cmp < 0;
            case "<=" -> cmp <= 0;
            case "=" -> cmp == 0;
            default -> false;
        };
    }
}
