package com.pelvic.assessment.service;

import com.pelvic.assessment.entity.QuestionnaireQuestionRow;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * PSQI（匹兹堡睡眠质量指数）自定义计分：
 * 成分A 睡眠质量=条目6计分；
 * 成分B 入睡时间：条目2（入睡分钟数分档）+条目5a 累计，0→0、1-2→1、3-4→2、5-6→3；
 * 成分C 睡眠时间：条目4（小时）＞7h→0、(6,7]h→1、(5,6]h→2、≤5h→3；
 * 成分D 睡眠效率=条目4÷(条目3−条目1)×100：＞85%→0、(75,85]→1、(65,75]→2、≤65%→3；
 * 成分E 睡眠障碍=条目5b~5j 累计：0→0、1-9→1、10-18→2、19-27→3；
 * 成分F 催眠药物=条目7计分；成分G 日间功能障碍=条目8+9：0→0、1-2→1、3-4→2、5-6→3。
 * PSQI总分=A+B+C+D+E+F+G（0~21）。
 */
@Component
public class PsqiScorer {

    /** 返回 成分名→得分（有序：A~G） */
    public Map<String, BigDecimal> compute(Map<String, Long> questionIdsByNo,
                                           List<QuestionnaireQuestionRow> q5Rows,
                                           Map<Long, BigDecimal> questionScore,
                                           Map<Long, String> questionText,
                                           Map<String, BigDecimal> cellScore,
                                           Long q5QuestionId) {
        Map<String, BigDecimal> result = new LinkedHashMap<>();

        result.put("A 睡眠质量", qs(questionIdsByNo, questionScore, "6"));

        BigDecimal lat = num(questionIdsByNo, questionText, "2");
        int bucket = 3;
        if (lat != null) {
            double d = lat.doubleValue();
            if (d <= 15) {
                bucket = 0;
            } else if (d <= 30) {
                bucket = 1;
            } else if (d <= 60) {
                bucket = 2;
            }
        }
        int rowA = rowScore(cellScore, q5QuestionId, q5Rows, "a");
        result.put("B 入睡时间", band(bucket + rowA, 1, 2, 3, 4));

        BigDecimal hours = num(questionIdsByNo, questionText, "4");
        int c;
        if (hours == null) {
            c = 3;
        } else {
            double h = hours.doubleValue();
            if (h > 7) {
                c = 0;
            } else if (h > 6) {
                c = 1;
            } else if (h > 5) {
                c = 2;
            } else {
                c = 3;
            }
        }
        result.put("C 睡眠时间", BigDecimal.valueOf(c));

        BigDecimal rise = num(questionIdsByNo, questionText, "3");
        BigDecimal bed = num(questionIdsByNo, questionText, "1");
        double eff = 0;
        if (hours != null && rise != null && bed != null) {
            // 在床时间：起床时间若小于上床时间视为跨午夜（+24h），如 22:00 上床 6:00 起床 → 8 小时
            double inBed = rise.compareTo(bed) >= 0
                    ? rise.subtract(bed).doubleValue()
                    : rise.add(BigDecimal.valueOf(24)).subtract(bed).doubleValue();
            if (inBed > 0) {
                eff = hours.doubleValue() / inBed * 100;
            }
        }
        int d;
        if (eff > 85) {
            d = 0;
        } else if (eff > 75) {
            d = 1;
        } else if (eff > 65) {
            d = 2;
        } else {
            d = 3;
        }
        result.put("D 睡眠效率", BigDecimal.valueOf(d));

        int eSum = 0;
        for (char ch : "bcdefghij".toCharArray()) {
            eSum += rowScore(cellScore, q5QuestionId, q5Rows, String.valueOf(ch));
        }
        result.put("E 睡眠障碍", band(eSum, 1, 9, 10, 18));

        result.put("F 催眠药物", qs(questionIdsByNo, questionScore, "7"));

        int gSum = qs(questionIdsByNo, questionScore, "8").intValue()
                + qs(questionIdsByNo, questionScore, "9").intValue();
        result.put("G 日间功能障碍", band(gSum, 1, 2, 3, 4));

        return result;
    }

    private BigDecimal qs(Map<String, Long> noToId, Map<Long, BigDecimal> questionScore, String no) {
        Long id = noToId.get(no);
        if (id == null) {
            return BigDecimal.ZERO;
        }
        BigDecimal v = questionScore.get(id);
        return v == null ? BigDecimal.ZERO : v;
    }

    private BigDecimal num(Map<String, Long> noToId, Map<Long, String> questionText, String no) {
        Long id = noToId.get(no);
        if (id == null) {
            return null;
        }
        String text = questionText.get(id);
        if (text == null || text.isBlank()) {
            return null;
        }
        try {
            return new BigDecimal(text.trim()).setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** 矩阵题某行得分（行文字以 prefix 开头，如 "a. 入睡困难…"；单列矩阵答案键为 题目ID_行ID_列ID） */
    private int rowScore(Map<String, BigDecimal> cellScore, Long q5QuestionId,
                         List<QuestionnaireQuestionRow> q5Rows, String prefix) {
        if (q5QuestionId == null) {
            return 0;
        }
        Long rowId = null;
        for (QuestionnaireQuestionRow row : q5Rows) {
            if (row.getText().startsWith(prefix + ".")) {
                rowId = row.getId();
                break;
            }
        }
        if (rowId == null) {
            return 0;
        }
        BigDecimal total = BigDecimal.ZERO;
        String keyPrefix = q5QuestionId + "_" + rowId + "_";
        for (Map.Entry<String, BigDecimal> e : cellScore.entrySet()) {
            if (e.getKey().startsWith(keyPrefix)) {
                total = total.add(e.getValue());
            }
        }
        return total.intValue();
    }

    /** 累计值分段：raw≤0→0；lo1~hi1→1；lo2~hi2→2；其余→3 */
    private BigDecimal band(int raw, int lo1, int hi1, int lo2, int hi2) {
        if (raw <= 0) {
            return BigDecimal.ZERO;
        }
        if (raw >= lo1 && raw <= hi1) {
            return BigDecimal.ONE;
        }
        if (raw >= lo2 && raw <= hi2) {
            return BigDecimal.valueOf(2);
        }
        return BigDecimal.valueOf(3);
    }
}
