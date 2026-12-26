package com.pelvic.job.schedule;

import com.pelvic.job.config.JobProperties;
import com.pelvic.job.dto.JobNotificationRow;
import com.pelvic.job.mapper.JobMapper;
import com.pelvic.job.service.WechatSubscribeService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * 订阅消息推送扫描（开发方案 3.9）：
 * 每分钟扫 notification 待发送且到点的小程序渠道行 → 按类型选模板/跳转页 → subscribeMessage.send → 回写状态。
 * 站内消息列表不受推送结果影响（失败行同样展示，失败原因落库）。
 */
@Slf4j
@Component
public class NotifyPushJob {

    @Autowired
    private JobMapper jobMapper;
    @Autowired
    private WechatSubscribeService wechatSubscribeService;
    @Autowired
    private JobProperties jobProperties;

    @Scheduled(fixedDelayString = "${pelvic.job.push-interval-ms:60000}")
    public void run() {
        jobMapper.expireStalePending();
        List<JobNotificationRow> rows = jobMapper.selectDuePush();
        int sent = 0;
        for (JobNotificationRow row : rows) {
            String templateId = row.getAppointmentId() != null
                    ? jobProperties.getTemplates().get("appointment")
                    : row.getAlertId() != null
                            ? jobProperties.getTemplates().get("alert")
                            : jobProperties.getTemplates().get("training");
            String page = row.getAppointmentId() != null
                    ? "pages/appointment/appointment?tab=mine"
                    : row.getAlertId() != null
                            ? "pages/messages/messages"
                            : "pages/training-checkin/training-checkin";
            try {
                String openid = jobMapper.selectOpenid(row.getReceiverAccountId());
                WechatSubscribeService.SendResult result =
                        wechatSubscribeService.send(openid, templateId, row.getTemplateData(), page);
                if (result.ok()) {
                    jobMapper.updatePushResult(row.getId(), "已发送", null);
                    sent++;
                } else {
                    jobMapper.updatePushResult(row.getId(), "失败", result.message());
                }
            } catch (Exception e) {
                log.error("订阅消息推送异常 notification={}", row.getId(), e);
                jobMapper.updatePushResult(row.getId(), "失败", "推送异常：" + e.getMessage());
            }
        }
        if (sent > 0 || !rows.isEmpty()) {
            log.info("订阅消息推送扫描 due={} sent={}", rows.size(), sent);
        }
    }
}
