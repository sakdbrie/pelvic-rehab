# -*- coding: utf-8 -*-
"""量表模块冒烟测试：患者登录 → 量表清单/详情结构 → 各题型提交计分断言 → 自清理
用法：PYTHONIOENCODING=utf-8 python test_scales.py
"""
import json
import subprocess
import sys
import time
import urllib.request
import urllib.error

API = "http://8.138.170.238:8080/api"
PHONE = "13700137000"
PASS = 0
FAIL = 0


def ok(msg):
    global PASS
    PASS += 1
    print("  PASS", msg)
    return True


def bad(msg, body="", code=""):
    global FAIL
    FAIL += 1
    print("  FAIL", msg, "| http", code, "| body:", str(body)[:300])
    return False


def req(method, path, token=None, data=None):
    url = API + path
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    body = json.dumps(data, ensure_ascii=True).encode("utf-8") if data is not None else None
    r = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", errors="replace")


def parse(body):
    try:
        return json.loads(body)
    except Exception:
        return {"raw": body}


def lastcode():
    for _ in range(6):
        out = subprocess.run(
            ["ssh", "-o", "ConnectTimeout=10", "root@8.138.170.238",
             "docker logs pelvic_app --since 20m 2>&1 | grep '发送至 137' | tail -1 | grep -oE '[0-9]{6}'"],
            capture_output=True, text=True, timeout=60).stdout.strip()
        if out:
            return out
        time.sleep(2)
    return ""


def main():
    # ---------- 登录 ----------
    for attempt in range(8):
        code_, body = req("POST", "/admin/v1/auth/sms-code", data={"phone": PHONE, "scene": "LOGIN"})
        if parse(body).get("code") == 0:
            print("sms-code 发送成功")
            break
        print("sms-code 限流，%ds 后重试..." % (15 * (attempt + 1)), body[:80])
        time.sleep(15)
    pcode = lastcode()
    if not pcode:
        print("FATAL: 日志未找到患者验证码"); sys.exit(1)
    code_, body = req("POST", "/admin/v1/auth/login/sms", data={"phone": PHONE, "smsCode": pcode})
    tok = (parse(body).get("data") or {}).get("accessToken", "")
    if not tok:
        print("FATAL: 患者登录失败", body[:200]); sys.exit(1)
    ok("患者登录 token 获取成功")
    H = {"Authorization": "Bearer " + tok}
    created = []

    # ---------- 量表清单 ----------
    code_, body = req("GET", "/patient/v1/assessment/scales", token=tok)
    rows = parse(body).get("data", [])
    code_ == 200 and len(rows) == 17 and ok("量表清单 17 份") or bad("量表清单异常", body, code_)

    # ---------- 题目序号 ----------
    code_, body = req("GET", "/patient/v1/assessment/scales/1", token=tok)
    d = parse(body).get("data", {})
    qs = d.get("questions", [])
    if qs and qs[0].get("no") == "1" and qs[8].get("no") == "9":
        ok("量表详情题目带题号（1~9）")
    else:
        bad("题目题号缺失", body, code_)

    # ---------- PFIQ-7 详情结构（矩阵） ----------
    code_, body = req("GET", "/patient/v1/assessment/scales/14", token=tok)
    d = parse(body).get("data", {})
    q = d.get("questions", [{}])[0] if d.get("questions") else {}
    if code_ == 200 and q.get("type") == "矩阵" and len(q.get("rows", [])) == 7 \
            and len(q.get("cols", [])) == 3 and len(q.get("options", [])) == 4:
        ok("PFIQ-7 矩阵结构 7行×3列×4选项")
    else:
        bad("PFIQ-7 结构异常", body, code_)

    # ---------- PSQI 详情结构（数值+矩阵+文本） ----------
    code_, body = req("GET", "/patient/v1/assessment/scales/16", token=tok)
    d = parse(body).get("data", {})
    types = [x.get("type") for x in d.get("questions", [])]
    mq = [x for x in d.get("questions", []) if x.get("type") == "矩阵"]
    m_ok = mq and len(mq[0].get("rows", [])) == 10 and len(mq[0].get("cols", [])) == 1
    if code_ == 200 and types.count("数值") == 4 and types.count("文本") == 1 and m_ok:
        ok("PSQI 结构 4数值+1矩阵(10行)+1文本")
    else:
        bad("PSQI 结构异常", body, code_)

    # ---------- PHQ-9 提交（全选"几乎天天"=27分 重度抑郁） ----------
    answers = [{"questionId": 1000 + n, "optionIds": [10000 + n * 100 + 4]} for n in range(1, 10)]
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 1, "answers": answers})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": answers})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    if det.get("totalScore") == 27 and "重度抑郁" in (det.get("interpretation") or "") \
            and (det.get("lines") or [{}])[0].get("label", "").startswith("1. "):
        ok("PHQ-9 总分27 解读重度抑郁（详情行带序号）")
    else:
        bad("PHQ-9 计分异常", body, code_)
    created.append(sid)

    # ---------- PHQ-9 必答校验（少答一题提交应被拦截） ----------
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 1, "answers": answers[:-1]})
    sid2 = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid2, token=tok, data={"answers": answers[:-1]})
    if parse(body).get("code") != 0 and "未完成" in body:
        ok("必答校验：少答一题被拦截（未完成）")
    else:
        bad("必答校验未生效", body, code_)
    created.append(sid2)

    # ---------- SAS 标准分（全部"相当多时间"：粗分55 标准分68.75 中度焦虑） ----------
    sas_answers = []
    for n in range(1, 21):
        sas_answers.append({"questionId": 3000 + n, "optionIds": [30000 + n * 100 + 3]})
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 3, "answers": sas_answers})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": sas_answers})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    if det.get("totalScore") == 55 and det.get("standardScore") == 68.75 and "中度焦虑" in (det.get("interpretation") or ""):
        ok("SAS 粗分55 标准分68.75 中度焦虑（含反向计分）")
    else:
        bad("SAS 计分异常", body, code_)
    created.append(sid)

    # ---------- IPSS（Q1-7 没有=0分 轻度；QOL 维度不计入总分） ----------
    ipss_answers = [{"questionId": 11000 + n, "optionIds": [110000 + n * 100 + 1]} for n in range(1, 8)]
    ipss_answers.append({"questionId": 11008, "optionIds": [110801]})
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 11, "answers": ipss_answers})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": ipss_answers})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    dims = det.get("dimensions") or []
    if det.get("totalScore") == 0 and "轻度" in (det.get("interpretation") or "") \
            and any("QOL" in (x.get("name") or "") for x in dims):
        ok("IPSS 总分0 轻度；QOL 维度单列不计总分")
    else:
        bad("IPSS 计分异常", body, code_)
    created.append(sid)

    # ---------- ICIQ-SF（单选+数值+多选：3+4+5=12） ----------
    icq = [
        {"questionId": 10001, "optionIds": [100104]},
        {"questionId": 10002, "optionIds": [100203]},
        {"questionId": 10003, "optionIds": [], "textValue": "5"},
        {"questionId": 10004, "optionIds": [100402, 100404]},
    ]
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 10, "answers": icq})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": icq})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    if det.get("totalScore") == 12:
        ok("ICIQ-SF 单选+数值+多选 总分12")
    else:
        bad("ICIQ-SF 计分异常", body, code_)
    created.append(sid)

    # ---------- PFIQ-7 矩阵（膀胱列前2行选"非常影响"=3：膀胱维度6 总分6） ----------
    pfiq = []
    for row_id in range(148001, 148008):
        for col_id in (149001, 149002, 149003):
            opt = 140104 if (col_id == 149001 and row_id <= 148002) else 140101
            pfiq.append({"questionId": 14001, "rowId": row_id, "colId": col_id, "optionIds": [opt]})
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 14, "answers": pfiq})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": pfiq})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    dims = {x.get("name"): x.get("score") for x in (det.get("dimensions") or [])}
    if det.get("totalScore") == 6 and dims.get("膀胱或者尿道") == 6 and dims.get("肠道或者直肠") == 0:
        ok("PFIQ-7 矩阵计分：膀胱6 肠道0 阴道0 总分6")
    else:
        bad("PFIQ-7 计分异常", body, code_)
    created.append(sid)

    # ---------- PSQI 自定义计分（22点上床/20分钟入睡/6点起/7小时/其余无 → 总分2） ----------
    psqi = [
        {"questionId": 16001, "optionIds": [], "textValue": "22"},
        {"questionId": 16002, "optionIds": [], "textValue": "20"},
        {"questionId": 16003, "optionIds": [], "textValue": "6"},
        {"questionId": 16004, "optionIds": [], "textValue": "7"},
        {"questionId": 16006, "optionIds": [], "textValue": ""},
        {"questionId": 16007, "optionIds": [160701]},
        {"questionId": 16008, "optionIds": [160801]},
        {"questionId": 16009, "optionIds": [160901]},
        {"questionId": 16010, "optionIds": [161001]},
    ]
    for row_id in range(168081, 168091):
        psqi.append({"questionId": 16005, "rowId": row_id, "colId": 169081, "optionIds": [160501]})
    code_, body = req("POST", "/patient/v1/assessment/submissions", token=tok, data={"scaleId": 16, "answers": psqi})
    sid = parse(body).get("data", {}).get("submissionId")
    code_, body = req("PUT", "/patient/v1/assessment/submissions/%s/submit" % sid, token=tok, data={"answers": psqi})
    code_, body = req("GET", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    det = parse(body).get("data", {})
    dims = {x.get("name"): x.get("score") for x in (det.get("dimensions") or [])}
    if det.get("totalScore") == 2 and "睡眠质量很好" in (det.get("interpretation") or "") \
            and len(dims) == 7 and dims.get("B 入睡时间") == 1 and dims.get("C 睡眠时间") == 1 and dims.get("D 睡眠效率") == 0:
        ok("PSQI 成分计分 A0 B1 C1 D0 E0 F0 G0 总分2 睡眠质量很好")
    else:
        bad("PSQI 计分异常", body, code_)
    created.append(sid)

    # ---------- 清理：删除本轮创建的填写记录 ----------
    for sid in created:
        if not sid:
            continue
        req("DELETE", "/patient/v1/assessment/submissions/%s" % sid, token=tok)
    ok("清理本轮 %d 条填写记录" % len([x for x in created if x]))

    print("=" * 40)
    print("PASS=%d FAIL=%d" % (PASS, FAIL))
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
