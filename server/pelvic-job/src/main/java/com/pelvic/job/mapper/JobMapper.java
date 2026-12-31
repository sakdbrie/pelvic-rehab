package com.pelvic.job.mapper;

import com.pelvic.job.dto.BucketRuleRow;
import com.pelvic.job.dto.CatheterRow;
import com.pelvic.job.dto.JobNotificationRow;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDateTime;
import java.util.List;

/** pelvic-job 跨表查询/写入（与业务模块约定一致：跨模块一律 raw SQL，不建模块间依赖） */
@Mapper
public interface JobMapper {

    // ---------- 订阅消息推送 ----------

    /** 到期待推送通知（24 小时窗口内；更早的由 expireStalePending 兜底标记失败） */
    @Select("SELECT 通知ID AS id, 接收账号ID AS receiverAccountId, 预约ID AS appointmentId, 预警ID AS alertId, "
            + "通知渠道 AS channel, 通知内容 AS content, 发送状态 AS sendStatus, 计划发送时间 AS planTime, 模板数据 AS templateData "
            + "FROM notification WHERE 发送状态 = '待发送' AND 通知渠道 = '小程序' AND 计划发送时间 <= NOW() "
            + "AND 计划发送时间 >= DATE_SUB(NOW(), INTERVAL 24 HOUR) ORDER BY 计划发送时间 LIMIT 100")
    List<JobNotificationRow> selectDuePush();

    @Update("UPDATE notification SET 发送状态 = #{status}, 失败原因 = #{failReason}, 实际发送时间 = NOW() WHERE 通知ID = #{id}")
    int updatePushResult(Long id, String status, String failReason);

    /** 超过 24 小时仍未推送的待发送行兜底标记失败（如模板未配置、服务未运行），避免永久重试 */
    @Update("UPDATE notification SET 发送状态 = '失败', 失败原因 = '超时未推送（订阅消息模板未配置或服务未运行）' "
            + "WHERE 发送状态 = '待发送' AND 通知渠道 = '小程序' AND 计划发送时间 < DATE_SUB(NOW(), INTERVAL 24 HOUR)")
    int expireStalePending();

    @Select("SELECT openid密文 FROM account_identity WHERE 账号ID = #{accountId} "
            + "AND 绑定状态 = '有效' ORDER BY 验证时间 DESC LIMIT 1")
    String selectOpenid(Long accountId);

    // ---------- 日志定期清理（保留策略见 LogCleanupJob） ----------

    @Delete("DELETE FROM sys_error_log WHERE 错误时间 < #{cutoff} LIMIT #{batch}")
    int deleteErrorLogsBefore(@Param("cutoff") LocalDateTime cutoff, @Param("batch") int batch);

    @Delete("DELETE FROM sys_operate_log WHERE 操作类型 = 'VIEW' AND 操作时间 < #{cutoff} LIMIT #{batch}")
    int deleteViewOperateLogsBefore(@Param("cutoff") LocalDateTime cutoff, @Param("batch") int batch);

    @Delete("DELETE FROM sys_operate_log WHERE 操作类型 <> 'VIEW' AND 操作时间 < #{cutoff} LIMIT #{batch}")
    int deleteWriteOperateLogsBefore(@Param("cutoff") LocalDateTime cutoff, @Param("batch") int batch);

    @Delete("DELETE FROM sys_login_log WHERE 登录时间 < #{cutoff} LIMIT #{batch}")
    int deleteLoginLogsBefore(@Param("cutoff") LocalDateTime cutoff, @Param("batch") int batch);

    // ---------- 训练提醒（功能文档 15：每晚八点，当日未打卡则提醒） ----------

    /** 曾打过卡的患者（打卡记录表出现过即属训练用户） */
    @Select("SELECT DISTINCT 患者ID FROM training_checkin")
    List<Long> selectTrainedPatientIds();

    @Select("SELECT COUNT(1) FROM training_checkin WHERE 患者ID = #{patientId} AND 打卡状态 = '已完成' "
            + "AND 完成时间 >= CURDATE() AND 完成时间 < CURDATE() + INTERVAL 1 DAY")
    int countTodayFinishedCheckin(Long patientId);

    @Select("SELECT 账号ID FROM patient WHERE 患者ID = #{patientId} LIMIT 1")
    Long selectPatientAccountId(Long patientId);

    /** 当日已生成训练提醒（预约ID/预警ID 均为空即训练提醒） */
    @Select("SELECT COUNT(1) FROM notification WHERE 接收账号ID = #{accountId} AND 预约ID IS NULL AND 预警ID IS NULL "
            + "AND 计划发送时间 >= CURDATE() AND 计划发送时间 < CURDATE() + INTERVAL 1 DAY")
    int countTodayTrainingRemind(Long accountId);

    @Insert("INSERT INTO notification (接收账号ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "VALUES (#{accountId}, '小程序', #{content}, '待发送', NOW(), #{templateData})")
    int insertTrainingRemind(Long accountId, String content, String templateData);

    // ---------- 导尿超时预警（间歇导尿预警值.doc：分档 + 超时扫描） ----------

    @Select("SELECT 预警规则ID AS id, 规则名称 AS ruleName, 指标类型 AS metricType, 比较条件 AS comparator, 阈值 AS threshold, "
            + "指标类型2 AS metricType2, 比较条件2 AS comparator2, 阈值2 AS threshold2, 超时小时 AS timeoutHours, 预警级别 AS level "
            + "FROM alert_rule WHERE 是否启用 = 1 AND 超时小时 IS NOT NULL")
    List<BucketRuleRow> selectBucketRules();

    @Select("SELECT DISTINCT 患者ID FROM urination_record WHERE 记录类型 = '间歇导尿' AND 删除时间 IS NULL")
    List<Long> selectCatheterPatientIds();

    @Select("SELECT 排尿记录ID AS id, 发生时间 AS occurTime, 残余尿量ml AS residualMl FROM urination_record "
            + "WHERE 患者ID = #{patientId} AND 记录类型 = '间歇导尿' AND 删除时间 IS NULL "
            + "ORDER BY 发生时间 DESC LIMIT 1")
    CatheterRow selectLatestCatheter(Long patientId);

    /** 最近一次导尿之前的自主排尿量（分档第一条件） */
    @Select("SELECT 自主排尿量ml FROM urination_record WHERE 患者ID = #{patientId} AND 自主排尿量ml > 0 "
            + "AND 删除时间 IS NULL AND 发生时间 <= #{at} ORDER BY 发生时间 DESC LIMIT 1")
    Integer selectLatestSelfVoidMl(Long patientId, LocalDateTime at);

    /** 同一患者同一规则已有未闭环预警则不再重复触发 */
    @Select("SELECT COUNT(1) FROM alert WHERE 患者ID = #{patientId} AND 预警规则ID = #{ruleId} AND 处理状态 IN ('待处理','处理中')")
    int countOpenAlert(Long patientId, Long ruleId);

    @Insert("INSERT INTO notification (接收账号ID, 预警ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "SELECT p.账号ID, #{alertId}, '小程序', #{content}, '待发送', NOW(), #{templateData} "
            + "FROM patient p WHERE p.患者ID = #{patientId}")
    int insertAlertPatientNotification(Long patientId, Long alertId, String content, String templateData);

    @Insert("INSERT INTO notification (接收账号ID, 预警ID, 通知渠道, 通知内容, 发送状态, 计划发送时间, 模板数据) "
            + "SELECT d.账号ID, #{alertId}, '小程序', #{content}, '待发送', NOW(), #{templateData} "
            + "FROM doctor d WHERE d.账号ID IS NOT NULL")
    int insertAlertDoctorNotifications(Long alertId, String content, String templateData);
}
