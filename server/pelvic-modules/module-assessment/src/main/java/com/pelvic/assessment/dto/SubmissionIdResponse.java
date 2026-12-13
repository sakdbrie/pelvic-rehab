package com.pelvic.assessment.dto;

import lombok.Data;

/** 保存草稿返回 */
@Data
public class SubmissionIdResponse {

    private Long submissionId;

    public SubmissionIdResponse(Long submissionId) {
        this.submissionId = submissionId;
    }
}
