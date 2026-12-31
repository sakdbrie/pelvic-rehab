package com.pelvic.job.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.job.entity.AlertLite;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface JobAlertMapper extends BaseMapper<AlertLite> {
}
