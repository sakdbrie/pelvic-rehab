package com.pelvic.job.schedule;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pelvic.job.mapper.JobMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * 训练提醒（功能文档 15）：每天晚八点扫描打卡记录表——当日未完成打卡的患者生成"训练提醒"通知（站内 + 订阅消息）。
 * 每人每天最多一条（按 接收账号ID + 当日 去重）；推送由 NotifyPushJob 统一处理。
 */
@Slf4j
@Component
public class TrainingRemindJob {

    @Autowired
    private JobMapper jobMapper;
    @Autowired
    private ObjectMapper objectMapper;

    @Scheduled(cron = "${pelvic.job.training-remind-cron:0 0 20 * * ?}")
    public void run() {
        List<Long> patientIds = jobMapper.selectTrainedPatientIds();
        int created = 0;
        for (Long patientId : patientIds) {
            if (jobMapper.countTodayFinishedCheckin(patientId) > 0) {
                continue;
            }
            Long accountId = jobMapper.selectPatientAccountId(patientId);
            if (accountId == null) {
                continue;
            }
            if (jobMapper.countTodayTrainingRemind(accountId) > 0) {
                continue;
            }
            String content = "您今日的训练还未打卡，记得按时完成训练哦";
            jobMapper.insertTrainingRemind(accountId, content, buildTemplateData(content));
            created++;
        }
        log.info("训练提醒生成 patients={} created={}", patientIds.size(), created);
    }

    /** 订阅消息模板数据 JSON（模板字段键 thing1/thing2 为占位，申请模板后按实际字段调整） */
    private String buildTemplateData(String content) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "thing1", Map.of("value", "训练提醒"),
                    "thing2", Map.of("value", content)));
        } catch (Exception e) {
            return null;
        }
    }
}
