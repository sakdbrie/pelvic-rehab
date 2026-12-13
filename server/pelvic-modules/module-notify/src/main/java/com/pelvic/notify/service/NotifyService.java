package com.pelvic.notify.service;

import com.pelvic.notify.dto.MessageRow;
import com.pelvic.notify.dto.UnreadCountResponse;
import com.pelvic.notify.dto.WorkbenchSummaryResponse;
import com.pelvic.notify.entity.Notification;
import com.pelvic.notify.mapper.NotificationMapper;
import com.pelvic.notify.mapper.WorkbenchMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 消息提醒（后端实现逻辑-小程序患者端.md 第 17 节 / 医生端第 12 节）：
 * 只读 notification 表（记录由预约模块写入预约提醒、日记模块的 alert 联动异常提醒，发送由 pelvic-job 处理）。
 */
@Service
public class NotifyService {

    @Autowired
    private NotificationMapper notificationMapper;
    @Autowired
    private WorkbenchMapper workbenchMapper;

    public List<MessageRow> messages(Long accountId) {
        return notificationMapper.selectMessages(accountId).stream().map(this::toRow).collect(Collectors.toList());
    }

    public UnreadCountResponse unreadCount(Long accountId) {
        UnreadCountResponse response = new UnreadCountResponse();
        response.setCount(notificationMapper.countDelivered(accountId));
        return response;
    }

    /** 医生工作台摘要（22 页：医生姓名/科室 + 未读消息数） */
    public WorkbenchSummaryResponse workbenchSummary(Long accountId) {
        WorkbenchSummaryResponse response = new WorkbenchSummaryResponse();
        response.setDoctorName(workbenchMapper.selectDoctorName(accountId));
        response.setDepartment(workbenchMapper.selectDepartmentName(accountId));
        response.setUnread(notificationMapper.countDelivered(accountId));
        return response;
    }

    private MessageRow toRow(Notification n) {
        MessageRow row = new MessageRow();
        row.setId(n.getId());
        row.setContent(n.getContent());
        if (n.getAppointmentId() != null) {
            row.setType("预约提醒");
            row.setTag("到诊提醒");
            row.setTagType("");
        } else if (n.getAlertId() != null) {
            row.setType("异常提醒");
            row.setTag("异常提醒");
            row.setTagType("red");
        } else {
            row.setType("系统通知");
            row.setTag("系统通知");
            row.setTagType("gray");
        }
        return row;
    }
}
