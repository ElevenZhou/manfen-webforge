# Contributing to Manfen WebForge / 贡献指南

Thank you for your interest in contributing to **Manfen WebForge**!  
感谢你关注并参与 **Manfen WebForge（满分 Web 游戏引擎）** 的开源共建！

---

## Workflow / 贡献流程

1. **Fork & Clone**：Fork this repository and clone your fork locally. / Fork 本仓库并克隆到本地。
2. **Create a Branch**：Create a feature or fix branch from `main` (e.g. `feat/input-pack` or `fix/resize-clamp`). / 从 `main` 拉取新分支。
3. **Follow Core Architecture Rules / 遵守核心架构规范**：
   - **Micro-Kernel ≤ 30 Exports Rule（微内核 ≤ 30 导出红线）**：Keep `src/kernel/` minimal with zero heavy external dependencies and **at most 30 core exports** so any LLM/Coding Agent can load the entire kernel API into context with zero hallucination. Put optional features (physics, audio, HUD, multiplayer, platform adapters) under `src/packs/` or `src/adapters/`.
   - **Data-Driven Config（参数数据化）**：Extract speeds, gravity, lighting, HP, and level parameters into config objects instead of hardcoded magic numbers.
   - **Playable-First（可玩优先）**：New templates or packs must include a minimal runnable scene and expose `window.__MANFEN_DEBUG__`.
4. **Verify Locally / 本地验收**：Before opening a PR, run all checks and ensure **0 errors**:
   ```bash
   npx tsc --noEmit
   npm run build
   npm run verify
   ```
5. **Open a Pull Request**：Use the PR template, describe your change clearly, and attach updated `qa-evidence/` screenshots if visuals or gameplay changed. / 按 PR 模板提交变更说明，涉及画面或玩法改动时请附截图。

---

## Commit Convention / 提交规范

Use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` new feature or pack / 新功能或扩展包
- `fix:` bug fix / 缺陷修复
- `docs:` documentation updates / 文档更新
- `chore:` tooling, CI, or maintenance / 构建、CI 或维护

## Code of Conduct / 行为准则

All participants are expected to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
