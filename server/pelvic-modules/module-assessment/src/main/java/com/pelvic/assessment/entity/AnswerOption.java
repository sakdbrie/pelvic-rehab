package com.pelvic.assessment.entity;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 答案所选选项（多选） */
@Data
@TableName("answer_option")
public class AnswerOption {

    @TableField("答案ID")
    private Long answerId;

    @TableField("选项ID")
    private Long optionId;

    @TableField("创建时间")
    private LocalDateTime createTime;
}
