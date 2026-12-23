package com.pelvic.patient.service;

import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.util.AesEncryptor;
import com.pelvic.common.web.audit.OperateLogActionOverride;
import com.pelvic.patient.dto.BasicInfoRequest;
import com.pelvic.patient.dto.MedicalHistoryRequest;
import com.pelvic.patient.dto.PersonalInfoRequest;
import com.pelvic.patient.dto.PregnancyRequest;
import com.pelvic.patient.dto.ProfileResponse;
import com.pelvic.patient.entity.MenstrualHistory;
import com.pelvic.patient.entity.ObstetricHistory;
import com.pelvic.patient.entity.Patient;
import com.pelvic.patient.entity.PatientHealthProfile;
import com.pelvic.patient.entity.Pregnancy;
import com.pelvic.patient.mapper.MenstrualHistoryMapper;
import com.pelvic.patient.mapper.ObstetricHistoryMapper;
import com.pelvic.patient.mapper.PatientHealthProfileMapper;
import com.pelvic.patient.mapper.PatientMapper;
import com.pelvic.patient.mapper.PregnancyMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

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
        response.setBirthYearMonth(patient.getBirthYearMonth());
        response.setHeightCm(patient.getHeightCm());
        response.setWeightKg(patient.getWeightKg());
        response.setHospitalNo(patient.getHospitalNo());
        response.setMarriage(patient.getMarriage());
        response.setEducation(patient.getEducation());
        response.setJob(patient.getJob());
        String phoneCipher = patientMapper.selectPhoneCipherByAccountId(accountId);
        response.setPhoneMask(maskPhone(phoneCipher));
        response.setPhoneFull(fullPhone(phoneCipher));
        response.setExerciseHistory(profile != null ? profile.getExerciseHistory() : null);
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
        patient.setBirthYearMonth(request.getBirthday() == null ? null : request.getBirthday().substring(0, 7));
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
        patient.setBirthYearMonth(request.getBirthday() == null ? patient.getBirthYearMonth()
                : request.getBirthday().substring(0, 7));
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
        // TODO: 前端"喝酒（次）/茶咖啡（杯）"与数据库"ml/天"单位不一致，暂按数值存入，待采集表确认换算
        profile.setAlcoholMlPerDay(request.getDrinkCount());
        profile.setSmokingPerDay(request.getSmokeCount());
        profile.setTeaCoffeeMlPerDay(request.getTeaCoffeeCount());
        healthProfileMapper.updateById(profile);
    }

    /** 18 病史：月经史 + 二便/性生活/手术史状态（ICD-11 分类暂不落库，待确认枚举） */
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
        profile.setSurgeryStatus("无".equals(request.getSurgery()) ? "无" : ("有".equals(request.getSurgery()) ? "有" : null));
        profile.setPastHistoryStatus("无".equals(request.getPastHistory()) ? "无" : ("有".equals(request.getPastHistory()) ? "有" : null));
        healthProfileMapper.updateById(profile);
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
