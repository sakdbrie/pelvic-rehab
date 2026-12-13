package com.pelvic.training.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.training.entity.TrainingCategory;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TrainingCategoryMapper extends BaseMapper<TrainingCategory> {

    /** 按训练模块查询分类（排序号升序） */
    @Select("SELECT 分类ID AS id, 父分类ID AS parentId, 分类名称 AS name, 训练模块 AS module, 排序号 AS sortNo "
            + "FROM training_category WHERE 训练模块 = #{module} ORDER BY 排序号, 分类ID")
    List<TrainingCategory> selectByModule(String module);

    @Select("SELECT 分类ID AS id, 父分类ID AS parentId, 分类名称 AS name, 训练模块 AS module, 排序号 AS sortNo "
            + "FROM training_category ORDER BY 排序号, 分类ID")
    List<TrainingCategory> selectAll();
}
