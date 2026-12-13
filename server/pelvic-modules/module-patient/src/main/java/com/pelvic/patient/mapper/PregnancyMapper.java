package com.pelvic.patient.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pelvic.patient.entity.Pregnancy;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface PregnancyMapper extends BaseMapper<Pregnancy> {

    /** 按妊娠序号取一条（患者端 19 页只维护序号=1 的最新一次） */
    @Select("SELECT 妊娠记录ID AS id, 患者ID AS patientId, 妊娠序号 AS pregnancyNo, 妊娠结局 AS outcome, "
            + "孕前体重kg AS preWeightKg, 产前体重kg AS prenatalWeightKg, 孕期增重kg AS weightGainKg, "
            + "睡觉体位 AS sleepPosition, 尿失禁 AS incontinence, 大便情况 AS stool, 血压情况 AS bloodPressure, "
            + "血糖情况 AS bloodSugar, 甲状腺功能 AS thyroidFunction, 腰背痛VAS AS backPainVas, "
            + "耻骨疼痛VAS AS pubicPainVas, 下肢疼痛VAS AS lowerLimbPainVas, 妊娠反应等级 AS reactionLevel, "
            + "会阴瘙痒 AS perinealItching, 饮食情况 AS diet, 性生活 AS sexLife, 分娩日期 AS deliveryDate, "
            + "分娩方式 AS deliveryMethod, 会阴情况 AS perineumCondition, 无痛分娩 AS painlessDelivery, "
            + "头位正常分娩 AS cephalicDelivery, 助产方式 AS deliveryAssist, 胎儿出生体重kg AS babyBirthWeightKg, "
            + "备注 AS remark, 逻辑删除 AS deleted, 创建时间 AS createTime, 更新时间 AS updateTime "
            + "FROM pregnancy WHERE 患者ID = #{patientId} AND 妊娠序号 = #{pregnancyNo} AND 逻辑删除 = 0 LIMIT 1")
    Pregnancy selectByPatientAndNo(Long patientId, Integer pregnancyNo);
}
