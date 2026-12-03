# 康复管理系统自动化测试 V2

## 依据与限制
已读取《后端实现逻辑.docx》。文档明确说明：server 当前为骨架阶段、代码待开发；以下接口逻辑是结合数据库设计推导的实现逻辑。因此此项目按接口契约生成，尚不能声称已验证真实后端实现。

## 文档确认的接口
- POST `/api/admin/v1/auth/sms-code` JSON `{phone,scene:'LOGIN'}`
- POST `/api/admin/v1/auth/login/password` JSON `{phone,password}`
- POST `/api/admin/v1/auth/login/sms` JSON `{phone,smsCode}`
- POST `/api/admin/v1/auth/logout`
- GET `/api/admin/v1/system/users` Query `keyword,role,page=1,size=30`
- 登录响应预期 `{code,message,data:{accessToken,user:{permissions}}}`
- 用户列表响应预期 `data.records`、`data.total`
- 鉴权头 `Authorization: Bearer <accessToken>`
- 前端 `http://localhost:5173`，Vite 代理后端 `http://localhost:8080`

## 安装
```powershell
py -m venv .venv
.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```
编辑 `.env` 填写专用测试账号，勿使用生产账号。

## 执行
```powershell
pytest -m 'api and smoke' --html=reports/api-report.html --self-contained-html
pytest -m smoke --html=reports/smoke-report.html --self-contained-html
```

## 注意
1. 确认后端监听 8080 且 API 已实现。
2. HTTP 成功码和 Result.code 需按真实代码校准。
3. LoginPage 选择器基于手机号/密码常见 DOM，首次运行需对照 LoginView.vue 校准；建议增加 data-testid。
4. 密码连续输错 5 次会锁定 30 分钟，不要用错误密码循环压测。
5. 短信码只通过开发短信通道或测试供应商取得，不从数据库读取或绕过安全机制。
