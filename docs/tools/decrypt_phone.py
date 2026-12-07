# -*- coding: utf-8 -*-
"""
手机号解密小工具（本地开发用）

用法：
  1. 双击 解密手机号.bat（或运行 python decrypt_phone.py）：
     列出本机 pelvic_rehab 库全部账号的手机号明文
  2. 传入一个密文参数，解密单个手机号：
     python decrypt_phone.py "/TMnd4h/rmF5SiJmsSyT3MC0xmCuiQwWywGRDSBILek="

说明：
  - AES 密钥与数据库密码从 server/pelvic-boot/src/main/resources 的
    application.yml / application-local.yml 读取，与后端保持一致；
    读不到时使用开发默认密钥、数据库密码留空（mysql 会提示输入）
  - 仅供本地开发排查使用，勿用于生产环境
"""
import base64
import os
import re
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
SERVER_RES = os.path.normpath(os.path.join(
    SCRIPT_DIR, "..", "..", "server", "pelvic-boot", "src", "main", "resources"))

DEFAULT_AES_KEY = "cGVsdmljLXJlaGFiLTE2IQ=="  # pelvic-rehab-16!（开发默认密钥）


def read_config():
    """从后端配置读取 AES 密钥与数据库密码（与后端同款配置，改密钥后自动跟随）"""
    aes_key = DEFAULT_AES_KEY
    db_pwd = ""
    yml = os.path.join(SERVER_RES, "application.yml")
    if os.path.exists(yml):
        text = open(yml, encoding="utf-8").read()
        m = re.search(r"aes-key:\s*(\S+)", text)
        if m:
            aes_key = m.group(1).strip()
    local = os.path.join(SERVER_RES, "application-local.yml")
    if os.path.exists(local):
        text = open(local, encoding="utf-8").read()
        m = re.search(r"password:\s*(\S+)", text)
        if m:
            db_pwd = m.group(1).strip()
    return aes_key, db_pwd


def decrypt(cipher, aes_key):
    """AES/CBC/PKCS5 解密（IV 为密文前 16 字节，与后端 AesEncryptor 一致）"""
    try:
        from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
    except ImportError:
        print("缺少 cryptography 库，请先执行：pip install cryptography")
        sys.exit(1)
    raw = base64.b64decode(cipher)
    dec = Cipher(algorithms.AES(base64.b64decode(aes_key)), modes.CBC(raw[:16])).decryptor()
    pt = dec.update(raw[16:]) + dec.finalize()
    return pt[:-pt[-1]].decode("utf-8")


def list_phones(aes_key, db_pwd):
    """通过本机 mysql 客户端列出库内全部账号手机号明文"""
    cmd = ["mysql", "-uroot", "-h", "localhost", "--default-character-set=utf8mb4"]
    if db_pwd:
        cmd += ["-p" + db_pwd]
    cmd += ["-N", "pelvic_rehab", "-e",
            "SELECT 账号ID, 昵称, 手机号密文, 账号状态 FROM account ORDER BY 账号ID"]
    out = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if out.returncode != 0:
        print("查询失败（请确认本机 MySQL 已启动、mysql 命令在 PATH 中）：")
        print(out.stderr.strip())
        return 1
    print(f"{'账号ID':<8}{'昵称':<16}{'手机号':<16}{'状态'}")
    print("-" * 52)
    for line in out.stdout.strip().splitlines():
        parts = [p.strip() for p in line.split("\t")]
        if len(parts) < 3:
            continue
        try:
            phone = decrypt(parts[2], aes_key)
        except Exception:
            phone = "(解密失败)"
        status = parts[3] if len(parts) > 3 else ""
        print(f"{parts[0]:<8}{parts[1]:<16}{phone:<16}{status}")
    return 0


if __name__ == "__main__":
    aes_key, db_pwd = read_config()
    if len(sys.argv) > 1:
        try:
            print(decrypt(sys.argv[1], aes_key))
        except Exception as e:
            print("解密失败（密文格式错误或密钥不匹配）：", e)
    else:
        sys.exit(list_phones(aes_key, db_pwd))
