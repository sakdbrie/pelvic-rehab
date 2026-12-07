# 多人协作Github使用指南

## 一\.初次建仓

```Bash
# 1. 初始化本地 Git 仓库（这会在根目录生成一个隐藏的 .git 文件夹）
git init

# 2. 检查一下状态（强烈建议）
# 确认 node_modules 没被加进来，确认看到了 admin-web 和 README.md 等
git status -u

# 3. 将所有文件添加到暂存区
git add .

# 4. 提交到本地仓库
git commit -m "chore: 初始化项目骨架"

# 5. 将本地分支重命名为 main（防止有些旧版 Git 默认叫 master）
git branch -M main

# 6. 关联你的 GitHub 远程仓库（请把下面链接换成你自己的仓库链接）
git remote add origin https://github.com/你的用户名/你的仓库名.git

# 7. 推送本地 main 分支到远程，并建立追踪关系
git push -u origin main
```



---

## 二\.后续上传

### 第一步：准备阶段（拉取最新主分支）

在开始阶段前，确保本地main（或master）是最新的。

```Bash
git checkout main
git pull origin main
```



### 第二步：创建个人分支

从最新的主分支上切出一个专属你的功能分支。

```Bash
git checkout -b feature-login  # 创建一个名为 feature-login 的分支，可根据实际业务命名为其他
```



### 第三步：本地开发循环（写代码）

实现你的功能，期间可以多次重复：`satus -> add -> commit`。

```Bash
git status                     # 查看改了哪些文件
git add .                      # 将改动加入暂存区
git commit -m "feat: 完成登录接口" # 提交到本地仓库
```





### 第四步：同步主干代码（关键步骤，避免冲突）

在准备推送（push）前，不要直接敲`git pull`。因为此时的本地分支（feature\-login）在远程还没建立，直接pull可能会报错。

正确的做法应该是：拉取远程最新的主分支代码，合入你的分支（防止代码过时产生冲突）。

```Bash
git pull origin main           # 把远程最新的 main 代码拉下来并尝试合并
```

（如果遇到冲突，在这个阶段解决冲突，然后再次git add \.和git commit）



### 第五步：推送到远程

将你本地的分支推送到GitHub。首次推送需要加`-u`。

```Bash
git push -u origin feature-login
```



### 第六步：发起PR（Pull Request）

去GitHub页面点击绿色的"Compare \& pull request"按钮，指定Reviewer，描述清楚你做了什么，然后提交并等待合并。



---

## 三\.其它

### git commit注意事项

尽量写的清晰易懂，参考格式如下：

```Bash
git commit -m "feat: 完成后台管理系统的用户管理模块" -m "1. 新增了用户列表分页查询接口 2. 实现了前端表格的增删改查功能 3. 修复了之前遗留的空指针异常"
```

其中：



---

## 四\.本项目实际工作流（pelvic-rehab 专属，2026-12 更新）

> 本仓库当前规则（与上面通用流程的差异点）：
>
> 1. 远程地址是 SSH：`git@github.com:sakdbrie/pelvic-rehab.git`（本网络对 github.com 的 HTTPS 直连会被重置，SSH 已验证可用）
> 2. `main` 分支受保护：**禁止直接 push**（GitHub 会拒绝并提示 GH013），所有改动必须走 Pull Request
> 3. 本机没有 gh 命令行，创建 PR 用浏览器（push 成功后终端会直接打印链接）
> 4. 合并习惯用 **Squash and merge**（把 PR 里的多个提交压成一个）

### 组长（仓库 Owner）：自己提交代码的步骤

```Bash
# 1. 开工前：同步最新 main（所有改动都经 PR 合并，本地可能落后）
git checkout main
git pull origin main

# 2. 开发并提交（可多次重复）
git status
git add -A
git commit -m "feat: 描述本次改动"

# 3. 创建功能分支并推送（main 受保护，不能直接推）
git checkout -b feat/xxx
git push -u origin feat/xxx

# 4. 开 PR：浏览器打开 push 后终端输出的链接，或访问
#    https://github.com/sakdbrie/pelvic-rehab/pull/new/feat/xxx
#    填标题和描述 → Create pull request → Squash and merge
```

```Bash
# 5. 合并后：回到本地同步 + 清理分支
git checkout main
git fetch origin
git reset --hard origin/main       # squash 合并后本地历史与远端不同，直接对齐最干净
git branch -d feat/xxx             # 删除本地已合并分支
git push origin --delete feat/xxx  # 删除远程已合并分支（网页合并时勾选了删除可跳过）
```

### 项目成员（协作者）：拉取最新代码 / 建分支 / 提交分支

**第一步：拉取最新代码（每次开工前必做）**

```Bash
git checkout main
git pull origin main
```

**第二步：创建分支并提交**

```Bash
git checkout -b feat/你的功能名   # 命名如 feat/xxx、fix/xxx；禁止直接在 main 上改
# ……写代码……
git add .
git commit -m "feat: 描述你做了什么"
```

**第三步：推送分支并开 PR**

```Bash
git push -u origin feat/你的功能名
```

推送成功后：

1. 打开终端打印的 `Compare & pull request` 链接（或去仓库页面点绿色按钮），base 选 `main`，head 选你的分支
2. 写清楚改了什么、@组长 review，等待合并
3. 组长合并后同步自己本地：`git checkout main && git pull origin main`，然后 `git branch -d feat/你的功能名` 删除旧分支

### 常见问题

| 现象 | 原因与解决 |
|------|-----------|
| push 报 `Failed to connect to github.com port 443` 或 `Connection was reset` | 本网络对 github.com HTTPS 直连不稳定/被重置。改用 SSH 地址：`git remote set-url origin git@github.com:sakdbrie/pelvic-rehab.git`（前提：GitHub 账号设置里已添加本机 SSH 公钥） |
| push main 被拒：`GH013 ... Changes must be made through a pull request` | main 受保护，必须按上面的分支 + PR 流程走 |
| 不小心提交了 `__pycache__`、`*.pyc`、`reports/*.html`、`.env` | 生成物和敏感文件不要入库，提交前先 `git status` 检查；漏掉的之后补 `.gitignore` 并删除 |



