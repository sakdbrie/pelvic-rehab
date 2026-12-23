# token 指标自动记录器

把「每轮 prompt 过后」的 token 指标自动记录到 `docs/token异常消耗指标.xlsx`，替代手工填表。

## 原理

- 数据源：Claude Code 每个窗口自动落盘的会话记录 `~/.claude/projects/<项目>/<session-uuid>.jsonl`（每个窗口一个文件，每条 assistant 消息带 usage：input / output / cache_read / cache_write / thinking）。
- 自动触发：项目 `.claude/settings.local.json` 里配了 **Stop hook**——每轮结束 Claude Code 自动调用本脚本，把该会话最新一轮指标 upsert 到 `turn_log.csv`（幂等，可重复触发）。
- 汇入表格：手动执行 `--merge`，把 CSV 增量合并进 xlsx（按 `完整会话id+turn` 去重，不会重复追加）。

## 命令

```bash
# 自动：Stop hook 每轮触发（无需手动）
# 回溯历史：把项目下全部会话补录进 CSV
python tools/token-metrics/recorder.py --backfill

# 合并进指标表格（表格被 Excel 打开时先关闭，否则保存失败）
python tools/token-metrics/recorder.py --merge

# 只保留指定日期之后的记录：设置并应用一次，之后 --merge 自动沿用
python tools/token-metrics/recorder.py --merge --since 2026-12-20
python tools/token-metrics/recorder.py --merge --since clear   # 恢复全量
```

## 字段对照（xlsx usage sheet）

| xlsx 列 | 来源 | 说明 |
|---|---|---|
| window | 完整 36 位会话 uuid | 与 turn_log.csv 的 `session` 列一致，可在 `~/.claude/projects/` 下按此 id 找到对应窗口的 transcript |
| turn | 该会话内用户 prompt 序号 | 被打断的空轮不记，可能出现跳号（如 0,1,3） |
| input / output / cache read / cache write | transcript usage | 网关为缓存式计费：**input=该请求新增的未缓存部分（增量，不含历史）；cache_read=从缓存读取的完整历史上下文**；两者之和≈请求实际携带的上下文。input 与 cache 以 k 为单位、1 位小数；output 为原始 token 数 |
| requests | 该轮 assistant 消息数（不含 compaction 合成消息） | |
| use model | 该轮主模型（requestedModel，去掉 `[1m]` 后缀） | |
| Total duration(wall) | prompt 时间戳 → 最后一个响应事件 | 不含你输入下一条的等待时间 |
| context sheet 的 tokens / tokens(%) / Free space | 该轮第一个主请求的 input+cache_read | ≈ 该轮开始时的完整上下文大小，与 `/context` 的 tokens 同口径；`/usage` 是全会话累计，不要与单轮行直接比较 |

## 指标口径：每轮算什么、为什么和 /context /usage 不一样

**网关是缓存式计费**（Anthropic 同款口径），每条请求上报的数字拆成两部分：

- `input` = 该请求**新增的未缓存部分（增量）**，不含历史。一轮的 input 列 = 该轮所有请求的增量之和 → 只反映这一轮新产生的内容。
- `cache_read` = 从缓存读取的**完整历史上下文**。每个请求都会重读一遍当时的历史，所以一轮的 cache_read ≈ 请求数 × 当时上下文大小 → **历史都算在这里**。
- `input + cache_read` ≈ 该请求实际携带的上下文总量；一列 `cache_read / requests` ≈ 当时的上下文大小（可用 `/context` 验证）。
- `output`、`requests` 只算那一轮；`wall` 为该轮 prompt → 最后响应的时间。

**与 `/context` 对比**：`/context` 是「现在这一刻」的客户端视角全量上下文；记录表是「每轮结束那一刻」的网关计费视角拆分数，两者时点不同、口径不同。实测验证：某次 `/context` 显示 169.3k，同时每个请求的 cache_read 为 169472，几乎一致。

**与 `/usage` 对比**：`/usage` 是**全会话累计**（所有轮次之和），单轮行当然比它小得多；核对时应把多轮相加再比（且不含 compaction 合成消息等少量项）。

**对照习惯**：某一轮当时上下文多大 → 看 context sheet 的 `tokens` 列；全会话总消耗 → `/usage`；现在这一刻 → `/context`。

## 不能自动填的列

- **Estimated cost / cost(v4-*) **：transcript 里没有价格。把两个模型价目表填进 `recorder.py` 顶部的 `PRICING`（美元/每百万 token，input / output / cache_read 三项）后自动计算。
- **Total duration(API)**：transcript 无逐请求耗时。可用 claude-tap 或网关日志补。
- **Total code changes**：需结合 git diff，留空。
- **context sheet 的 System prompt / tools / MCP / memory / skills / Messages**：只有 `/context` 命令能看分项，合并时留空。
- **prompt记录 sheet**：合并时自动从 turn_log.csv 补全每轮的 prompt 预览（前 60 字，方便对照窗口）。

## 已知口径

- `--since` 只影响 xlsx 展示：turn_log.csv 永远保留全量原始记录，清掉的旧行随时可用 `--since clear` 恢复。
- 你表格里 cache write 恒为 0 与原始数据一致（网关从未上报 `cache_creation_input_tokens`），不是采集误差。
- flash 的消耗在 transcript 里（`isSidechain` 的后台模型消息），已按模型名拆分计入。
- 手填行（网关后台口径）与自动行（transcript 口径）对 flash 的统计可能差一倍以上（如 28 请求 vs 61 请求），应以 transcript 为准核对网关账单。

## 异常排查：claude-tap 配合使用

日常用 hook 自动记账；发现异常轮次（requests 激增、cache read 暴涨）后，用 claude-tap 复现该会话看逐请求明细：

```bash
claude-tap                  # 启动 Claude Code + 本地流量查看器（dashboard 端口 19527）
claude-tap dashboard        # 浏览历史 trace（默认保留 50 个会话）
claude-tap export <trace>.jsonl -o report.html   # 导出单会话报告
```

注意：只有从 claude-tap 启动的窗口才会被它记录，直开的窗口它看不到（这正是日常记录不用它的原因）。
