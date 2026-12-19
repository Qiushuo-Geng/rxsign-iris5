# Git Bundle · RxSign（Sign-Speak IRIS 5 Hackathon）

## 包信息

| 项 | 值 |
|---|---|
| Bundle 路径 | `git_bundle/rxsign.bundle` |
| 仓库分支 | `main` |
| HEAD commit | 以 `git bundle list-heads git_bundle/rxsign.bundle` 输出为准（当前打包分支 `main`） |
| 校验 | `git bundle verify` 通过；bundle 记录完整历史 |
| 大小 | 约 15.2 MB（含 live 证据 MP4/MP3、两版演示成片与截图；字节数以打包后 `ls -l` 为准） |
| 提交时间 | 2026-12-19 |

## 恢复方法

### 克隆为新仓库

```bash
git clone git_bundle/rxsign.bundle rxsign
cd rxsign
npm --prefix repo test      # Node 静态检查
npm --prefix repo run check # 源码语法
# 浏览器打开 repo/index.html → Run self-test（12 项断言）
```

### 或在已有仓库中拉取

```bash
git fetch /path/to/git_bundle/rxsign.bundle main
git checkout main
```

## 推送待办（等本人提供远端后执行，当前未推送任何远端）

```bash
# 1. 本人创建远端仓库（GitHub/GitLab）后：
git remote add origin <本人远端 URL>
# 2. 核对分支与提交：
git log --oneline
# 3. 推送：
git push -u origin main
```

> 远端 URL、账号与密钥由本人填写（见 `待用户填写.md` #11、#15）；本包不含任何凭证。

## 仓库内容概览

- 根目录：赛事核实、选题论证、提交文案、调研与对照、自评与改进记录、待用户填写清单；
- `repo/`：可运行离线 demo 源码、README、依赖与脚本、自测、样例数据、提示词、截图；
- `demo_video/`：本地演示成片 `rxsign_demo.mp4`、抽帧与可复跑录制脚本；
- `prompts/`：项目提示词（声明未接入 LLM，可选增强提示词已标注）。

## 注意

- 中间帧序列 `demo_video/_frames/`、临时 webm、`node_modules/`、缓存与密钥文件已在 `.gitignore` 排除；成片可由 `demo_video/record_demo.py` 重新生成；
- 提交作者为本人 `Qiushuo Geng <qiushuogeng@gmail.com>`；远端已按本人仓库推送，本地 bundle 不另存凭证。
