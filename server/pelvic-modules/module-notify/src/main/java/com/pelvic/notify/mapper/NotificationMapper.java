package com.pelvic.notify.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.notify.entity.Notification;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface NotificationMapper extends BaseMapper<Notification> {

    String COLS = "通知ID AS id, 接收账号ID AS receiverAccountId, 预约ID AS appointmentId, 预警ID AS alertId, "
            + "通知渠道 AS channel, 通知内容 AS content, 发送状态 AS sendStatus, "
            + "计划发送时间 AS planTime, 实际发送时间 AS sentTime ";

    /** 到期消息列表（除已取消外，含推送失败行——站内展示不受订阅消息推送结果影响；倒序） */
    @Select("SELECT " + COLS + "FROM notification "
            + "WHERE 接收账号ID = #{accountId} AND 发送状态 <> '已取消' AND 计划发送时间 <= NOW() "
            + "ORDER BY 计划发送时间 DESC LIMIT 50")
    List<Notification> selectMessages(Long accountId);

    /** 单条消息详情（仅本人可见，口径与列表一致：未取消且已到期） */
    @Select("SELECT " + COLS + "FROM notification "
            + "WHERE 通知ID = #{id} AND 接收账号ID = #{accountId} AND 发送状态 <> '已取消' AND 计划发送时间 <= NOW()")
    Notification selectMessageDetail(@Param("id") Long id, @Param("accountId") Long accountId);

    /**
     * 未读数近似值：notification 表无"已读"列，
     * TODO: 待新增已读状态列/已读表后改为精确计数（开发方案 3.10 第 5 批）
     */
    @Select("SELECT COUNT(1) FROM notification WHERE 接收账号ID = #{accountId} AND 发送状态 = '已发送'")
    long countDelivered(Long accountId);
}
