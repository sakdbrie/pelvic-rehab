package com.pelvic.diary.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** 预警规则 */
@Data
@TableName("alert_rule")
public class AlertRule {

    @TableId(value = "预警规则ID", type = IdType.AUTO)
    private Long id;

    @TableField("规则名称")
    private String ruleName;

    /** 单次排尿量 / 单次漏尿量 / 饮水量 / 导尿量 / 残余尿量 / 排便次数 */
    @TableField("指标类型")
    private String metricType;

    /** > / >= / < / <= / = */
    @TableField("比较条件")
    private String comparator;

    @TableField("阈值")
    private BigDecimal threshold;

    @TableField("统计窗口分钟")
    private Integer windowMinutes;

    /** 提示 / 警告 / 高危 */
    @TableField("预警级别")
    private String level;

    @TableField("是否启用")
    private Boolean enabled;

    @TableField("更新时间")
    private LocalDateTime updateTime;

    /** 第二指标类型（复合条件：导尿间隔分档） */
    @TableField("指标类型2")
    private String metricType2;

    /** 第二比较条件 */
    @TableField("比较条件2")
    private String comparator2;

    /** 第二阈值 */
    @TableField("阈值2")
    private BigDecimal threshold2;

    /** 超时小时：非空=超时扫描型规则（由 pelvic-job 扫描评估），空=事件触发型 */
    @TableField("超时小时")
    private BigDecimal timeoutHours;
}
