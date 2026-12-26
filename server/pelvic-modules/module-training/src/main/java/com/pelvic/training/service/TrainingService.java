package com.pelvic.training.service;

import com.pelvic.common.core.exception.BizException;
import com.pelvic.training.dto.CategoryCreateRequest;
import com.pelvic.training.dto.ContentDetailResponse;
import com.pelvic.training.dto.ContentSaveRequest;
import com.pelvic.training.dto.DayCheckinRow;
import com.pelvic.training.dto.DoctorCategoryListResponse;
import com.pelvic.training.dto.TrainingPlanResponse;
import com.pelvic.training.dto.TrainingStatsResponse;
import com.pelvic.training.entity.TrainingCategory;
import com.pelvic.training.entity.TrainingCheckin;
import com.pelvic.training.entity.TrainingContent;
import com.pelvic.training.mapper.TrainingCategoryMapper;
import com.pelvic.training.mapper.TrainCheckinMapper;
import com.pelvic.training.mapper.TrainContentMapper;
import com.pelvic.training.mapper.TrainingQueryMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 训练打卡（后端实现逻辑-小程序患者端.md 第 12/13 节、医生端第 3/4 节）：
 * 患者端：训练计划（已发布内容）、打卡记录/统计、完整播放打卡；
 * 医生端：分类增删、内容增删改（动作要领由前端拼入 description 整体保存，后端不单独存列）。
 */
@Service
public class TrainingService {

    @Autowired
    private TrainingQueryMapper queryMapper;
    @Autowired
    private TrainingCategoryMapper categoryMapper;
    @Autowired
    private TrainContentMapper contentMapper;
    @Autowired
    private TrainCheckinMapper checkinMapper;

    // ---------- 患者端 ----------

    public Long requirePatientId(Long accountId) {
        Long patientId = queryMapper.selectPatientIdByAccountId(accountId);
        if (patientId == null) {
            throw new BizException(404, "尚未创建患者档案");
        }
        return patientId;
    }

    /** 训练计划：已发布内容按模块/分类分组 */
    public TrainingPlanResponse plan() {
        List<TrainingCategory> categories = categoryMapper.selectAll();
        Map<Long, List<TrainingContent>> contentsByCat = contentMapper.selectPublished().stream()
                .collect(Collectors.groupingBy(TrainingContent::getCategoryId));
        TrainingPlanResponse response = new TrainingPlanResponse();
        List<TrainingPlanResponse.ModuleGroup> modules = new ArrayList<>();
        for (String module : new String[]{"运动训练", "盆底训练"}) {
            TrainingPlanResponse.ModuleGroup group = new TrainingPlanResponse.ModuleGroup();
            group.setModule(module);
            group.setCategories(new ArrayList<>());
            for (TrainingCategory cat : categories) {
                if (!module.equals(cat.getModule())) {
                    continue;
                }
                TrainingPlanResponse.CategoryGroup cg = new TrainingPlanResponse.CategoryGroup();
                cg.setId(cat.getId());
                cg.setName(cat.getName());
                cg.setContents((contentsByCat.getOrDefault(cat.getId(), List.of())).stream().map(c -> {
                    TrainingPlanResponse.ContentBrief brief = new TrainingPlanResponse.ContentBrief();
                    brief.setId(c.getId());
                    brief.setName(c.getName());
                    brief.setForm(c.getForm());
                    brief.setDurationSeconds(c.getDurationSeconds());
                    return brief;
                }).collect(Collectors.toList()));
                group.getCategories().add(cg);
            }
            if (!group.getCategories().isEmpty()) {
                modules.add(group);
            }
        }
        response.setModules(modules);
        return response;
    }

    /** 打卡统计：本月打卡天数/训练次数/连续打卡天数（从今天或昨天起向前连续） */
    public TrainingStatsResponse stats(Long patientId) {
        YearMonth month = YearMonth.now();
        LocalDateTime from = month.atDay(1).atStartOfDay();
        LocalDateTime to = month.plusMonths(1).atDay(1).atStartOfDay();
        TrainingStatsResponse response = new TrainingStatsResponse();
        response.setDays(checkinMapper.countDays(patientId, from, to));
        response.setCount(checkinMapper.countTotal(patientId, from, to));
        response.setStreak(calcStreak(patientId));
        return response;
    }

    private int calcStreak(Long patientId) {
        LocalDateTime from = LocalDate.now().minusDays(60).atStartOfDay();
        Set<String> dates = new HashSet<>(checkinMapper.selectDates(patientId, from, LocalDateTime.now().plusDays(1)));
        LocalDate cursor = LocalDate.now();
        if (!dates.contains(cursor.toString())) {
            cursor = cursor.minusDays(1); // 今天未打卡则从昨天起算
        }
        int streak = 0;
        while (dates.contains(cursor.toString())) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    /** 当月有打卡的日期 */
    public List<String> checkinDates(Long patientId, int year, int month) {
        if (month < 1 || month > 12 || year < 1970 || year > 9999) {
            throw new BizException("年月参数不正确");
        }
        YearMonth ym = YearMonth.of(year, month);
        return checkinMapper.selectDates(patientId, ym.atDay(1).atStartOfDay(),
                ym.plusMonths(1).atDay(1).atStartOfDay());
    }

    /** 当日打卡记录 */
    public List<DayCheckinRow> dayCheckins(Long patientId, String date) {
        LocalDate day = parseDate(date);
        return checkinMapper.selectDayRows(patientId, day.atStartOfDay(), day.plusDays(1).atStartOfDay())
                .stream().map(r -> {
                    DayCheckinRow row = new DayCheckinRow();
                    row.setTime(r.getTime());
                    row.setTitle(r.getTitle());
                    row.setForm(formLabel(r.getForm()) + " · " + durationLabel(r.getDurationSeconds()));
                    row.setTag("已完成");
                    return row;
                }).collect(Collectors.toList());
    }

    /** 打卡（点击【打卡】按钮；今日同一内容已打卡则幂等返回，不重复新增记录） */
    @Transactional(rollbackFor = Exception.class)
    public void reportWatched(Long patientId, Long contentId) {
        TrainingContent content = contentMapper.selectById(contentId);
        if (content == null || !Boolean.TRUE.equals(content.getPublished())) {
            throw new BizException(404, "训练内容不存在或未发布");
        }
        if (checkedToday(patientId, contentId)) {
            return;
        }
        TrainingCheckin checkin = new TrainingCheckin();
        checkin.setPatientId(patientId);
        checkin.setContentId(contentId);
        checkin.setStartTime(LocalDateTime.now());
        checkin.setFinishTime(LocalDateTime.now());
        checkin.setProgress(new BigDecimal("100.00"));
        checkin.setStatus("已完成");
        checkinMapper.insert(checkin);
    }

    // ---------- 医生端 ----------

    public Long requireDoctorId(Long accountId) {
        Long doctorId = queryMapper.selectDoctorIdByAccountId(accountId);
        if (doctorId == null) {
            throw new BizException(403, "当前账号不是医生");
        }
        return doctorId;
    }

    public DoctorCategoryListResponse doctorCategories() {
        List<TrainingCategory> categories = categoryMapper.selectAll();
        Map<Long, List<TrainingContent>> contentsByCat = contentMapper.selectAll().stream()
                .collect(Collectors.groupingBy(TrainingContent::getCategoryId));
        DoctorCategoryListResponse response = new DoctorCategoryListResponse();
        List<DoctorCategoryListResponse.ModuleGroup> modules = new ArrayList<>();
        for (String module : new String[]{"运动训练", "盆底训练"}) {
            DoctorCategoryListResponse.ModuleGroup group = new DoctorCategoryListResponse.ModuleGroup();
            group.setModule(module);
            group.setCategories(new ArrayList<>());
            for (TrainingCategory cat : categories) {
                if (!module.equals(cat.getModule())) {
                    continue;
                }
                DoctorCategoryListResponse.CategoryGroup cg = new DoctorCategoryListResponse.CategoryGroup();
                cg.setId(cat.getId());
                cg.setName(cat.getName());
                cg.setContents((contentsByCat.getOrDefault(cat.getId(), List.of())).stream().map(c -> {
                    DoctorCategoryListResponse.ContentBrief brief = new DoctorCategoryListResponse.ContentBrief();
                    brief.setId(c.getId());
                    brief.setName(c.getName());
                    brief.setForm(c.getForm());
                    brief.setDurationSeconds(c.getDurationSeconds());
                    brief.setPublished(c.getPublished());
                    return brief;
                }).collect(Collectors.toList()));
                group.getCategories().add(cg);
            }
            modules.add(group);
        }
        response.setModules(modules);
        return response;
    }

    @Transactional(rollbackFor = Exception.class)
    public Long createCategory(CategoryCreateRequest request) {
        if (!List.of("运动训练", "盆底训练").contains(request.getModule())) {
            throw new BizException("训练模块不正确");
        }
        TrainingCategory category = new TrainingCategory();
        category.setName(request.getName());
        category.setModule(request.getModule());
        category.setSortNo(0);
        categoryMapper.insert(category);
        return category.getId();
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteCategory(Long categoryId) {
        try {
            contentMapper.deleteByCategoryId(categoryId);
        } catch (DataIntegrityViolationException e) {
            throw new BizException("该分类下存在打卡记录，无法删除");
        }
        categoryMapper.deleteById(categoryId);
    }

    public ContentDetailResponse contentDetail(Long contentId) {
        TrainContentMapper.ContentDetailRow row = contentMapper.selectDetail(contentId);
        if (row == null) {
            throw new BizException(404, "训练内容不存在");
        }
        return toContentDetail(row);
    }

    /** 患者端内容详情（播放页取媒体地址 + 今日是否已打卡；仅已发布可见） */
    public ContentDetailResponse patientContentDetail(Long contentId, Long patientId) {
        TrainContentMapper.ContentDetailRow row = contentMapper.selectDetail(contentId);
        if (row == null || !Boolean.TRUE.equals(row.getPublished())) {
            throw new BizException(404, "训练内容不存在或未发布");
        }
        ContentDetailResponse response = toContentDetail(row);
        response.setCheckedToday(checkedToday(patientId, contentId));
        return response;
    }

    /** 今日是否已打卡该内容（按钮每日刷新） */
    private boolean checkedToday(Long patientId, Long contentId) {
        LocalDate today = LocalDate.now();
        return checkinMapper.countContentCheckins(patientId, contentId,
                today.atStartOfDay(), today.plusDays(1).atStartOfDay()) > 0;
    }

    private ContentDetailResponse toContentDetail(TrainContentMapper.ContentDetailRow row) {
        ContentDetailResponse response = new ContentDetailResponse();
        response.setId(row.getId());
        response.setCategoryId(row.getCategoryId());
        response.setCategoryName(row.getCategoryName());
        response.setName(row.getName());
        response.setForm(row.getForm());
        response.setDurationSeconds(row.getDurationSeconds());
        response.setDescription(row.getDescription());
        response.setUrl(row.getUrl());
        return response;
    }

    @Transactional(rollbackFor = Exception.class)
    public Long createContent(Long doctorId, ContentSaveRequest request) {
        checkForm(request.getForm());
        TrainingContent content = new TrainingContent();
        content.setCategoryId(request.getCategoryId());
        content.setName(request.getName());
        content.setForm(request.getForm());
        content.setDescription(request.getDescription());
        content.setUrl(""); // TODO: 接入 COS 后保存媒体地址（开发方案 3.3，先不执行）
        content.setDurationSeconds(request.getDurationSeconds());
        content.setSortNo(0);
        content.setPublished(true);
        content.setDoctorId(doctorId);
        contentMapper.insert(content);
        return content.getId();
    }

    @Transactional(rollbackFor = Exception.class)
    public void updateContent(Long contentId, ContentSaveRequest request) {
        checkForm(request.getForm());
        TrainingContent content = contentMapper.selectById(contentId);
        if (content == null) {
            throw new BizException(404, "训练内容不存在");
        }
        content.setCategoryId(request.getCategoryId());
        content.setName(request.getName());
        content.setForm(request.getForm());
        content.setDescription(request.getDescription());
        content.setDurationSeconds(request.getDurationSeconds());
        contentMapper.updateById(content);
    }

    @Transactional(rollbackFor = Exception.class)
    public void deleteContent(Long contentId) {
        try {
            contentMapper.deleteById(contentId);
        } catch (DataIntegrityViolationException e) {
            throw new BizException("该内容已有打卡记录，无法删除");
        }
    }

    // ---------- 工具 ----------

    private void checkForm(String form) {
        if (!List.of("视频", "音频", "文本").contains(form)) {
            throw new BizException("训练形式不正确（视频/音频/文本）");
        }
    }

    private String formLabel(String form) {
        return switch (form == null ? "" : form) {
            case "视频" -> "视频";
            case "音频" -> "语音";
            case "文本" -> "图文";
            default -> "训练";
        };
    }

    private String durationLabel(Integer seconds) {
        if (seconds == null || seconds <= 0) {
            return "待定";
        }
        int m = seconds / 60;
        int s = seconds % 60;
        return m > 0 ? m + "分钟" : s + "秒";
    }

    private LocalDate parseDate(String date) {
        try {
            return LocalDate.parse(date);
        } catch (Exception e) {
            throw new BizException("日期格式不正确");
        }
    }
}
