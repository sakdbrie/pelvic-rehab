package com.pelvic.diary.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

/** 跨表辅助查询 */
@Mapper
public interface DiaryQueryMapper {

    /** 当前登录账号对应的患者ID（404 语义由调用方处理） */
    @Select("SELECT 患者ID FROM patient WHERE 账号ID = #{accountId} LIMIT 1")
    Long selectPatientIdByAccountId(Long accountId);

    /** 异常预警触发 → 患者"异常提醒"通知（开发方案 3.9 预警闭环） */
    @Insert("INSERT INTO notification (接收账号ID, 预警ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "SELECT p.账号ID, #{alertId}, '小程序', #{content}, '待发送', NOW(), #{templateData} "
            + "FROM patient p WHERE p.患者ID = #{patientId}")
    int insertAlertNotification(Long patientId, Long alertId, String content, String templateData);

    /** 异常预警触发 → 全体医生站内通知（暂无患者-医生绑定表，绑定上线后改精确推送） */
    @Insert("INSERT INTO notification (接收账号ID, 预警ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "SELECT d.账号ID, #{alertId}, '小程序', #{content}, '待发送', NOW(), #{templateData} "
            + "FROM doctor d WHERE d.账号ID IS NOT NULL")
    int insertAlertDoctorNotifications(Long alertId, String content, String templateData);
}
