#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Claude Code 每轮 token 指标自动记录器
====================================
数据源：Claude Code 每个窗口自动落盘的会话记录
  ~/.claude/projects/<项目>/<session-uuid>.jsonl
（每条 assistant 消息带 usage：input / output / cache_read / cache_write / thinking）

三种用法：
  1) 自动（Stop hook 调用，每轮结束自动触发）：
        python recorder.py          # 从 stdin JSON 读 transcript_path / session_id
  2) 手动回溯某个会话：
        python recorder.py <transcript.jsonl>
  3) 合并进指标表格：
        python recorder.py --merge  # 把 turn_log.csv 并入 docs/token异常消耗指标.xlsx

说明见同目录 README.md。
"""
import argparse
import csv
import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CSV = os.path.join(HERE, "turn_log.csv")
DEFAULT_XLSX = os.path.join(
    HERE, "..", "..", "docs", "token异常消耗指标.xlsx")
DEFAULT_XLSX = os.path.normpath(DEFAULT_XLSX)
ERROR_LOG = os.path.join(HERE, "recorder_errors.log")
SINCE_FILE = os.path.join(HERE, "since_date.txt")

# ===== 价目表（美元 / 每百万 token）。填入后 cost 列会自动计算；留空则 cost 列为空 =====
# 格式: {"v4-pro": {"input": x, "output": y, "cache_read": z}, "v4-flash": {...}}
PRICING = {}

GROUPS = ("pro", "flash", "other")
METRICS = ("input", "output", "cache_read", "cache_write")

CSV_FIELDS = (
    ["session", "turn", "timestamp", "prompt_preview",
     "requests", "use_model", "wall_s",
     "context_tokens", "free_space", "thinking_tokens", "synthetic_msgs"]
    + [f"{g}_{m}" for g in GROUPS for m in METRICS]
)


def _ts(e):
    t = e.get("timestamp")
    if not t:
        return None
    try:
        return datetime.fromisoformat(str(t).replace("Z", "+00:00"))
    except ValueError:
        return None


def _text(c):
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        parts = []
        for b in c:
            if isinstance(b, dict) and b.get("type") == "text":
                parts.append(b.get("text", ""))
        return "\n".join(parts)
    return ""


def _group(model):
    if "flash" in model:
        return "flash"
    if "pro" in model:
        return "pro"
    return "other"


def parse_turns(path):
    """把一个会话 transcript 解析成轮次列表（每条人类 prompt = 一轮）。"""
    events = []
    with open(path, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                events.append(json.loads(line))
            except json.JSONDecodeError:
                continue

    idxs = []
    for i, e in enumerate(events):
        if e.get("type") == "user" and not e.get("isMeta"):
            m = e.get("message") or {}
            if m.get("role") == "user" and _text(m.get("content", "")).strip():
                idxs.append(i)

    turns = []
    for n, i in enumerate(idxs):
        j = idxs[n + 1] if n + 1 < len(idxs) else len(events)
        seg = events[i:j]
        u = events[i]
        usage = defaultdict(int)
        requests = 0
        synth = 0
        thinking = 0
        ctx = 0
        use_model = ""
        last_ts = _ts(u)
        for e in seg:
            if e.get("type") != "assistant":
                if e.get("type") == "system":
                    ts = _ts(e)
                    if ts:
                        last_ts = ts
                continue
            m = e.get("message") or {}
            model = m.get("model") or ""
            uu = m.get("usage") or {}
            if model == "<synthetic>":
                synth += 1
                continue
            requests += 1
            g = _group(model)
            usage[(g, "input")] += uu.get("input_tokens", 0) or 0
            usage[(g, "output")] += uu.get("output_tokens", 0) or 0
            usage[(g, "cache_read")] += uu.get("cache_read_input_tokens", 0) or 0
            usage[(g, "cache_write")] += uu.get("cache_creation_input_tokens", 0) or 0
            od = uu.get("output_tokens_details") or {}
            thinking += od.get("thinking_tokens", 0) or 0
            if ctx == 0 and not e.get("isSidechain"):
                # 网关是缓存式计费：input=增量、cache_read=历史缓存。
                # 该轮第一个主请求的 input+cache_read ≈ 当时的完整上下文大小。
                ctx = (uu.get("input_tokens", 0) or 0) + (uu.get("cache_read_input_tokens", 0) or 0)
            if not e.get("isSidechain"):
                use_model = (e.get("requestedModel") or model)
                use_model = use_model.replace("[1m]", "").replace("[200k]", "")
            ts = _ts(e)
            if ts:
                last_ts = ts

        if requests == 0 and synth == 0:
            continue  # 空轮（被打断且无输出）不记
        ts_u = _ts(u)
        wall = (last_ts - ts_u).total_seconds() if (last_ts and ts_u) else None
        row = {
            "session": os.path.basename(path).replace(".jsonl", ""),
            "turn": n,
            "timestamp": ts_u.strftime("%Y-%m-%d %H:%M:%S") if ts_u else "",
            "prompt_preview": _text(u.get("message", {}).get("content", ""))[:60].replace("\n", " "),
            "requests": requests,
            "use_model": use_model,
            "wall_s": round(wall, 1) if wall is not None else "",
            "context_tokens": ctx,
            "free_space": 1000000 - ctx if ctx else "",
            "thinking_tokens": thinking,
            "synthetic_msgs": synth,
        }
        for g in GROUPS:
            for mt in METRICS:
                row[f"{g}_{mt}"] = usage[(g, mt)]
        turns.append(row)
    return turns


def load_csv(path):
    rows = {}
    if not os.path.exists(path):
        return rows
    with open(path, encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            key = (r.get("session", ""), int(r.get("turn", -1)))
            if key[0]:
                rows[key] = r
    return rows


def save_csv(path, rows):
    with open(path, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=CSV_FIELDS)
        w.writeheader()
        for _, r in sorted(rows.items(), key=lambda kv: (kv[0][0], kv[0][1])):
            w.writerow({k: r.get(k, "") for k in CSV_FIELDS})


def upsert_transcript(transcript_path, csv_path):
    turns = parse_turns(transcript_path)
    if not turns:
        return 0
    rows = load_csv(csv_path)
    for t in turns:
        rows[(t["session"], t["turn"])] = t
    save_csv(csv_path, rows)
    return len(turns)


def backfill(project_dir, csv_path):
    import glob
    n = 0
    for f in sorted(glob.glob(os.path.join(project_dir, "*.jsonl"))):
        try:
            n += upsert_transcript(f, csv_path)
        except Exception as exc:  # noqa: BLE001
            _log_err(f"backfill {f}: {exc}")
    return n


def _num(v):
    """CSV 里的数值都是字符串，统一转 float；空/无效返回 0。"""
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def _cost(group, row):
    """按 PRICING 计算某模型组的美元成本；无价目表返回 ""。"""
    p = PRICING.get(group) or PRICING.get(f"v4-{group}")
    if not p:
        return ""
    total = (_num(row.get(f"{group}_input", 0)) * p.get("input", 0)
             + _num(row.get(f"{group}_output", 0)) * p.get("output", 0)
             + _num(row.get(f"{group}_cache_read", 0)) * p.get("cache_read", 0)) / 1e6
    return round(total, 4)


def _fmt_dur(sec):
    if sec in ("", None):
        return ""
    try:
        sec = int(float(sec))
    except (TypeError, ValueError):
        return ""
    return f"{sec // 60}m{sec % 60}s"


def _fmt_k(v):
    """token 数 → 以 k 为单位、1 位小数的展示值（与表格既有风格一致）。"""
    if v in ("", None):
        return ""
    try:
        return round(float(v) / 1000, 1)
    except (TypeError, ValueError):
        return ""


def _valid_since(s):
    return re.fullmatch(r"\d{4}-\d{2}-\d{2}", s) is not None


def load_since():
    """读持久化的 --since 日期；无则 None。"""
    try:
        with open(SINCE_FILE, encoding="utf-8") as fh:
            s = fh.read().strip()
        return s if _valid_since(s) else None
    except OSError:
        return None


def save_since(s):
    with open(SINCE_FILE, "w", encoding="utf-8") as fh:
        fh.write(s)


def merge_to_xlsx(csv_path, xlsx_path, since=None):
    import openpyxl
    all_rows = load_csv(csv_path)
    if not all_rows:
        print("turn_log.csv 为空，先跑一次回溯或等 hook 记录。")
        return
    if since is not None and not _valid_since(since):
        print(f"!! --since 格式应为 YYYY-MM-DD，收到: {since!r}，已取消操作。")
        return
    rows = ({k: r for k, r in all_rows.items()
             if r.get("timestamp", "")[:10] >= since} if since else all_rows)
    wb = openpyxl.load_workbook(xlsx_path)
    ws = wb["usage"]
    # 现有行的 (window, turn) 键，防止重复追加
    existing = set()
    for r in ws.iter_rows(min_row=2, values_only=True):
        if r[0] is not None and r[1] is not None:
            existing.add((str(r[0]), int(r[1])))
    new_rows = []
    for (sess, turn), r in sorted(rows.items(),
                                  key=lambda kv: (kv[1].get("timestamp", ""), kv[0][0], kv[0][1])):
        win = sess  # 完整 36 位会话 uuid，与 turn_log.csv 的 session 列一致
        if (win, turn) in existing:
            continue
        total_cost = ""
        costs = [_cost(g, r) for g in ("pro", "flash")]
        if all(c != "" for c in costs):
            total_cost = round(sum(costs), 4)
        new_rows.append([
            win, turn, total_cost,
            "",  # Total duration(API)：transcript 无逐请求耗时，留空
            _fmt_dur(r.get("wall_s", "")),
            "",  # Total code changes：留空（可结合 git diff 手动填）
            _fmt_k(r.get("pro_input", "")), r.get("pro_output", ""),
            _fmt_k(r.get("pro_cache_read", "")), _fmt_k(r.get("pro_cache_write", "")),
            costs[0],
            _fmt_k(r.get("flash_input", "")), r.get("flash_output", ""),
            _fmt_k(r.get("flash_cache_read", "")), _fmt_k(r.get("flash_cache_write", "")),
            costs[1],
            r.get("requests", ""), r.get("use_model", ""),
        ])
        existing.add((win, turn))
    for row in new_rows:
        ws.append(row)
    # context sheet：只填可推导的列（tokens / tokens% / Free space）
    try:
        ws2 = wb["context"]
        existing_map = {}
        for i, r in enumerate(ws2.iter_rows(min_row=2), start=2):
            if r[0].value is not None and r[1].value is not None:
                existing_map[(str(r[0].value), int(r[1].value))] = i
        updated = 0
        for (sess, turn), r in sorted(rows.items(),
                                      key=lambda kv: (kv[1].get("timestamp", ""), kv[0][0], kv[0][1])):
            win = sess  # 完整 36 位会话 uuid
            if not _num(r.get("context_tokens", "")):
                continue
            ctx_tok = int(_num(r["context_tokens"]))
            pct = round(ctx_tok / 1000000 * 100, 2)
            free = _num(r.get("free_space", "")) or ""
            synth = _num(r.get("synthetic_msgs", "")) or ""
            if (win, turn) in existing_map:
                row = ws2[existing_map[(win, turn)]]
                row[0].value, row[1].value = win, turn
                row[2].value = ctx_tok
                row[3].value = pct
                if free:
                    row[10].value = free
                if synth:
                    row[11].value = synth
                updated += 1
            else:
                ws2.append([
                    win, turn, ctx_tok, pct,
                    "", "", "", "", "", "",  # System prompt/tools/MCP/memory/skills/messages 需 /context
                    free, synth,
                ])
        if updated:
            print(f"context 更新 {updated} 行")
    except KeyError:
        pass
    # prompt记录 sheet：自动补全每轮 prompt 预览（前 60 字）
    try:
        ws3 = wb["prompt记录"]
        have = set()
        for r in ws3.iter_rows(min_row=2, values_only=True):
            if r[0] is not None and r[1] is not None:
                have.add((str(r[0]), int(r[1])))
        added_p = 0
        for (sess, turn), r in sorted(rows.items(),
                                      key=lambda kv: (kv[1].get("timestamp", ""), kv[0][0], kv[0][1])):
            if (sess, turn) not in have:
                ws3.append([sess, turn, r.get("prompt_preview", "")])
                have.add((sess, turn))
                added_p += 1
        if added_p:
            print(f"prompt记录补全 {added_p} 行")
    except KeyError:
        pass
    # --since：清掉表格里早于指定日期的行（CSV 全量日志不受影响，可随时恢复）
    if since:
        for sheet_name in ("usage", "context", "prompt记录"):
            wsx = wb[sheet_name] if sheet_name in wb.sheetnames else None
            if wsx is None:
                continue
            del_rows = []
            for i, r in enumerate(wsx.iter_rows(min_row=2), start=2):
                win, turn = r[0].value, r[1].value
                if win is None or turn is None:
                    continue
                key = (str(win), int(turn))
                if key in all_rows and all_rows[key].get("timestamp", "")[:10] < since:
                    del_rows.append(i)
            for idx in sorted(del_rows, reverse=True):
                wsx.delete_rows(idx)
            if del_rows:
                print(f"{sheet_name}: 清掉 {len(del_rows)} 行早于 {since} 的记录")
    try:
        wb.save(xlsx_path)
    except PermissionError:
        print("!! 保存失败：xlsx 正被 Excel 占用，请关闭表格后重跑 --merge。")
        return
    print(f"已并入 {len(new_rows)} 行新数据 -> {xlsx_path}")


def _log_err(msg):
    try:
        with open(ERROR_LOG, "a", encoding="utf-8") as fh:
            fh.write(f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {msg}\n")
    except Exception:  # noqa: BLE001
        pass


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("transcript", nargs="?", help="transcript jsonl 路径（不传则从 stdin JSON 读取）")
    ap.add_argument("--csv", default=DEFAULT_CSV)
    ap.add_argument("--merge", action="store_true", help="把 CSV 合并进指标 xlsx")
    ap.add_argument("--xlsx", default=DEFAULT_XLSX)
    ap.add_argument("--since", help="只保留该日期（YYYY-MM-DD，含当天）之后的记录并清掉更早的行；会记住，之后 --merge 自动沿用；--since clear 恢复全量")
    ap.add_argument("--backfill", action="store_true", help="回溯项目目录下全部会话")
    args = ap.parse_args(argv)

    if args.merge:
        since = args.since
        if since == "clear":
            try:
                os.remove(SINCE_FILE)
            except OSError:
                pass
            since = None
            print("已清除记住的日期，恢复全量。")
        elif since is not None:
            if not _valid_since(since):
                print(f"!! --since 格式应为 YYYY-MM-DD，收到: {since!r}，已取消操作。")
                return
            save_since(since)
            print(f"已记住日期：只保留 {since} 之后的记录。")
        else:
            since = load_since()
            if since:
                print(f"使用记住的日期 {since}（--since clear 可恢复全量）。")
        merge_to_xlsx(args.csv, args.xlsx, since=since)
        return

    if args.backfill:
        project_dir = os.path.dirname(args.transcript) if args.transcript else os.path.join(
            os.path.expanduser("~"), ".claude", "projects",
            "D--Project-pelvic-floor-rehabilitation-pelvic-rehab")
        n = backfill(project_dir, args.csv)
        print(f"回溯完成，共 {n} 轮。")
        return

    path = args.transcript
    if not path:
        # hook 模式：从 stdin JSON 读 transcript_path
        try:
            data = json.load(sys.stdin)
        except Exception:  # noqa: BLE001
            data = {}
        path = data.get("transcript_path") or os.environ.get("CLAUDE_TRANSCRIPT_PATH") or ""
    if not path or not os.path.exists(path):
        _log_err(f"no transcript: {path!r}")
        return
    try:
        upsert_transcript(path, args.csv)
    except Exception as exc:  # noqa: BLE001
        _log_err(f"{path}: {exc}")


if __name__ == "__main__":
    main(sys.argv[1:])
