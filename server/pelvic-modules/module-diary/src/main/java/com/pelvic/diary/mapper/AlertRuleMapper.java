package com.pelvic.diary.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.diary.entity.AlertRule;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface AlertRuleMapper extends BaseMapper<AlertRule> {

    @Select("SELECT 预警规则ID AS id, 规则名称 AS ruleName, 指标类型 AS metricType, 比较条件 AS comparator, "
            + "阈值 AS threshold, 统计窗口分钟 AS windowMinutes, 预警级别 AS level, 是否启用 AS enabled, 更新时间 AS updateTime, "
            + "指标类型2 AS metricType2, 比较条件2 AS comparator2, 阈值2 AS threshold2, 超时小时 AS timeoutHours "
            + "FROM alert_rule WHERE 是否启用 = 1")
    List<AlertRule> selectEnabled();
}
