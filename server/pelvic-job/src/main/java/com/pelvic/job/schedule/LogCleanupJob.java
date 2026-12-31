package com.pelvic.job.schedule;

import com.pelvic.job.config.JobProperties;
import com.pelvic.job.mapper.JobMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * 日志定期清理：按保留天数分批物理删除过期日志，避免日志表无限增长。
 * 保留策略（可在 application.yml pelvic.job.* 调整）：
 * - sys_error_log：30 天（排障用）
 * - sys_operate_log：VIEW 90 天 / 写操作 365 天（审计留痕）
 * - sys_login_log：180 天（网络日志合规留存不少于 6 个月）
 * 分批 DELETE（LIMIT 1000）避免长事务锁表。
 */
@Slf4j
@Component
public class LogCleanupJob {

    private static final int BATCH_SIZE = 1000;
    /** 单次任务最多清理批次数（防止极端情况长时间运行） */
    private static final int MAX_BATCHES = 500;

    @Autowired
    private JobMapper jobMapper;
    @Autowired
    private JobProperties properties;

    @Scheduled(cron = "${pelvic.job.log-cleanup-cron:0 0 3 * * ?}")
    public void run() {
        LocalDateTime now = LocalDateTime.now();
        int error = cleanup("sys_error_log",
                now.minusDays(properties.getErrorLogRetentionDays()),
                (cutoff, batch) -> jobMapper.deleteErrorLogsBefore(cutoff, batch));
        int opView = cleanup("sys_operate_log(VIEW)",
                now.minusDays(properties.getOperateViewRetentionDays()),
                (cutoff, batch) -> jobMapper.deleteViewOperateLogsBefore(cutoff, batch));
        int opWrite = cleanup("sys_operate_log(写操作)",
                now.minusDays(properties.getOperateWriteRetentionDays()),
                (cutoff, batch) -> jobMapper.deleteWriteOperateLogsBefore(cutoff, batch));
        int login = cleanup("sys_login_log",
                now.minusDays(properties.getLoginLogRetentionDays()),
                (cutoff, batch) -> jobMapper.deleteLoginLogsBefore(cutoff, batch));
        log.info("日志清理完成 error={} operateView={} operateWrite={} login={}", error, opView, opWrite, login);
    }

    @FunctionalInterface
    private interface BatchDeleter {
        int delete(LocalDateTime cutoff, int batch);
    }

    private int cleanup(String name, LocalDateTime cutoff, BatchDeleter deleter) {
        int total = 0;
        try {
            for (int i = 0; i < MAX_BATCHES; i++) {
                int n = deleter.delete(cutoff, BATCH_SIZE);
                total += n;
                if (n < BATCH_SIZE) {
                    break;
                }
                Thread.sleep(50);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("日志清理失败 table={} totalDeleted={}", name, total, e);
        }
        return total;
    }
}
