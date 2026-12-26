package com.pelvic.job.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** 定时任务开关（推送扫描/训练提醒/导尿超时扫描，间隔与 cron 见 application.yml pelvic.job） */
@Configuration
@EnableScheduling
public class JobConfig {
}
