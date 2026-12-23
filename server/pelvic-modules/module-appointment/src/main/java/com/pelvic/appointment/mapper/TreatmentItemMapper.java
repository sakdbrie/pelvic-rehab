package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.TreatmentItem;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TreatmentItemMapper extends BaseMapper<TreatmentItem> {

    @Select("SELECT 项目ID AS id, 分类ID AS categoryId, 项目名称 AS name, 项目分类 AS categoryName, "
            + "项目说明及适应症 AS description, 治疗时长分钟 AS durationMinutes, 预约方式 AS reservationType, "
            + "同时预约人数上限 AS capacity, 是否启用 AS enabled, 更新时间 AS updateTime "
            + "FROM treatment_item WHERE 是否启用 = 1 ORDER BY 项目ID")
    List<TreatmentItem> selectEnabled();

    @Select("SELECT 项目ID AS id, 分类ID AS categoryId, 项目名称 AS name, 项目分类 AS categoryName, "
            + "项目说明及适应症 AS description, 治疗时长分钟 AS durationMinutes, 预约方式 AS reservationType, "
            + "同时预约人数上限 AS capacity, 是否启用 AS enabled, 更新时间 AS updateTime "
            + "FROM treatment_item WHERE 分类ID = #{categoryId} ORDER BY 项目ID")
    List<TreatmentItem> selectByCategory(Long categoryId);

    /** 删除分类连带删除分类下项目（存在预约时外键保护，由服务层捕获转业务提示） */
    @Delete("DELETE FROM treatment_item WHERE 分类ID = #{categoryId}")
    int deleteByCategory(Long categoryId);
}
