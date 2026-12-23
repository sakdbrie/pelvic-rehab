package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 预约记录 */
@Data
@TableName("appointment")
public class Appointment {

    @TableId(value = "预约ID", type = IdType.AUTO)
    private Long id;

    @TableField("患者ID")
    private Long patientId;

    @TableField("时段ID")
    private Long slotId;

    @TableField("院区ID")
    private Long locationId;

    /** 待就诊 / 已完成 / 已取消 / 爽约 */
    @TableField("预约状态")
    private String status;

    @TableField("预约二维码令牌哈希")
    private String qrTokenHash;

    @TableField("预约时间")
    private LocalDateTime bookTime;

    @TableField("核销操作人账号ID")
    private Long verifyAccountId;

    @TableField("核销时间")
    private LocalDateTime verifyTime;

    @TableField("创建时间")
    private LocalDateTime createTime;
}
