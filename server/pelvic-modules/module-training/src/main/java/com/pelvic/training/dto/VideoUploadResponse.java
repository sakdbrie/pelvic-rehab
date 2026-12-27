package com.pelvic.training.dto;

import lombok.Data;

/** 训练视频上传结果（医生端 24 页上传/重新上传视频） */
@Data
public class VideoUploadResponse {

    /** 视频站内相对地址（/files/training/videos/yyyyMM/uuid.ext），保存训练内容时作为 url 字段提交 */
    private String url;

    /** 文件大小（字节） */
    private long size;
}
