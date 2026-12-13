package com.pelvic.appointment.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.appointment.entity.TreatmentItemCategory;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TreatmentItemCategoryMapper extends BaseMapper<TreatmentItemCategory> {

    @Select("SELECT 分类ID AS id, 分类名称 AS name, 排序号 AS sortNo, 是否启用 AS enabled "
            + "FROM treatment_item_category WHERE 是否启用 = 1 ORDER BY 排序号, 分类ID")
    List<TreatmentItemCategory> selectEnabled();
}
