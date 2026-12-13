package com.pelvic.appointment.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

/** 院区 */
@Data
@TableName("clinic_location")
public class ClinicLocation {

    @TableId(value = "院区ID", type = IdType.AUTO)
    private Long id;

    @TableField("院区名称")
    private String name;

    @TableField("地址")
    private String address;

    @TableField("是否启用")
    private Boolean enabled;
}
