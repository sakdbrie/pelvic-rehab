package com.pelvic.patient.dto;

import com.pelvic.patient.entity.AnalPalpation;
import com.pelvic.patient.entity.AuxiliaryExamination;
import com.pelvic.patient.entity.ClinicalNote;
import com.pelvic.patient.entity.Diastasis;
import com.pelvic.patient.entity.Examination;
import com.pelvic.patient.entity.ExaminationMedication;
import com.pelvic.patient.entity.GeneralInspection;
import com.pelvic.patient.entity.MenstrualHistory;
import com.pelvic.patient.entity.NeurologicalExam;
import com.pelvic.patient.entity.ObstetricHistory;
import com.pelvic.patient.entity.PainAssessment;
import com.pelvic.patient.entity.PatientConditions;
import com.pelvic.patient.entity.PatientHealthProfile;
import com.pelvic.patient.entity.PelvicInspection;
import com.pelvic.patient.entity.Postpartum;
import com.pelvic.patient.entity.Pregnancy;
import com.pelvic.patient.entity.SpecialExam;
import com.pelvic.patient.entity.SurgeryHistory;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * 患者详情响应（后端实现逻辑.md 第 9 节）：
 * 按性别聚合不同数据表——女患者返回 月经史/孕产史/妊娠记录 + 女性专属检查模块（腹直肌分离/产后情况/女性盆底视诊）；
 * 男患者返回 一般视诊 等共享模块，不返回女性专属数据。
 */
@Data
public class PatientDetailResponse {

    /** 患者编号（与列表页/路由参数一致，如 P20260001） */
    private String patientId;
    private String name;
    /** 男 / 女（前端按此字段决定展示内容） */
    private String gender;
    /** 出生年月（YYYY-MM） */
    private String birthYearMonth;
    private Integer age;
    /** 已脱敏手机号（138****0000），解密失败返回 **** */
    private String phone;
    private BigDecimal heightCm;
    private BigDecimal weightKg;
    private String marriage;
    private String education;
    private String job;
    private String remark;

    private PatientHealthProfile healthProfile;
    private List<PatientConditions> conditions;
    private List<SurgeryHistory> surgeries;

    /** 女患者：月经史（最多一条，可空） */
    private MenstrualHistory menstrualHistory;
    /** 女患者：孕产史摘要（最多一条，可空） */
    private ObstetricHistory obstetricHistory;
    /** 女患者：妊娠记录（男患者为空列表） */
    private List<Pregnancy> pregnancies;

    private LatestExam latestExam;

    /** 最近一次临床检查：主记录 + 已执行检查子表 + 用药明细 + 辅助检查 + 患者全部临床补充记录 */
    @Data
    public static class LatestExam {
        private Examination examination;
        /** 女性专属：腹直肌分离（未执行不创建记录） */
        private Diastasis diastasis;
        /** 女性专属：产后情况 */
        private Postpartum postpartum;
        private PainAssessment painAssessment;
        /** 女性专属：盆底视诊 */
        private PelvicInspection pelvicInspection;
        /** 男女通用：一般视诊 */
        private GeneralInspection generalInspection;
        private SpecialExam specialExam;
        private NeurologicalExam neurologicalExam;
        private AnalPalpation analPalpation;
        /** 用药明细（examination_medication，与 examination.用药情况 对应） */
        private List<ExaminationMedication> medications;
        /** 辅助检查（盆底超声 / X-Ray / 尿动力学检查 / 其他检查） */
        private List<AuxiliaryExamination> auxiliaryExams;
        private List<ClinicalNote> notes;
    }
}
