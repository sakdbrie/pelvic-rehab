package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;

/** 排班例外（手动开放/关闭日期，医生端 29 页） */
@Data
@TableName("schedule_exception")
public class ScheduleException {

    @TableId(value = "排班例外ID", type = IdType.AUTO)
    private Long id;

    @TableField("例外日期")
    private LocalDate date;

    @TableField("是否开放预约")
    private Boolean open;

    @TableField("例外说明")
    private String note;

    @TableField("操作账号ID")
    private Long operatorAccountId;
}
