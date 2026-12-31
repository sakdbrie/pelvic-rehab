package com.pelvic.patient.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.pelvic.common.core.exception.BizException;
import com.pelvic.common.core.util.AesEncryptor;
import com.pelvic.patient.dto.DoctorPatientDetailResponse;
import com.pelvic.patient.dto.DoctorPatientRow;
import com.pelvic.patient.entity.MenstrualHistory;
import com.pelvic.patient.entity.ObstetricHistory;
import com.pelvic.patient.entity.Patient;
import com.pelvic.patient.entity.PatientHealthProfile;
import com.pelvic.patient.entity.Pregnancy;
import com.pelvic.patient.entity.SurgeryHistory;
import com.pelvic.patient.mapper.MenstrualHistoryMapper;
import com.pelvic.patient.mapper.ObstetricHistoryMapper;
import com.pelvic.patient.mapper.PatientHealthProfileMapper;
import com.pelvic.patient.mapper.PatientMapper;
import com.pelvic.patient.mapper.PregnancyMapper;
import com.pelvic.patient.mapper.SurgeryHistoryMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * 医生端患者管理（后端实现逻辑-小程序医生端.md 第 7~8 节）：
 * 患者列表（姓名搜索）+ 患者详情三组字段（基本信息/病史/孕产情况，字段以数据库为准）。
 */
@Service
public class DoctorPatientService {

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
    private SurgeryHistoryMapper surgeryHistoryMapper;
    @Autowired
    private AesEncryptor aesEncryptor;

    public List<DoctorPatientRow> list(String name) {
        List<DoctorPatientRow> rows = new ArrayList<>();
        for (Patient patient : patientMapper.selectActiveList(name)) {
            DoctorPatientRow row = new DoctorPatientRow();
            row.setId(patient.getId());
            row.setName(patient.getName());
            row.setPatientNo(patient.getPatientNo());
            row.setGender(patient.getGender());
            row.setPhoneMask(maskPhone(patientMapper.selectPhoneCipherByAccountId(patient.getAccountId())));
            rows.add(row);
        }
        return rows;
    }

    public DoctorPatientDetailResponse detail(Long patientId) {
        Patient patient = patientMapper.selectById(patientId);
        if (patient == null || patient.getDeleted() != null && patient.getDeleted() == 1) {
            throw new BizException(404, "患者不存在");
        }
        PatientHealthProfile profile = healthProfileMapper.selectByPatientId(patientId);
        MenstrualHistory menstrual = menstrualMapper.selectByPatientId(patientId);
        ObstetricHistory obstetric = obstetricMapper.selectByPatientId(patientId);
        Pregnancy pregnancy = pregnancyMapper.selectByPatientAndNo(patientId, 1);
        List<SurgeryHistory> surgeries = surgeryHistoryMapper.selectList(new LambdaQueryWrapper<SurgeryHistory>()
                .eq(SurgeryHistory::getPatientId, patientId)
                .eq(SurgeryHistory::getDeleted, 0));

        DoctorPatientDetailResponse response = new DoctorPatientDetailResponse();
        response.setPatientId(patient.getId());
        response.setName(patient.getName());
        response.setPhoneMask(maskPhone(patientMapper.selectPhoneCipherByAccountId(patient.getAccountId())));

        // 基本信息
        List<DoctorPatientDetailResponse.Line> basic = new ArrayList<>();
        basic.add(line("姓名", patient.getName()));
        basic.add(line("性别", patient.getGender()));
        basic.add(line("出生年月日", patient.getBirthday() == null ? "—" : patient.getBirthday()));
        basic.add(line("年龄", age(patient.getBirthday())));
        basic.add(line("联系电话", maskPhone(patientMapper.selectPhoneCipherByAccountId(patient.getAccountId()))));
        basic.add(line("身高 / 体重",
                (patient.getHeightCm() == null ? "—" : patient.getHeightCm() + " cm")
                        + " / " + (patient.getWeightKg() == null ? "—" : patient.getWeightKg() + " kg")));
        basic.add(line("既往运动情况", profile == null ? "—" : dash(profile.getExerciseHistory())));
        basic.add(line("婚姻状况", dash(patient.getMarriage())));
        basic.add(line("教育程度", dash(patient.getEducation())));
        basic.add(line("从事职业", dash(patient.getJob())));

        // 病史
        List<DoctorPatientDetailResponse.Line> history = new ArrayList<>();
        history.add(line("是否绝经", menstrual == null ? "—" : (Boolean.TRUE.equals(menstrual.getMenopause()) ? "是" : "否")));
        history.add(line("月经周期", menstrual == null || menstrual.getCycleDays() == null ? "—" : menstrual.getCycleDays() + " 天"));
        history.add(line("持续时间", menstrual == null || menstrual.getMenstruationDays() == null ? "—" : menstrual.getMenstruationDays() + " 天"));
        history.add(line("痛经", menstrual == null ? "—" : (Boolean.TRUE.equals(menstrual.getDysmenorrheaExists()) ? "有" : "无")));
        history.add(line("末次月经", dash(menstrual == null ? null : menstrual.getLastMenstrualYearMonth())));
        history.add(line("大便情况", profile == null ? "—" : dash(profile.getStool())));
        history.add(line("小便情况", profile == null ? "—" : dash(profile.getUrine())));
        history.add(line("性生活频率", profile == null ? "—" : sexFreq(profile)));
        history.add(line("冶游史", profile == null ? "—" : (Boolean.TRUE.equals(profile.getPromiscuityHistory()) ? "有" : "无")));
        history.add(line("手术史", surgeries.isEmpty() ? "无" : "有"));

        // 孕产情况
        List<DoctorPatientDetailResponse.Line> pregnancyLines = new ArrayList<>();
        pregnancyLines.add(line("分娩日期", pregnancy == null || pregnancy.getDeliveryDate() == null ? "—"
                : pregnancy.getDeliveryDate().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"))));
        pregnancyLines.add(line("怀孕 / 分娩 / 流产", obstetric == null ? "—"
                : nz(obstetric.getPregnancyCount()) + " 次 / " + nz(obstetric.getDeliveryCount()) + " 次 / " + nz(obstetric.getAbortionCount()) + " 次"));
        pregnancyLines.add(line("分娩方式", pregnancy == null ? "—" : dash(pregnancy.getDeliveryMethod())));
        pregnancyLines.add(line("孕前 / 产前 / 增重", pregnancy == null ? "—"
                : (pregnancy.getPreWeightKg() == null ? "—" : pregnancy.getPreWeightKg() + " kg") + " / "
                + (pregnancy.getPrenatalWeightKg() == null ? "—" : pregnancy.getPrenatalWeightKg() + " kg") + " / "
                + (pregnancy.getWeightGainKg() == null ? "—" : pregnancy.getWeightGainKg() + " kg")));

        response.setBasic(basic);
        response.setHistory(history);
        response.setPregnancy(pregnancyLines);
        return response;
    }

    // ---------- 工具 ----------

    private DoctorPatientDetailResponse.Line line(String k, String v) {
        return new DoctorPatientDetailResponse.Line(k, v == null ? "—" : v);
    }

    private String dash(String value) {
        return value == null || value.isBlank() ? "—" : value;
    }

    private int nz(Integer value) {
        return value == null ? 0 : value;
    }

    private String age(String birthday) {
        if (birthday == null || birthday.isBlank()) {
            return "—";
        }
        try {
            String b = birthday.trim();
            LocalDate birth = b.length() >= 10
                    ? LocalDate.parse(b.substring(0, 10))
                    : YearMonth.parse(b.substring(0, 7)).atDay(1);
            return String.valueOf(Period.between(birth, LocalDate.now()).getYears());
        } catch (Exception e) {
            return "—";
        }
    }

    private String sexFreq(PatientHealthProfile profile) {
        if (profile.getSexFrequencyWeekly() != null) {
            return profile.getSexFrequencyWeekly() + " 次 / 周";
        }
        if (profile.getSexFrequencyMonthly() != null) {
            return profile.getSexFrequencyMonthly() + " 次 / 月";
        }
        return "—";
    }

    private String maskPhone(String cipher) {
        if (cipher == null || cipher.isBlank()) {
            return "—";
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
}
