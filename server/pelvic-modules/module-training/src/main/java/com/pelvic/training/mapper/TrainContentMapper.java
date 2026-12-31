package com.pelvic.training.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.training.entity.TrainingContent;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TrainContentMapper extends BaseMapper<TrainingContent> {

    String COLS = "内容ID AS id, 分类ID AS categoryId, 内容名称 AS name, 内容形式 AS form, "
            + "内容说明 AS description, 内容地址 AS url, 时长秒 AS durationSeconds, "
            + "排序号 AS sortNo, 是否发布 AS published, 创建医生ID AS doctorId ";

    /** 已发布内容（患者端训练计划） */
    @Select("SELECT " + COLS + "FROM training_content WHERE 是否发布 = 1 ORDER BY 排序号, 内容ID")
    List<TrainingContent> selectPublished();

    /** 全部内容（医生端管理，含未发布） */
    @Select("SELECT " + COLS + "FROM training_content ORDER BY 排序号, 内容ID")
    List<TrainingContent> selectAll();

    /** 分类下的内容（医生端删除分类前查询，用于清理本地上传的视频文件） */
    @Select("SELECT " + COLS + "FROM training_content WHERE 分类ID = #{categoryId}")
    List<TrainingContent> selectByCategoryId(Long categoryId);

    /** 内容详情（含分类名称，编辑回显） */
    @Select("SELECT c.内容ID AS id, c.分类ID AS categoryId, c.内容名称 AS name, c.内容形式 AS form, "
            + "c.内容说明 AS description, c.内容地址 AS url, c.时长秒 AS durationSeconds, "
            + "c.排序号 AS sortNo, c.是否发布 AS published, c.创建医生ID AS doctorId, cat.分类名称 AS categoryName "
            + "FROM training_content c JOIN training_category cat ON cat.分类ID = c.分类ID WHERE c.内容ID = #{contentId}")
    ContentDetailRow selectDetail(Long contentId);

    /** 查询行（关联分类名称） */
    class ContentDetailRow {
        private Long id;
        private Long categoryId;
        private String categoryName;
        private String name;
        private String form;
        private String description;
        private String url;
        private Integer durationSeconds;
        private Boolean published;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getCategoryId() { return categoryId; }
        public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
        public String getCategoryName() { return categoryName; }
        public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getForm() { return form; }
        public void setForm(String form) { this.form = form; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getUrl() { return url; }
        public void setUrl(String url) { this.url = url; }
        public Integer getDurationSeconds() { return durationSeconds; }
        public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
        public Boolean getPublished() { return published; }
        public void setPublished(Boolean published) { this.published = published; }
    }

    /** 删除分类下的内容（医生端删除分类前调用） */
    @org.apache.ibatis.annotations.Delete("DELETE FROM training_content WHERE 分类ID = #{categoryId}")
    int deleteByCategoryId(Long categoryId);
}
