package com.pelvic.patient.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.util.AesEncryptor;
import com.pelvic.common.web.audit.OperateLogActionOverride;
import com.pelvic.patient.dto.BasicInfoRequest;
import com.pelvic.patient.dto.MedicalHistoryRequest;
import com.pelvic.patient.dto.MedicalHistoryResponse;
import com.pelvic.patient.dto.PersonalInfoRequest;
import com.pelvic.patient.dto.PregnancyRequest;
import com.pelvic.patient.dto.PregnancyResponse;
import com.pelvic.patient.dto.ProfileResponse;
import com.pelvic.patient.entity.MenstrualHistory;
import com.pelvic.patient.entity.ObstetricHistory;
import com.pelvic.patient.entity.Patient;
import com.pelvic.patient.entity.PatientConditions;
import com.pelvic.patient.entity.PatientHealthProfile;
import com.pelvic.patient.entity.Pregnancy;
import com.pelvic.patient.entity.SurgeryHistory;
import com.pelvic.patient.mapper.MenstrualHistoryMapper;
import com.pelvic.patient.mapper.ObstetricHistoryMapper;
import com.pelvic.patient.mapper.PatientConditionsMapper;
import com.pelvic.patient.mapper.PatientHealthProfileMapper;
import com.pelvic.patient.mapper.PatientMapper;
import com.pelvic.patient.mapper.PregnancyMapper;
import com.pelvic.patient.mapper.SurgeryHistoryMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * 患者端档案（后端实现逻辑-小程序患者端.md 第 3、18~21 节）：
 * 02 新增患者档案；GET 档案；17/18/19 修改基本信息/病史/孕产情况（字段以数据库为准）。
 */
@Service
public class ProfileService {

    @Autowired
    private PatientMapper patientMapper;
    @Autowired
    private PatientHealthProfileMapper healthProfileMapper;
    @Autowired
    private MenstrualHistoryMapper menstrualMapper;
    @Autowired
    private ObstetricHistoryMapper obstetricMapper;
    @Autowired
    private PregnancyMapper pregnancyMapper;
    @Autowired
    private PatientConditionsMapper conditionsMapper;
    @Autowired
    private SurgeryHistoryMapper surgeryHistoryMapper;
    @Autowired
    private AesEncryptor aesEncryptor;

    public Patient requirePatient(Long accountId) {
        Patient patient = patientMapper.selectByAccountId(accountId);
        if (patient == null) {
            throw new BizException(404, "尚未创建患者档案");
        }
        return patient;
    }

    /** GET 档案（16 个人中心 / 03 首页问候语） */
    public ProfileResponse get(Long accountId) {
        Patient patient = requirePatient(accountId);
        PatientHealthProfile profile = healthProfileMapper.selectByPatientId(patient.getId());
        ProfileResponse response = new ProfileResponse();
        response.setPatientId(patient.getId());
        response.setName(patient.getName());
        response.setGender(patient.getGender());
        response.setBirthYearMonth(yearMonthOf(patient.getBirthday()));
        response.setBirthday(patient.getBirthday());
        response.setAge(ageOf(patient.getBirthday()));
        response.setHeightCm(patient.getHeightCm());
        response.setWeightKg(patient.getWeightKg());
        response.setHospitalNo(patient.getHospitalNo());
        response.setMarriage(patient.getMarriage());
        response.setEducation(patient.getEducation());
        response.setJob(patient.getJob());
        String phoneCipher = patientMapper.selectPhoneCipherByAccountId(accountId);
        response.setPhoneMask(maskPhone(phoneCipher));
        response.setPhoneFull(fullPhone(phoneCipher));
        if (profile != null) {
            response.setExerciseHistory(profile.getExerciseHistory());
            response.setSitHours(profile.getSedentaryHoursPerDay());
            response.setStandHours(profile.getStandingHoursPerDay());
            response.setDrinkCount(profile.getAlcoholMlPerDay());
            response.setSmokeCount(profile.getSmokingPerDay());
            response.setTeaCoffeeCount(profile.getTeaCoffeeMlPerDay());
        }
        response.setMedicalHistory(buildMedicalHistory(patient.getId(), profile));
        response.setPregnancy(buildPregnancy(patient.getId()));
        return response;
    }

    /**
     * 02 保存（2026-12-20 改造，02-03/02-04 转正，PLAN 决策 8）：
     * 已建档不再拒绝 → 更新 patient/patient_health_profile（修改该账户记录、不新增账号）；
     * 账号无手机号 → 400「请先完成手机号绑定」（落库只发生在 bind 接口，本接口不落未验证手机号）。
     * 操作日志按实际行为：新档案 CREATE、已建档 UPDATE（OperateLogActionOverride 覆盖注解默认值）。
     */
    @Transactional(rollbackFor = Exception.class)
    public void savePersonalInfo(Long accountId, PersonalInfoRequest request) {
        if (patientMapper.selectPhoneCipherByAccountId(accountId) == null) {
            throw new BizException("请先完成手机号绑定");
        }
        Patient patient = patientMapper.selectByAccountId(accountId);
        boolean created = patient == null;
        if (patient == null) {
            patient = new Patient();
            patient.setAccountId(accountId);
            patient.setPatientNo(generatePatientNo());
        }
        patient.setName(request.getName().trim());
        patient.setGender(request.getGender());
        patient.setBirthday(normalizeBirthday(request.getBirthday()));
        patient.setHeightCm(request.getHeight());
        patient.setWeightKg(request.getWeight());
        patient.setHospitalNo(request.getHospitalNo());
        patient.setMarriage(request.getMarriage());
        patient.setEducation(request.getEducation());
        patient.setJob(request.getJob());
        if (created) {
            patientMapper.insert(patient);
            PatientHealthProfile profile = new PatientHealthProfile();
            profile.setId(patient.getId());
            profile.setPatientId(patient.getId());
            profile.setExerciseHistory(request.getExercise());
            healthProfileMapper.insert(profile);
        } else {
            patientMapper.updateById(patient);
            PatientHealthProfile profile = requireHealthProfile(patient.getId());
            profile.setExerciseHistory(request.getExercise());
            healthProfileMapper.updateById(profile);
        }
        OperateLogActionOverride.set(created ? "CREATE" : "UPDATE");
    }

    /** 17 基本信息：更新患者表 + 健康档案生活习惯 */
    @Transactional(rollbackFor = Exception.class)
    public void saveBasic(Long accountId, BasicInfoRequest request) {
        Patient patient = requirePatient(accountId);
        if (request.getName() != null) {
            patient.setName(request.getName().trim());
        }
        patient.setGender(request.getGender() == null ? patient.getGender() : request.getGender());
        if (request.getBirthday() != null && !request.getBirthday().isBlank()) {
            patient.setBirthday(normalizeBirthday(request.getBirthday()));
        }
        patient.setHeightCm(request.getHeight());
        patient.setWeightKg(request.getWeight());
        patient.setMarriage(request.getMarriage());
        patient.setEducation(request.getEducation());
        patient.setJob(request.getJob());
        patientMapper.updateById(patient);

        PatientHealthProfile profile = requireHealthProfile(patient.getId());
        profile.setExerciseHistory(request.getExercise());
        profile.setSedentaryHoursPerDay(request.getSitHours());
        profile.setStandingHoursPerDay(request.getStandHours());
        // 生活习惯单位：久坐/久站 h/天、抽烟 支/天、喝酒/茶咖啡 ml/天，按数值直接存入对应列
        profile.setAlcoholMlPerDay(request.getDrinkCount());
        profile.setSmokingPerDay(request.getSmokeCount());
        profile.setTeaCoffeeMlPerDay(request.getTeaCoffeeCount());
        healthProfileMapper.updateById(profile);
    }

    /** 18 病史：月经史 + 健康档案（二便/性生活/冶游史）+ 病史条目（既往疾病/女性性功能障碍）+ 手术史明细 */
    @Transactional(rollbackFor = Exception.class)
    public void saveMedicalHistory(Long accountId, MedicalHistoryRequest request) {
        Patient patient = requirePatient(accountId);
        MenstrualHistory menstrual = menstrualMapper.selectByPatientId(patient.getId());
        if (menstrual == null) {
            menstrual = new MenstrualHistory();
            menstrual.setPatientId(patient.getId());
        }
        menstrual.setMenopause("是".equals(request.getMenopause()));
        menstrual.setCycleDays(request.getCycleDays());
        menstrual.setMenstruationDays(request.getMenstruationDays());
        menstrual.setDysmenorrheaExists("有".equals(request.getDysmenorrhea()));
        menstrual.setMenopauseAge(request.getMenopauseAge());
        menstrual.setLastMenstrualYearMonth(request.getLastMenstrualYearMonth());
        if (menstrual.getId() == null) {
            menstrualMapper.insert(menstrual);
        } else {
            menstrualMapper.updateById(menstrual);
        }

        PatientHealthProfile profile = requireHealthProfile(patient.getId());
        profile.setStool(request.getStool());
        profile.setUrine(request.getUrine());
        if ("次".equals(request.getSexFreqUnit())) {
            profile.setSexFrequencyWeekly(request.getSexFreq());
            profile.setSexFrequencyMonthly(null);
        } else {
            profile.setSexFrequencyMonthly(request.getSexFreq());
            profile.setSexFrequencyWeekly(null);
        }
        profile.setPromiscuityHistory("有".equals(request.getPromiscuity()));
        healthProfileMapper.updateById(profile);

        saveConditions(patient.getId(), request);
        saveSurgeries(patient.getId(), request);
    }

    /** 病史条目（patient_conditions）：女性性功能障碍（ICD-11 多选 + 其他）与既往史（多选 + 其他） */
    private void saveConditions(Long patientId, MedicalHistoryRequest request) {
        conditionsMapper.delete(new LambdaQueryWrapper<PatientConditions>()
                .eq(PatientConditions::getPatientId, patientId)
                .eq(PatientConditions::getCategory, "女性性功能障碍"));
        if (request.getIcd11Items() != null) {
            for (String item : request.getIcd11Items()) {
                if (item != null && !item.isBlank()) {
                    insertCondition(patientId, "女性性功能障碍", item.trim(), null);
                }
            }
        }
        if (request.getIcd11Other() != null && !request.getIcd11Other().isBlank()) {
            insertCondition(patientId, "女性性功能障碍", "其他：" + request.getIcd11Other().trim(), null);
        }

        conditionsMapper.delete(new LambdaQueryWrapper<PatientConditions>()
                .eq(PatientConditions::getPatientId, patientId)
                .eq(PatientConditions::getCategory, "男性性功能障碍"));
        if (request.getMaleDysfunctionItems() != null) {
            for (String item : request.getMaleDysfunctionItems()) {
                if (item != null && !item.isBlank()) {
                    insertCondition(patientId, "男性性功能障碍", item.trim(), null);
                }
            }
        }
        if (request.getMaleDysfunctionOther() != null && !request.getMaleDysfunctionOther().isBlank()) {
            insertCondition(patientId, "男性性功能障碍", "其他：" + request.getMaleDysfunctionOther().trim(), null);
        }

        conditionsMapper.delete(new LambdaQueryWrapper<PatientConditions>()
                .eq(PatientConditions::getPatientId, patientId)
                .in(PatientConditions::getCategory, "既往疾病", "其他"));
        if (request.getPastHistoryItems() != null) {
            for (String item : request.getPastHistoryItems()) {
                if (item != null && !item.isBlank()) {
                    insertCondition(patientId, "既往疾病", item.trim(), null);
                }
            }
        }
        if (request.getPastHistoryOther() != null && !request.getPastHistoryOther().isBlank()) {
            insertCondition(patientId, "其他", request.getPastHistoryOther().trim(), null);
        }
    }

    private void insertCondition(Long patientId, String category, String itemName, String icd11Code) {
        PatientConditions condition = new PatientConditions();
        condition.setPatientId(patientId);
        condition.setCategory(category);
        condition.setItemName(itemName);
        condition.setIcd11Code(icd11Code);
        conditionsMapper.insert(condition);
    }

    /** 手术史明细（surgery_history）：腔镜/盆底/其他三项各自「无/有 + 手术年月」，旧记录软删后按本次填写重建 */
    private void saveSurgeries(Long patientId, MedicalHistoryRequest request) {
        surgeryHistoryMapper.update(null, new LambdaUpdateWrapper<SurgeryHistory>()
                .eq(SurgeryHistory::getPatientId, patientId)
                .eq(SurgeryHistory::getDeleted, 0)
                .set(SurgeryHistory::getDeleted, 1));
        if ("有".equals(request.getLapSurgery())) {
            insertSurgery(patientId, "腹腔镜手术", "腹腔镜手术", normalizeMonth(request.getLapSurgeryDate()));
        }
        if ("有".equals(request.getPfdSurgery())) {
            insertSurgery(patientId, "盆底手术", "盆底手术", normalizeMonth(request.getPfdSurgeryDate()));
        }
        if ("有".equals(request.getOtherSurgery())) {
            insertSurgery(patientId, "其他", "其他手术", normalizeMonth(request.getOtherSurgeryDate()));
        }
        // 男性手术史三项（surgery_history.手术类别 已含对应枚举）
        if ("有".equals(request.getProstateSurgery())) {
            insertSurgery(patientId, "前列腺手术", "前列腺手术", normalizeMonth(request.getProstateSurgeryDate()));
        }
        if ("有".equals(request.getVasectomySurgery())) {
            insertSurgery(patientId, "输精管结扎", "输精管结扎", normalizeMonth(request.getVasectomySurgeryDate()));
        }
        if ("有".equals(request.getRectalCancerSurgery())) {
            insertSurgery(patientId, "直肠癌手术", "直肠癌手术", normalizeMonth(request.getRectalCancerSurgeryDate()));
        }
    }

    private void insertSurgery(Long patientId, String category, String name, String yearMonth) {
        SurgeryHistory surgery = new SurgeryHistory();
        surgery.setPatientId(patientId);
        surgery.setSurgeryCategory(category);
        surgery.setSurgeryName(name);
        surgery.setSurgeryYearMonth(yearMonth);
        surgery.setDeleted(0);
        surgeryHistoryMapper.insert(surgery);
    }

    /** 手术年月：仅接受 YYYY-MM，非法或空返回 null */
    private String normalizeMonth(String value) {
        if (value == null) {
            return null;
        }
        String v = value.trim();
        return v.matches("^\\d{4}-(0[1-9]|1[0-2])$") ? v : null;
    }

    /** 19 孕产情况：孕产史摘要 + 妊娠记录（妊娠序号=1 最新一次） */
    @Transactional(rollbackFor = Exception.class)
    public void savePregnancy(Long accountId, PregnancyRequest request) {
        Patient patient = requirePatient(accountId);
        ObstetricHistory obstetric = obstetricMapper.selectByPatientId(patient.getId());
        if (obstetric == null) {
            obstetric = new ObstetricHistory();
            obstetric.setPatientId(patient.getId());
        }
        obstetric.setPregnancyCount(request.getPregnant());
        obstetric.setDeliveryCount(request.getDelivery());
        obstetric.setAbortionCount(request.getAbort());
        if (obstetric.getId() == null) {
            obstetricMapper.insert(obstetric);
        } else {
            obstetricMapper.updateById(obstetric);
        }

        Pregnancy pregnancy = pregnancyMapper.selectByPatientAndNo(patient.getId(), 1);
        if (pregnancy == null) {
            pregnancy = new Pregnancy();
            pregnancy.setPatientId(patient.getId());
            pregnancy.setPregnancyNo(1);
        }
        pregnancy.setDeliveryDate(parseDate(request.getDeliveryDate()));
        pregnancy.setDeliveryMethod(request.getDeliveryMode());
        pregnancy.setPerineumCondition("会阴侧切术".equals(request.getNaturalType()) ? "会阴侧切" : request.getNaturalType());
        pregnancy.setPainlessDelivery("是".equals(request.getPainless()));
        pregnancy.setCephalicDelivery("是".equals(request.getHeadDelivery()));
        pregnancy.setBabyBirthWeightKg(request.getBirthWeight());
        pregnancy.setDeliveryAssist(request.getMidwifery());
        pregnancy.setPreWeightKg(request.getPreWeight());
        pregnancy.setPrenatalWeightKg(request.getPreBirthWeight());
        pregnancy.setWeightGainKg(request.getGainWeight());
        pregnancy.setSleepPosition(request.getSleep());
        pregnancy.setIncontinence("有".equals(request.getIncontinence()));
        pregnancy.setStool(request.getStool());
        pregnancy.setBloodPressure(request.getBp());
        pregnancy.setBloodSugar(request.getBg());
        pregnancy.setThyroidFunction(request.getThyroid());
        // TODO: VAS 精确值待采集表确认，暂按"有=5、无=0"落库
        pregnancy.setBackPainVas(vas(request.getLowBack()));
        pregnancy.setPubicPainVas(vas(request.getPubis()));
        pregnancy.setLowerLimbPainVas(vas(request.getLeg()));
        pregnancy.setReactionLevel(request.getMorning());
        pregnancy.setPerinealItching("有".equals(request.getItch()));
        pregnancy.setDiet(request.getDiet());
        pregnancy.setSexLife("有".equals(request.getSex()));
        if (pregnancy.getId() == null) {
            pregnancyMapper.insert(pregnancy);
        } else {
            pregnancyMapper.updateById(pregnancy);
        }
    }

    // ---------- 工具 ----------

    private PatientHealthProfile requireHealthProfile(Long patientId) {
        PatientHealthProfile profile = healthProfileMapper.selectByPatientId(patientId);
        if (profile == null) {
            profile = new PatientHealthProfile();
            profile.setId(patientId);
            profile.setPatientId(patientId);
            healthProfileMapper.insert(profile);
        }
        return profile;
    }

    /** 18 病史回填：月经史 + 健康档案二便/性生活 + 病史条目/手术史明细推导的手术史、既往史、ICD-11（无任何记录返回 null） */
    private MedicalHistoryResponse buildMedicalHistory(Long patientId, PatientHealthProfile profile) {
        MenstrualHistory menstrual = menstrualMapper.selectByPatientId(patientId);
        List<PatientConditions> conditions = conditionsMapper.selectList(new LambdaQueryWrapper<PatientConditions>()
                .eq(PatientConditions::getPatientId, patientId)
                .orderByAsc(PatientConditions::getId));
        List<SurgeryHistory> surgeries = surgeryHistoryMapper.selectList(new LambdaQueryWrapper<SurgeryHistory>()
                .eq(SurgeryHistory::getPatientId, patientId)
                .eq(SurgeryHistory::getDeleted, 0));
        if (menstrual == null && profile == null && conditions.isEmpty() && surgeries.isEmpty()) {
            return null;
        }
        MedicalHistoryResponse response = new MedicalHistoryResponse();
        if (menstrual != null) {
            if (menstrual.getMenopause() != null) {
                response.setMenopause(menstrual.getMenopause() ? "是" : "否");
            }
            response.setCycleDays(menstrual.getCycleDays());
            response.setMenstruationDays(menstrual.getMenstruationDays());
            if (menstrual.getDysmenorrheaExists() != null) {
                response.setDysmenorrhea(menstrual.getDysmenorrheaExists() ? "有" : "无");
            }
            response.setMenopauseAge(menstrual.getMenopauseAge());
            response.setLastMenstrualYearMonth(menstrual.getLastMenstrualYearMonth());
        }
        if (profile != null) {
            response.setStool(profile.getStool());
            response.setUrine(profile.getUrine());
            if (profile.getSexFrequencyWeekly() != null) {
                response.setSexFreq(profile.getSexFrequencyWeekly());
                response.setSexFreqUnit("次");
            } else if (profile.getSexFrequencyMonthly() != null) {
                response.setSexFreq(profile.getSexFrequencyMonthly());
                response.setSexFreqUnit("月");
            }
            response.setPromiscuity(boolText(profile.getPromiscuityHistory(), "有", "无"));
        }
        // 女性性功能障碍（ICD-11 分类）：固定项 + 其他（条目名以「其他：」开头）
        List<String> icdItems = new ArrayList<>();
        List<String> icdOthers = new ArrayList<>();
        for (PatientConditions c : conditions) {
            if (!"女性性功能障碍".equals(c.getCategory())) {
                continue;
            }
            String name = c.getItemName();
            if (name == null || name.isBlank()) {
                continue;
            }
            if (name.startsWith("其他：")) {
                icdOthers.add(name.substring(3).trim());
            } else {
                icdItems.add(name);
            }
        }
        response.setIcd11Items(icdItems);
        if (!icdOthers.isEmpty()) {
            response.setIcd11Other(String.join("；", icdOthers));
        }

        // 男性性功能障碍：固定项 + 其他（条目名以「其他：」开头）
        List<String> maleItems = new ArrayList<>();
        List<String> maleOthers = new ArrayList<>();
        for (PatientConditions c : conditions) {
            if (!"男性性功能障碍".equals(c.getCategory())) {
                continue;
            }
            String name = c.getItemName();
            if (name == null || name.isBlank() || "有".equals(name)) {
                continue;
            }
            if (name.startsWith("其他：")) {
                maleOthers.add(name.substring(3).trim());
            } else {
                maleItems.add(name);
            }
        }
        response.setMaleDysfunctionItems(maleItems);
        if (!maleOthers.isEmpty()) {
            response.setMaleDysfunctionOther(String.join("；", maleOthers));
        }

        // 既往史：固定项（类别=既往疾病）+ 其他（类别=其他）；忽略旧版「有」占位条目
        List<String> pastItems = new ArrayList<>();
        List<String> pastOthers = new ArrayList<>();
        for (PatientConditions c : conditions) {
            String name = c.getItemName();
            if (name == null || name.isBlank() || "有".equals(name)) {
                continue;
            }
            if ("既往疾病".equals(c.getCategory())) {
                pastItems.add(name);
            } else if ("其他".equals(c.getCategory())) {
                pastOthers.add(name);
            }
        }
        response.setPastHistoryItems(pastItems);
        if (!pastOthers.isEmpty()) {
            response.setPastHistoryOther(String.join("；", pastOthers));
        }

        // 手术史：腔镜/盆底/其他三项各自 有/无 + 手术年月
        response.setLapSurgery(hasSurgeryCategory(surgeries, "腹腔镜手术") ? "有" : "无");
        response.setLapSurgeryDate(surgeryMonth(surgeries, "腹腔镜手术"));
        response.setPfdSurgery(hasSurgeryCategory(surgeries, "盆底手术") ? "有" : "无");
        response.setPfdSurgeryDate(surgeryMonth(surgeries, "盆底手术"));
        response.setOtherSurgery(hasSurgeryCategory(surgeries, "其他") ? "有" : "无");
        response.setOtherSurgeryDate(surgeryMonth(surgeries, "其他"));
        response.setProstateSurgery(hasSurgeryCategory(surgeries, "前列腺手术") ? "有" : "无");
        response.setProstateSurgeryDate(surgeryMonth(surgeries, "前列腺手术"));
        response.setVasectomySurgery(hasSurgeryCategory(surgeries, "输精管结扎") ? "有" : "无");
        response.setVasectomySurgeryDate(surgeryMonth(surgeries, "输精管结扎"));
        response.setRectalCancerSurgery(hasSurgeryCategory(surgeries, "直肠癌手术") ? "有" : "无");
        response.setRectalCancerSurgeryDate(surgeryMonth(surgeries, "直肠癌手术"));
        return response;
    }

    private boolean hasSurgeryCategory(List<SurgeryHistory> surgeries, String category) {
        return surgeries.stream().anyMatch(s -> category.equals(s.getSurgeryCategory()));
    }

    private String surgeryMonth(List<SurgeryHistory> surgeries, String category) {
        return surgeries.stream()
                .filter(s -> category.equals(s.getSurgeryCategory()))
                .map(SurgeryHistory::getSurgeryYearMonth)
                .filter(m -> m != null && !m.isBlank())
                .findFirst()
                .orElse(null);
    }

    /** 19 孕产情况回填：孕产史摘要 + 妊娠序号 1 记录（无记录返回 null） */
    private PregnancyResponse buildPregnancy(Long patientId) {
        ObstetricHistory obstetric = obstetricMapper.selectByPatientId(patientId);
        Pregnancy pregnancy = pregnancyMapper.selectByPatientAndNo(patientId, 1);
        if (obstetric == null && pregnancy == null) {
            return null;
        }
        PregnancyResponse response = new PregnancyResponse();
        if (obstetric != null) {
            response.setPregnant(obstetric.getPregnancyCount());
            response.setDelivery(obstetric.getDeliveryCount());
            response.setAbort(obstetric.getAbortionCount());
        }
        if (pregnancy != null) {
            response.setDeliveryDate(pregnancy.getDeliveryDate() == null ? null
                    : pregnancy.getDeliveryDate().format(DateTimeFormatter.ofPattern("yyyy-MM-dd")));
            response.setDeliveryMode(pregnancy.getDeliveryMethod());
            response.setNaturalType("会阴侧切".equals(pregnancy.getPerineumCondition()) ? "会阴侧切术"
                    : pregnancy.getPerineumCondition());
            response.setPainless(boolText(pregnancy.getPainlessDelivery(), "是", "否"));
            response.setHeadDelivery(boolText(pregnancy.getCephalicDelivery(), "是", "否"));
            response.setBirthWeight(pregnancy.getBabyBirthWeightKg());
            response.setMidwifery(pregnancy.getDeliveryAssist());
            response.setPreWeight(pregnancy.getPreWeightKg());
            response.setPreBirthWeight(pregnancy.getPrenatalWeightKg());
            response.setGainWeight(pregnancy.getWeightGainKg());
            response.setSleep(pregnancy.getSleepPosition());
            response.setIncontinence(boolText(pregnancy.getIncontinence(), "有", "无"));
            response.setStool(pregnancy.getStool());
            response.setBp(pregnancy.getBloodPressure());
            response.setBg(pregnancy.getBloodSugar());
            response.setThyroid(pregnancy.getThyroidFunction());
            response.setLowBack(vasToHas(pregnancy.getBackPainVas()));
            response.setPubis(vasToHas(pregnancy.getPubicPainVas()));
            response.setLeg(vasToHas(pregnancy.getLowerLimbPainVas()));
            response.setMorning(pregnancy.getReactionLevel());
            response.setItch(boolText(pregnancy.getPerinealItching(), "有", "无"));
            response.setDiet(pregnancy.getDiet());
            response.setSex(boolText(pregnancy.getSexLife(), "有", "无"));
        }
        return response;
    }

    private String boolText(Boolean value, String yes, String no) {
        return value == null ? null : (value ? yes : no);
    }

    /** VAS：0/空=无，>0=有（保存口径：有=5、无=0） */
    private String vasToHas(Integer vas) {
        return vas == null ? null : (vas > 0 ? "有" : "无");
    }

    /** 出生日期（YYYY-MM-DD；兼容历史 YYYY-MM）→ 周岁；解析失败返回 null（与医生端患者详情口径一致） */
    private Integer ageOf(String birthday) {
        if (birthday == null || birthday.isBlank()) {
            return null;
        }
        try {
            String b = birthday.trim();
            LocalDate birth = b.length() >= 10
                    ? LocalDate.parse(b.substring(0, 10))
                    : YearMonth.parse(b.substring(0, 7)).atDay(1);
            return Period.between(birth, LocalDate.now()).getYears();
        } catch (Exception e) {
            return null;
        }
    }

    /** YYYY-MM-DD（兼容旧 YYYY-MM）→ YYYY-MM；无法解析返回 null */
    private String yearMonthOf(String birthday) {
        return birthday == null || birthday.length() < 7 ? null : birthday.substring(0, 7);
    }

    private String normalizeBirthday(String birthday) {
        if (birthday == null || birthday.isBlank()) {
            return null;
        }
        String b = birthday.trim();
        return b.length() > 10 ? b.substring(0, 10) : b;
    }

    private Integer vas(String has) {
        return "有".equals(has) ? 5 : 0;
    }

    private LocalDate parseDate(String date) {
        if (date == null || date.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(date, DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        } catch (Exception e) {
            return null;
        }
    }

    private String generatePatientNo() {
        // 患者编号：P + 年月日 + 4 位随机（患者编号 UK）
        String day = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        int rand = (int) (Math.random() * 10000);
        return String.format("P%s%04d", day, rand);
    }

    private String maskPhone(String cipher) {
        if (cipher == null || cipher.isBlank()) {
            return null;
        }
        try {
            String phone = aesEncryptor.decrypt(cipher);
            if (phone.length() < 11) {
                return phone;
            }
            return phone.substring(0, 3) + "****" + phone.substring(7);
        } catch (Exception e) {
            return "***********";
        }
    }

    /** 完整手机号：解密失败或非 11 位数字返回 null（前端回退脱敏展示，契约 #A 说明 ③） */
    private String fullPhone(String cipher) {
        if (cipher == null || cipher.isBlank()) {
            return null;
        }
        try {
            String phone = aesEncryptor.decrypt(cipher);
            if (phone != null && phone.matches("\\d{11}")) {
                return phone;
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }
}
