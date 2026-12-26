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
import com.pelvic.assessment.entity.QuestionnaireDimension;
import com.pelvic.assessment.entity.QuestionnaireInterpretation;
import com.pelvic.assessment.entity.QuestionnaireOption;
import com.pelvic.assessment.entity.QuestionnaireQuestion;
import com.pelvic.assessment.entity.QuestionnaireQuestionCol;
import com.pelvic.assessment.entity.QuestionnaireQuestionRow;
import com.pelvic.assessment.entity.QuestionnaireSubmission;
import com.pelvic.assessment.mapper.AnswerMapper;
import com.pelvic.assessment.mapper.AnswerOptionMapper;
import com.pelvic.assessment.mapper.AssessmentQueryMapper;
import com.pelvic.assessment.mapper.DimensionMapper;
import com.pelvic.assessment.mapper.InterpretationMapper;
import com.pelvic.assessment.mapper.OptionMapper;
import com.pelvic.assessment.mapper.QuestionColMapper;
import com.pelvic.assessment.mapper.QuestionMapper;
import com.pelvic.assessment.mapper.AssessmentQuestionnaireMapper;
import com.pelvic.assessment.mapper.QuestionRowMapper;
import com.pelvic.assessment.mapper.SubmissionMapper;
import com.pelvic.common.core.exception.BizException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 量表模块（后端实现逻辑-小程序患者端.md 第 9~11 节、医生端第 5~6 节）：
 * 患者端：量表清单/题目获取（含矩阵题）、草稿保存（未完成）、提交（必答校验+维度计分+结果解读）、历史查看/删除；
 * 医生端：量表清单/回显/新建/修改（题目选项全量替换）/删除（逻辑删除）。
 * 计分：维度表驱动（求和/求和×系数/平均×25）+ 自定义计分（PSQI 成分 A~G）+ 分数段解读 + 标准分系数（SAS/SDS）。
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
    private QuestionRowMapper rowMapper;
    @Autowired
    private QuestionColMapper colMapper;
    @Autowired
    private DimensionMapper dimensionMapper;
    @Autowired
    private InterpretationMapper interpretationMapper;
    @Autowired
    private SubmissionMapper submissionMapper;
    @Autowired
    private AnswerMapper answerMapper;
    @Autowired
    private AnswerOptionMapper answerOptionMapper;
    @Autowired
    private PsqiScorer psqiScorer;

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
        Map<Long, List<QuestionnaireQuestionRow>> rowMap = rowMapper.selectByScale(scaleId).stream()
                .collect(Collectors.groupingBy(QuestionnaireQuestionRow::getQuestionId));
        Map<Long, List<QuestionnaireQuestionCol>> colMap = colMapper.selectByScale(scaleId).stream()
                .collect(Collectors.groupingBy(QuestionnaireQuestionCol::getQuestionId));
        ScaleDetailResponse response = new ScaleDetailResponse();
        response.setId(scale.getId());
        response.setName(scale.getName());
        response.setDescription(scale.getDescription());
        response.setQuestions(new ArrayList<>());
        for (QuestionnaireQuestion question : questions) {
            ScaleDetailResponse.Question item = new ScaleDetailResponse.Question();
            item.setId(question.getId());
            item.setNo(question.getQuestionNo());
            item.setText(question.getTitle());
            item.setType(question.getType());
            item.setRequired(question.getRequired());
            item.setOptions(optionMap.getOrDefault(question.getId(), List.of()).stream()
                    .map(o -> {
                        ScaleDetailResponse.Option op = new ScaleDetailResponse.Option();
                        op.setId(o.getId());
                        op.setText(o.getText());
                        op.setScore(o.getScore());
                        return op;
                    })
                    .collect(Collectors.toList()));
            item.setRows(rowMap.getOrDefault(question.getId(), List.of()).stream().map(r -> {
                ScaleDetailResponse.Row row = new ScaleDetailResponse.Row();
                row.setId(r.getId());
                row.setText(r.getText());
                return row;
            }).collect(Collectors.toList()));
            item.setCols(colMap.getOrDefault(question.getId(), List.of()).stream().map(c -> {
                ScaleDetailResponse.Col col = new ScaleDetailResponse.Col();
                col.setId(c.getId());
                col.setText(c.getText());
                return col;
            }).collect(Collectors.toList()));
            response.getQuestions().add(item);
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
        Map<Long, QuestionnaireQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(QuestionnaireQuestion::getId, q -> q));
        List<QuestionnaireQuestionRow> rows = rowMapper.selectByScale(scale.getId());
        List<QuestionnaireQuestionCol> cols = colMapper.selectByScale(scale.getId());
        Map<Long, String> rowText = rows.stream()
                .collect(Collectors.toMap(QuestionnaireQuestionRow::getId, QuestionnaireQuestionRow::getText, (a, b) -> a));
        Map<Long, String> colText = cols.stream()
                .collect(Collectors.toMap(QuestionnaireQuestionCol::getId, QuestionnaireQuestionCol::getText, (a, b) -> a));
        List<AnswerDetailRow> answers = answerMapper.selectDetailRows(submissionId);

        // 答案行：普通题按题目聚合成一行；矩阵题每格一行
        List<SubmissionDetailResponse.Line> lines = new ArrayList<>();
        Map<Long, AnswerDetailRow> flatAnswers = new HashMap<>();
        List<AnswerDetailRow> cellAnswers = new ArrayList<>();
        for (AnswerDetailRow answer : answers) {
            if (answer.getRowId() == null) {
                flatAnswers.putIfAbsent(answer.getQuestionId(), answer);
            } else {
                cellAnswers.add(answer);
            }
        }
        for (QuestionnaireQuestion question : questions) {
            AnswerDetailRow answer = flatAnswers.get(question.getId());
            if (answer != null) {
                String value;
                List<String> texts = answerMapper.selectOptionTexts(answer.getAnswerId());
                value = texts.isEmpty()
                        ? (answer.getTextValue() == null || answer.getTextValue().isBlank() ? "—" : answer.getTextValue())
                        : String.join("、", texts);
                String label = question.getQuestionNo() == null || question.getQuestionNo().isBlank()
                        ? question.getTitle()
                        : question.getQuestionNo() + ". " + question.getTitle();
                lines.add(new SubmissionDetailResponse.Line(label, value));
            }
        }
        for (AnswerDetailRow cell : cellAnswers) {
            QuestionnaireQuestion question = questionMap.get(cell.getQuestionId());
            if (question == null) {
                continue;
            }
            String label = rowText.getOrDefault(cell.getRowId(), "") + "（" + colText.getOrDefault(cell.getColId(), "") + "）";
            List<String> texts = answerMapper.selectOptionTexts(cell.getAnswerId());
            String value = texts.isEmpty()
                    ? (cell.getTextValue() == null || cell.getTextValue().isBlank() ? "—" : cell.getTextValue())
                    : String.join("、", texts);
            lines.add(new SubmissionDetailResponse.Line(label, value));
        }

        // 维度得分：按存储答案重算（与提交时同一套计分逻辑）
        ScoreResult score = computeScores(scale, questions, rows, cols,
                dimensionMapper.selectByScale(scale.getId()),
                interpretationMapper.selectByScale(scale.getId()),
                buildValuesFromRows(answers));
        SubmissionDetailResponse response = new SubmissionDetailResponse();
        response.setCap(scale.getName());
        response.setLines(lines);
        response.setTotalScore(submission.getTotalScore());
        response.setStandardScore(submission.getStandardScore());
        response.setDimensions(score.dims);
        response.setInterpretation(submission.getResultText());
        return response;
    }

    /** 保存草稿（状态=未完成；已有草稿则覆盖答案复用记录） */
    @Transactional(rollbackFor = Exception.class)
    public Long save(Long patientId, SaveSubmissionRequest request) {
        if (request.getScaleId() == null) {
            throw new BizException(400, "缺少量表ID");
        }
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

    /** 提交（校验必答 → 覆盖答案 → 维度计分+解读 → 置已提交） */
    @Transactional(rollbackFor = Exception.class)
    public void submit(Long patientId, Long submissionId, SaveSubmissionRequest request) {
        QuestionnaireSubmission submission = requireSubmission(patientId, submissionId);
        Questionnaire scale = questionnaireMapper.selectById(submission.getScaleId());
        if (scale == null || Boolean.TRUE.equals(scale.getDeleted())) {
            throw new BizException(404, "量表不存在");
        }
        List<QuestionnaireQuestion> questions = questionMapper.selectByScale(scale.getId());
        List<QuestionnaireQuestionRow> rows = rowMapper.selectByScale(scale.getId());
        List<QuestionnaireQuestionCol> cols = colMapper.selectByScale(scale.getId());
        Map<Long, List<QuestionnaireQuestionRow>> rowsByQuestion = rows.stream()
                .collect(Collectors.groupingBy(QuestionnaireQuestionRow::getQuestionId));
        Map<Long, List<QuestionnaireQuestionCol>> colsByQuestion = cols.stream()
                .collect(Collectors.groupingBy(QuestionnaireQuestionCol::getQuestionId));
        // 校验：任一必答题目未作答（无选项且无文本答案）；矩阵题需每一格都作答
        Map<String, SaveSubmissionRequest.Answer> answerMap = request.getAnswers() == null
                ? Collections.emptyMap()
                : request.getAnswers().stream().filter(a -> a.getQuestionId() != null)
                        .collect(Collectors.toMap(a -> cellKey(a.getQuestionId(), a.getRowId(), a.getColId()), a -> a, (a, b) -> a));
        for (QuestionnaireQuestion question : questions) {
            if (!Boolean.TRUE.equals(question.getRequired())) {
                continue;
            }
            if ("矩阵".equals(question.getType())) {
                for (QuestionnaireQuestionRow row : rowsByQuestion.getOrDefault(question.getId(), List.of())) {
                    for (QuestionnaireQuestionCol col : colsByQuestion.getOrDefault(question.getId(), List.of())) {
                        if (!answered(answerMap.get(cellKey(question.getId(), row.getId(), col.getId())))) {
                            throw new BizException("未完成");
                        }
                    }
                }
            } else if (!answered(answerMap.get(cellKey(question.getId(), null, null)))) {
                throw new BizException("未完成");
            }
        }
        clearAnswers(submissionId);
        AnswerValues values = insertAnswers(submissionId, scale.getId(), questions, request);
        ScoreResult score = computeScores(scale, questions, rows, cols,
                dimensionMapper.selectByScale(scale.getId()),
                interpretationMapper.selectByScale(scale.getId()), values);
        submissionMapper.markSubmitted(submissionId, score.totalScore, score.standardScore,
                toSnapshotJson(score.dims), score.interpretation);
    }

    private boolean answered(SaveSubmissionRequest.Answer answer) {
        return answer != null
                && ((answer.getOptionIds() != null && !answer.getOptionIds().isEmpty())
                || (answer.getTextValue() != null && !answer.getTextValue().isBlank()));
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

    /** 修改量表：名称/说明更新；题目与选项全量替换（旧数据置逻辑删除）。含矩阵题的量表由种子数据维护，暂不支持医生端编辑 */
    @Transactional(rollbackFor = Exception.class)
    public void updateScale(Long scaleId, ScaleSaveRequest request) {
        Questionnaire scale = requireScale(scaleId);
        boolean hasMatrix = questionMapper.selectByScale(scaleId).stream()
                .anyMatch(q -> "矩阵".equals(q.getType()));
        if (hasMatrix) {
            throw new BizException("该量表包含矩阵题型，暂不支持医生端编辑");
        }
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

    /** 覆盖答案：删除旧答案后按请求重建；返回答题值（供计分） */
    private AnswerValues insertAnswers(Long submissionId, Long scaleId, List<QuestionnaireQuestion> questions,
                                       SaveSubmissionRequest request) {
        Map<Long, QuestionnaireQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(QuestionnaireQuestion::getId, q -> q));
        Map<Long, QuestionnaireOption> optionMap = optionMapper.selectActiveByScale(scaleId).stream()
                .collect(Collectors.toMap(QuestionnaireOption::getId, o -> o));
        AnswerValues values = new AnswerValues();
        if (request.getAnswers() == null) {
            return values;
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
                if ("数值".equals(question.getType())) {
                    try {
                        score = new BigDecimal(textValue.trim());
                    } catch (NumberFormatException e) {
                        score = BigDecimal.ZERO;
                    }
                }
            }
            if (text.length() == 0) {
                continue; // 空答案不落库
            }
            QuestionnaireAnswer entity = new QuestionnaireAnswer();
            entity.setSubmissionId(submissionId);
            entity.setQuestionId(question.getId());
            entity.setRowId(answer.getRowId());
            entity.setColId(answer.getColId());
            entity.setTextValue(text.toString());
            entity.setScore(score);
            answerMapper.insert(entity);
            for (Long optionId : optionIds) {
                AnswerOption answerOption = new AnswerOption();
                answerOption.setAnswerId(entity.getId());
                answerOption.setOptionId(optionId);
                answerOptionMapper.insert(answerOption);
            }
            values.questionScore.merge(question.getId(), score, BigDecimal::add);
            if (answer.getRowId() != null) {
                values.cellScore.merge(cellKey(question.getId(), answer.getRowId(), answer.getColId()), score,
                        BigDecimal::add);
            } else if (textValue != null && !textValue.isBlank()) {
                values.questionText.putIfAbsent(question.getId(), textValue);
            }
        }
        return values;
    }

    /** 答题值（题目级得分/文本 + 矩阵单元格得分），提交时由请求构建、查看时由存储答案构建 */
    private static class AnswerValues {
        Map<Long, BigDecimal> questionScore = new HashMap<>();
        Map<Long, String> questionText = new HashMap<>();
        Map<String, BigDecimal> cellScore = new HashMap<>();
    }

    private AnswerValues buildValuesFromRows(List<AnswerDetailRow> answers) {
        AnswerValues values = new AnswerValues();
        for (AnswerDetailRow row : answers) {
            BigDecimal score = row.getScore() == null ? BigDecimal.ZERO : row.getScore();
            values.questionScore.merge(row.getQuestionId(), score, BigDecimal::add);
            if (row.getTextValue() != null && !row.getTextValue().isBlank()) {
                values.questionText.putIfAbsent(row.getQuestionId(), row.getTextValue());
            }
            if (row.getRowId() != null) {
                values.cellScore.merge(cellKey(row.getQuestionId(), row.getRowId(), row.getColId()), score,
                        BigDecimal::add);
            }
        }
        return values;
    }

    private static String cellKey(Long questionId, Long rowId, Long colId) {
        return questionId + "_" + (rowId == null ? 0 : rowId) + "_" + (colId == null ? 0 : colId);
    }

    /** 计分结果 */
    private static class ScoreResult {
        BigDecimal totalScore = BigDecimal.ZERO;
        BigDecimal standardScore;
        String interpretation;
        List<SubmissionDetailResponse.DimScore> dims = new ArrayList<>();
    }

    /**
     * 计分：
     * 1) 维度表驱动：求和 / 求和×系数（FSFI）/ 平均×25（PFDI-20），计入总分的维度求和；
     *    无维度题目得分直接计入总分（矩阵题若其列带维度则不重复计入）；
     * 2) 自定义计分：PSQI 成分 A~G（PsqiScorer），自定义维度存在时总分=自定义维度之和；
     * 3) 标准分 = 总分 × 量表标准分系数（SAS/SDS）；
     * 4) 分数段解读：按适用分值（总分/标准分/维度）命中区间。
     */
    private ScoreResult computeScores(Questionnaire scale, List<QuestionnaireQuestion> questions,
                                      List<QuestionnaireQuestionRow> rows, List<QuestionnaireQuestionCol> cols,
                                      List<QuestionnaireDimension> dims, List<QuestionnaireInterpretation> interps,
                                      AnswerValues values) {
        ScoreResult result = new ScoreResult();
        Map<Long, List<QuestionnaireQuestionCol>> colsByQuestion = cols.stream()
                .collect(Collectors.groupingBy(QuestionnaireQuestionCol::getQuestionId));
        boolean hasCustom = dims.stream().anyMatch(d -> "自定义".equals(d.getMethod()));

        // 自定义计分（PSQI）
        Map<String, BigDecimal> customScores = new LinkedHashMap<>();
        if (hasCustom) {
            Map<String, Long> noToId = questions.stream()
                    .collect(Collectors.toMap(QuestionnaireQuestion::getQuestionNo, QuestionnaireQuestion::getId, (a, b) -> a));
            Long q5Id = noToId.get("5");
            List<QuestionnaireQuestionRow> q5Rows = q5Id == null ? new ArrayList<>()
                    : rows.stream().filter(r -> q5Id.equals(r.getQuestionId())).collect(Collectors.toList());
            customScores = psqiScorer.compute(noToId, q5Rows,
                    values.questionScore, values.questionText, values.cellScore, q5Id);
            BigDecimal customTotal = BigDecimal.ZERO;
            for (Map.Entry<String, BigDecimal> e : customScores.entrySet()) {
                result.dims.add(new SubmissionDetailResponse.DimScore(e.getKey(), e.getValue()));
                customTotal = customTotal.add(e.getValue());
            }
            result.totalScore = customTotal;
        }

        // 维度求和（通用计分）
        Map<Long, BigDecimal> dimSum = new HashMap<>();
        Map<Long, Integer> dimCount = new HashMap<>();
        Set<Long> matrixWithColDim = new java.util.HashSet<>();
        for (QuestionnaireQuestion question : questions) {
            if (question.getDimensionId() != null) {
                BigDecimal s = values.questionScore.getOrDefault(question.getId(), BigDecimal.ZERO);
                dimSum.merge(question.getDimensionId(), s, BigDecimal::add);
                dimCount.merge(question.getDimensionId(), 1, Integer::sum);
            }
            if ("矩阵".equals(question.getType())) {
                for (QuestionnaireQuestionCol col : colsByQuestion.getOrDefault(question.getId(), List.of())) {
                    if (col.getDimensionId() == null) {
                        continue;
                    }
                    matrixWithColDim.add(question.getId());
                    BigDecimal s = BigDecimal.ZERO;
                    for (QuestionnaireQuestionRow row : rows) {
                        if (!question.getId().equals(row.getQuestionId())) {
                            continue;
                        }
                        s = s.add(values.cellScore.getOrDefault(
                                cellKey(question.getId(), row.getId(), col.getId()), BigDecimal.ZERO));
                    }
                    dimSum.merge(col.getDimensionId(), s, BigDecimal::add);
                    dimCount.merge(col.getDimensionId(), 1, Integer::sum);
                }
            }
        }
        boolean genericTotal = !hasCustom;
        for (QuestionnaireDimension dim : dims) {
            BigDecimal score;
            switch (dim.getMethod() == null ? "求和" : dim.getMethod()) {
                case "自定义":
                    continue; // 已在 customScores 中处理
                case "不计分":
                    score = BigDecimal.ZERO;
                    break;
                case "求和×系数": {
                    BigDecimal factor = dim.getFactor() == null ? BigDecimal.ONE : dim.getFactor();
                    score = dimSum.getOrDefault(dim.getId(), BigDecimal.ZERO).multiply(factor);
                    break;
                }
                case "平均×25": {
                    int n = dimCount.getOrDefault(dim.getId(), 1);
                    BigDecimal avg = dimSum.getOrDefault(dim.getId(), BigDecimal.ZERO)
                            .divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP);
                    score = avg.multiply(BigDecimal.valueOf(25));
                    break;
                }
                default:
                    score = dimSum.getOrDefault(dim.getId(), BigDecimal.ZERO);
            }
            result.dims.add(new SubmissionDetailResponse.DimScore(dim.getName(), score));
            if (genericTotal && Boolean.TRUE.equals(dim.getInTotal())) {
                result.totalScore = result.totalScore.add(score);
            }
        }
        // 无维度题目计入总分（列带维度的矩阵题除外；自定义计分量表不走此分支）
        if (genericTotal) {
            for (QuestionnaireQuestion question : questions) {
                if (question.getDimensionId() == null && !matrixWithColDim.contains(question.getId())) {
                    result.totalScore = result.totalScore.add(
                            values.questionScore.getOrDefault(question.getId(), BigDecimal.ZERO));
                }
            }
        }
        // 标准分
        if (scale.getStandardMultiplier() != null) {
            result.standardScore = result.totalScore.multiply(scale.getStandardMultiplier())
                    .setScale(2, RoundingMode.HALF_UP);
        }
        // 分数段解读
        Map<Long, BigDecimal> dimScoreById = new HashMap<>();
        for (int i = 0; i < dims.size() && i < result.dims.size(); i++) {
            dimScoreById.put(dims.get(i).getId(), result.dims.get(i).getScore());
        }
        for (QuestionnaireInterpretation it : interps) {
            BigDecimal v;
            if ("标准分".equals(it.getScoreTarget())) {
                v = result.standardScore;
            } else if ("维度".equals(it.getScoreTarget())) {
                v = dimScoreById.get(it.getDimensionId());
            } else {
                v = result.totalScore;
            }
            if (v != null && v.compareTo(it.getMin()) >= 0 && v.compareTo(it.getMax()) <= 0) {
                result.interpretation = it.getText();
                break;
            }
        }
        return result;
    }

    private String toSnapshotJson(List<SubmissionDetailResponse.DimScore> dims) {
        if (dims.isEmpty()) {
            return null;
        }
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        for (SubmissionDetailResponse.DimScore d : dims) {
            if (!first) {
                sb.append(',');
            }
            first = false;
            sb.append('"').append(d.getName().replace("\"", "")).append("\":").append(d.getScore().toPlainString());
        }
        sb.append('}');
        return sb.toString();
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
