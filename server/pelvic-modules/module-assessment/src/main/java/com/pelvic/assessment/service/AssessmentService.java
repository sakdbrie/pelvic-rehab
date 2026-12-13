package com.pelvic.assessment.service;

import com.pelvic.assessment.dto.AnswerDetailRow;
import com.pelvic.assessment.dto.DoctorScaleDetailResponse;
import com.pelvic.assessment.dto.DoctorScaleRow;
import com.pelvic.assessment.dto.SaveSubmissionRequest;
import com.pelvic.assessment.dto.ScaleDetailResponse;
import com.pelvic.assessment.dto.ScaleSaveRequest;
import com.pelvic.assessment.dto.ScaleSummaryRow;
import com.pelvic.assessment.dto.SubmissionDetailResponse;
import com.pelvic.assessment.dto.SubmissionRow;
import com.pelvic.assessment.entity.AnswerOption;
import com.pelvic.assessment.entity.Questionnaire;
import com.pelvic.assessment.entity.QuestionnaireAnswer;
import com.pelvic.assessment.entity.QuestionnaireOption;
import com.pelvic.assessment.entity.QuestionnaireQuestion;
import com.pelvic.assessment.entity.QuestionnaireSubmission;
import com.pelvic.assessment.mapper.AnswerMapper;
import com.pelvic.assessment.mapper.AnswerOptionMapper;
import com.pelvic.assessment.mapper.AssessmentQueryMapper;
import com.pelvic.assessment.mapper.OptionMapper;
import com.pelvic.assessment.mapper.QuestionMapper;
import com.pelvic.assessment.mapper.AssessmentQuestionnaireMapper;
import com.pelvic.assessment.mapper.SubmissionMapper;
import com.pelvic.common.core.exception.BizException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 量表模块（后端实现逻辑-小程序患者端.md 第 9~11 节、医生端第 5~6 节）：
 * 患者端：量表清单/题目获取、草稿保存（未完成）、提交（已完成+总分）、历史查看/删除；
 * 医生端：量表清单/回显/新建/修改（题目选项全量替换）/删除（逻辑删除）。
 */
@Service
public class AssessmentService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Autowired
    private AssessmentQueryMapper queryMapper;
    @Autowired
    private AssessmentQuestionnaireMapper questionnaireMapper;
    @Autowired
    private QuestionMapper questionMapper;
    @Autowired
    private OptionMapper optionMapper;
    @Autowired
    private SubmissionMapper submissionMapper;
    @Autowired
    private AnswerMapper answerMapper;
    @Autowired
    private AnswerOptionMapper answerOptionMapper;

    /** 当前登录账号 → 患者ID */
    public Long requirePatientId(Long accountId) {
        Long patientId = queryMapper.selectPatientIdByAccountId(accountId);
        if (patientId == null) {
            throw new BizException(404, "尚未创建患者档案");
        }
        return patientId;
    }

    // ==================== 患者端 ====================

    public List<ScaleSummaryRow> listScales(Long patientId) {
        List<ScaleSummaryRow> rows = questionnaireMapper.selectPublished();
        Map<Long, LocalDateTime> lastTimes = questionnaireMapper.selectLastTimes(patientId).stream()
                .collect(Collectors.toMap(ScaleSummaryRow.LastTimeRow::getScaleId,
                        ScaleSummaryRow.LastTimeRow::getLastTime, (a, b) -> a));
        for (ScaleSummaryRow row : rows) {
            LocalDateTime last = lastTimes.get(row.getId());
            row.setLast(last == null ? "最近填写：—" : "最近填写：" + last.format(DATE_FMT));
        }
        return rows;
    }

    public ScaleDetailResponse scaleDetail(Long scaleId) {
        Questionnaire scale = requirePublishedScale(scaleId);
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scaleId);
        Map<Long, List<QuestionnaireOption>> optionMap = optionMapper.selectActiveByScale(scaleId).stream()
                .collect(Collectors.groupingBy(QuestionnaireOption::getQuestionId));
        ScaleDetailResponse response = new ScaleDetailResponse();
        response.setId(scale.getId());
        response.setName(scale.getName());
        response.setDescription(scale.getDescription());
        response.setQuestions(new ArrayList<>());
        for (QuestionnaireQuestion question : questions) {
            List<QuestionnaireOption> options = optionMap.getOrDefault(question.getId(), List.of());
            response.getQuestions().add(new ScaleDetailResponse.Question(question.getId(), question.getTitle(),
                    options.stream().map(o -> new ScaleDetailResponse.Option(o.getId(), o.getText(), o.getScore()))
                            .collect(Collectors.toList())));
        }
        return response;
    }

    public List<SubmissionRow> listSubmissions(Long patientId, String status, Long scaleId) {
        List<SubmissionRow> rows = submissionMapper.selectRows(patientId, status, scaleId);
        for (SubmissionRow row : rows) {
            LocalDateTime time = row.getSubmitTime() != null ? row.getSubmitTime() : row.getFillTime();
            row.setTime(time == null ? "" : time.format(TIME_FMT));
        }
        return rows;
    }

    public SubmissionDetailResponse submissionDetail(Long patientId, Long submissionId) {
        QuestionnaireSubmission submission = requireSubmission(patientId, submissionId);
        Questionnaire scale = questionnaireMapper.selectById(submission.getScaleId());
        if (scale == null || Boolean.TRUE.equals(scale.getDeleted())) {
            throw new BizException(404, "量表不存在");
        }
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scale.getId());
        List<AnswerDetailRow> answers = answerMapper.selectDetailRows(submissionId);
        Map<Long, AnswerDetailRow> answerMap = answers.stream()
                .collect(Collectors.toMap(AnswerDetailRow::getQuestionId, a -> a, (a, b) -> a));
        List<SubmissionDetailResponse.Line> lines = new ArrayList<>();
        for (QuestionnaireQuestion question : questions) {
            AnswerDetailRow answer = answerMap.get(question.getId());
            String value;
            if (answer == null) {
                value = "—";
            } else {
                List<String> texts = answerMapper.selectOptionTexts(answer.getAnswerId());
                value = texts.isEmpty()
                        ? (answer.getTextValue() == null || answer.getTextValue().isBlank() ? "—" : answer.getTextValue())
                        : String.join("、", texts);
            }
            lines.add(new SubmissionDetailResponse.Line(question.getTitle(), value));
        }
        BigDecimal totalScore = submission.getTotalScore();
        if (totalScore == null) {
            totalScore = answers.stream().map(AnswerDetailRow::getScore)
                    .filter(s -> s != null).reduce(BigDecimal.ZERO, BigDecimal::add);
        }
        SubmissionDetailResponse response = new SubmissionDetailResponse();
        response.setCap(scale.getName());
        response.setLines(lines);
        response.setTotalScore(totalScore);
        return response;
    }

    /** 保存草稿（状态=未完成；已有草稿则覆盖答案复用记录） */
    @Transactional(rollbackFor = Exception.class)
    public Long save(Long patientId, SaveSubmissionRequest request) {
        Questionnaire scale = requirePublishedScale(request.getScaleId());
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scale.getId());
        QuestionnaireSubmission submission = submissionMapper.selectDraft(patientId, scale.getId());
        if (submission == null) {
            submission = new QuestionnaireSubmission();
            submission.setPatientId(patientId);
            submission.setScaleId(scale.getId());
            submission.setFillTime(LocalDateTime.now());
            submission.setStatus("未完成");
            submissionMapper.insert(submission);
        } else {
            clearAnswers(submission.getId());
            submissionMapper.touchDraft(submission.getId());
        }
        insertAnswers(submission.getId(), scale.getId(), questions, request);
        return submission.getId();
    }

    /** 提交（校验必答 → 覆盖答案 → 计算总分 → 置已提交） */
    @Transactional(rollbackFor = Exception.class)
    public void submit(Long patientId, Long submissionId, SaveSubmissionRequest request) {
        QuestionnaireSubmission submission = requireSubmission(patientId, submissionId);
        Questionnaire scale = questionnaireMapper.selectById(submission.getScaleId());
        if (scale == null || Boolean.TRUE.equals(scale.getDeleted())) {
            throw new BizException(404, "量表不存在");
        }
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scale.getId());
        Map<Long, QuestionnaireQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(QuestionnaireQuestion::getId, q -> q));
        Map<Long, SaveSubmissionRequest.Answer> answerMap = request.getAnswers() == null ? Map.of()
                : request.getAnswers().stream().filter(a -> a.getQuestionId() != null)
                        .collect(Collectors.toMap(SaveSubmissionRequest.Answer::getQuestionId, a -> a, (a, b) -> a));
        // 校验：任一必答题目未作答（无选项且无文本答案）则提示未完成
        for (QuestionnaireQuestion question : questions) {
            if (!Boolean.TRUE.equals(question.getRequired())) {
                continue;
            }
            SaveSubmissionRequest.Answer answer = answerMap.get(question.getId());
            boolean answered = answer != null
                    && ((answer.getOptionIds() != null && !answer.getOptionIds().isEmpty())
                    || (answer.getTextValue() != null && !answer.getTextValue().isBlank()));
            if (!answered) {
                throw new BizException("未完成");
            }
        }
        clearAnswers(submissionId);
        BigDecimal total = insertAnswers(submissionId, scale.getId(), questions, request);
        submissionMapper.markSubmitted(submissionId, total);
    }

    /** 删除填写记录（属主校验后物理删除答案与记录） */
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long patientId, Long submissionId) {
        requireSubmission(patientId, submissionId);
        clearAnswers(submissionId);
        submissionMapper.deleteBySubmission(submissionId);
    }

    // ==================== 医生端 ====================

    public List<DoctorScaleRow> manageList() {
        return questionnaireMapper.selectAllForDoctor();
    }

    public DoctorScaleDetailResponse manageDetail(Long scaleId) {
        Questionnaire scale = requireScale(scaleId);
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scaleId);
        Map<Long, List<QuestionnaireOption>> optionMap = optionMapper.selectActiveByScale(scaleId).stream()
                .collect(Collectors.groupingBy(QuestionnaireOption::getQuestionId));
        DoctorScaleDetailResponse response = new DoctorScaleDetailResponse();
        response.setId(scale.getId());
        response.setName(scale.getName());
        response.setCode(scale.getCode());
        response.setDescription(scale.getDescription());
        response.setScoringNote(scale.getScoringNote());
        response.setQuestions(new ArrayList<>());
        for (QuestionnaireQuestion question : questions) {
            List<QuestionnaireOption> options = optionMap.getOrDefault(question.getId(), List.of());
            response.getQuestions().add(new DoctorScaleDetailResponse.Question(question.getId(), question.getTitle(),
                    question.getType(), question.getRequired(),
                    options.stream().map(o -> new DoctorScaleDetailResponse.Option(o.getId(), o.getText(), o.getScore()))
                            .collect(Collectors.toList())));
        }
        return response;
    }

    /** 新建量表：状态直接置"已发布"（TODO：发布/草稿流转流程待产品确认，当前简化为保存即发布） */
    @Transactional(rollbackFor = Exception.class)
    public Long createScale(Long accountId, ScaleSaveRequest request) {
        Questionnaire scale = new Questionnaire();
        scale.setCode("S" + System.currentTimeMillis());
        scale.setName(request.getName());
        scale.setDescription(request.getDescription());
        scale.setStatus("已发布");
        scale.setPublishTime(LocalDateTime.now());
        scale.setCreatorAccountId(accountId);
        scale.setDeleted(false);
        questionnaireMapper.insert(scale);
        insertQuestions(scale.getId(), request);
        return scale.getId();
    }

    /** 修改量表：名称/说明更新；题目与选项全量替换（旧数据置逻辑删除） */
    @Transactional(rollbackFor = Exception.class)
    public void updateScale(Long scaleId, ScaleSaveRequest request) {
        Questionnaire scale = requireScale(scaleId);
        scale.setName(request.getName());
        scale.setDescription(request.getDescription());
        questionnaireMapper.updateById(scale);
        optionMapper.softDeleteByScale(scaleId);
        questionMapper.softDeleteByScale(scaleId);
        insertQuestions(scaleId, request);
    }

    /** 删除量表（逻辑删除，题目选项保留不动） */
    public void deleteScale(Long scaleId) {
        requireScale(scaleId);
        questionnaireMapper.softDelete(scaleId);
    }

    // ==================== 内部方法 ====================

    private void insertQuestions(Long scaleId, ScaleSaveRequest request) {
        if (request.getQuestions() == null) {
            return;
        }
        int index = 0;
        for (ScaleSaveRequest.Question question : request.getQuestions()) {
            index++;
            QuestionnaireQuestion entity = new QuestionnaireQuestion();
            entity.setScaleId(scaleId);
            entity.setQuestionNo(String.valueOf(index));
            entity.setTitle(question.getTitle());
            // TODO: 题型与必答属性待产品确认（当前：有选项=单选必答，无选项=文本必答）
            entity.setType(question.getOptions() != null && !question.getOptions().isEmpty() ? "单选" : "文本");
            entity.setRequired(true);
            entity.setReverseScored(false);
            entity.setSortNo(index);
            entity.setDeleted(false);
            questionMapper.insert(entity);
            if (question.getOptions() != null) {
                int optIndex = 0;
                for (ScaleSaveRequest.Option option : question.getOptions()) {
                    optIndex++;
                    QuestionnaireOption optionEntity = new QuestionnaireOption();
                    optionEntity.setQuestionId(entity.getId());
                    optionEntity.setText(option.getText());
                    optionEntity.setScore(option.getScore() == null ? BigDecimal.ZERO : option.getScore());
                    optionEntity.setSortNo(optIndex);
                    optionEntity.setDeleted(false);
                    optionMapper.insert(optionEntity);
                }
            }
        }
    }

    /** 覆盖答案：删除旧答案后按请求重建，返回得分总和 */
    private BigDecimal insertAnswers(Long submissionId, Long scaleId, List<QuestionnaireQuestion> questions,
                                     SaveSubmissionRequest request) {
        Map<Long, QuestionnaireQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(QuestionnaireQuestion::getId, q -> q));
        Map<Long, QuestionnaireOption> optionMap = optionMapper.selectActiveByScale(scaleId).stream()
                .collect(Collectors.toMap(QuestionnaireOption::getId, o -> o));
        BigDecimal total = BigDecimal.ZERO;
        if (request.getAnswers() == null) {
            return total;
        }
        for (SaveSubmissionRequest.Answer answer : request.getAnswers()) {
            QuestionnaireQuestion question = answer.getQuestionId() == null ? null
                    : questionMap.get(answer.getQuestionId());
            if (question == null) {
                continue; // 忽略不属于该量表的题目
            }
            List<Long> optionIds = answer.getOptionIds() == null ? List.of() : answer.getOptionIds();
            BigDecimal score = BigDecimal.ZERO;
            StringBuilder text = new StringBuilder();
            for (Long optionId : optionIds) {
                QuestionnaireOption option = optionMap.get(optionId);
                if (option == null) {
                    continue;
                }
                if (text.length() > 0) {
                    text.append("、");
                }
                text.append(option.getText());
                if (option.getScore() != null) {
                    score = score.add(option.getScore());
                }
            }
            String textValue = answer.getTextValue();
            if (text.length() == 0 && textValue != null && !textValue.isBlank()) {
                text.append(textValue);
            }
            if (text.length() == 0) {
                continue; // 空答案不落库
            }
            QuestionnaireAnswer entity = new QuestionnaireAnswer();
            entity.setSubmissionId(submissionId);
            entity.setQuestionId(question.getId());
            entity.setTextValue(text.toString());
            // TODO: 是否反向计分暂未应用（question.reverseScored），待量表计分规范确认
            entity.setScore(score);
            answerMapper.insert(entity);
            for (Long optionId : optionIds) {
                AnswerOption answerOption = new AnswerOption();
                answerOption.setAnswerId(entity.getId());
                answerOption.setOptionId(optionId);
                answerOptionMapper.insert(answerOption);
            }
            total = total.add(score);
        }
        return total;
    }

    private void clearAnswers(Long submissionId) {
        answerOptionMapper.deleteBySubmission(submissionId);
        answerMapper.deleteBySubmission(submissionId);
    }

    private Questionnaire requirePublishedScale(Long scaleId) {
        Questionnaire scale = requireScale(scaleId);
        if (!"已发布".equals(scale.getStatus())) {
            throw new BizException(404, "量表不存在或未发布");
        }
        return scale;
    }

    private Questionnaire requireScale(Long scaleId) {
        Questionnaire scale = questionnaireMapper.selectById(scaleId);
        if (scale == null || Boolean.TRUE.equals(scale.getDeleted())) {
            throw new BizException(404, "量表不存在");
        }
        return scale;
    }

    private QuestionnaireSubmission requireSubmission(Long patientId, Long submissionId) {
        QuestionnaireSubmission submission = submissionMapper.selectById(submissionId);
        if (submission == null || !patientId.equals(submission.getPatientId())) {
            throw new BizException(404, "填写记录不存在");
        }
        return submission;
    }
}
