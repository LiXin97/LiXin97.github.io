# homepage（AGY 版）

> **运行引擎与通信（2026-12-04 切换自 Claude Code）**：本工作会话（tmux `homepage:1.0`）及主助理 EEE-XIN（`assistant:0.0`）均已切为 **agy（`gemini-4-neon-xhigh`）**。
> - **向个人助理汇报**：不再使用 Claude 内置的 `SendMessage` / `ListAgents`，统一使用 `~/assistant/bin/agent-report homepage "【主页】进度|完成|需要决定|出错：一句话结论" -`（正文从 stdin 传）。
> - **安全守卫**：`.agents/hooks.json` 通过 `~/assistant/bin/agy-worker-guard.py` 强制执行全部红线并禁用 `ask_question`（本机无 sudo/docker，需 root 走助理代跑）。以下继承全部项目规范：

---

# homepage
