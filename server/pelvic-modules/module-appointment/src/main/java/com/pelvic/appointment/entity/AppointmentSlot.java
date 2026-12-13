package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 可预约时段（固定 40 分钟网格，首次查询时按需生成） */
@Data
@TableName("appointment_slot")
public class AppointmentSlot {

    @TableId(value = "时段ID", type = IdType.AUTO)
    private Long id;

    @TableField("项目ID")
    private Long itemId;

    @TableField("开始时间")
    private LocalDateTime startTime;

    @TableField("结束时间")
    private LocalDateTime endTime;

    @TableField("可预约人数")
    private Integer capacity;

    @TableField("已预约人数")
    private Integer bookedCount;

    /** 开放 / 关闭 */
    @TableField("时段状态")
    private String status;
}
