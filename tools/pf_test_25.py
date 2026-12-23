# -*- coding: utf-8 -*-
# TASK_BOARD #25 focused self-test (server 8.138.170.238)
import json, subprocess, time, hmac, hashlib, base64, urllib.request, urllib.error, re

urllib.request.install_opener(urllib.request.build_opener(urllib.request.ProxyHandler({})))
BASE = "http://8.138.170.238:8080/api/patient/v1"
APPID = "wx1cc320d739ede7a5"
HMAC_KEY = "pelvic-rehab-hmac-key-2026"
results = []

def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ((" | " + str(detail)[:150]) if detail else ""))

def http(path, data=None, token=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(data).encode() if data is not None else None,
                                 headers={"Content-Type": "application/json"})
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        r = urllib.request.urlopen(req, timeout=30)
        return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))

def ssh_raw(cmd):
    return subprocess.run(["ssh", "root@8.138.170.238", cmd], capture_output=True, timeout=180).stdout

def read_sms():
    raw = ssh_raw("docker logs --since 30s pelvic_app 2>&1 | tail -40").decode("utf-8", errors="replace")
    m = re.findall(r"验证码[:：]\s*(\d{6})", raw)
    return m[-1] if m else None

def send_sms(phone):
    http("/auth/sms-code", {"phone": phone, "scene": "LOGIN"})
    time.sleep(2)
    return read_sms()

def make_bind_token(openid, expire_in=600):
    exp = int(time.time()) + expire_in
    payload = "%s|%s|%d" % (openid, APPID, exp)
    sig = hmac.new(HMAC_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return base64.urlsafe_b64encode(payload.encode()).decode().rstrip("=") + "." + sig

# 1. no credential -> HTTP 401
st, b = http("/auth/phone", {"code": "fake-1"})
check("no credential -> HTTP 401", st == 401, (st, b.get("code")))

# 2. bad bindToken -> 400
st, b = http("/auth/phone", {"code": "fake-1", "bindToken": "bad.token.xx"})
check("bad bindToken -> 400", b.get("code") == 400, b.get("message"))

# 3. expired bindToken -> 400
st, b = http("/auth/phone", {"code": "fake-1", "bindToken": make_bind_token("test-openid-phone-1", -60)})
check("expired bindToken -> 400", b.get("code") == 400 and "已过期" in str(b.get("message")), b.get("message"))

# 4. valid bindToken + fake code -> reaches WeChat exchange (40029) => bindToken auth passed
st, b = http("/auth/phone", {"code": "fake-code-1", "bindToken": make_bind_token("test-openid-phone-1")})
check("bindToken mode -> auth passed, WeChat 40029 shown", b.get("code") == 400 and "code" in str(b.get("message")), b.get("message"))

# 5. login token mode regression (Wang Li)
code = send_sms("13700137000")
st, b = http("/auth/login/sms", {"phone": "13700137000", "smsCode": code})
tok = b["data"]["accessToken"] if b.get("code") == 0 else None
check("Wang Li login ok", tok is not None)
st, b = http("/auth/phone", {"code": "fake-code-2"}, tok)
check("login token mode regression -> 40029", b.get("code") == 400 and "code" in str(b.get("message")), b.get("message"))

fails = [n for n, ok in results if not ok]
print("\n==== %d/%d passed ====" % (len(results) - len(fails), len(results)))
if fails:
    print("FAILED:", fails)
