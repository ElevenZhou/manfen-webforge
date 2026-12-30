# AGENTS.md — Manfen WebForge 开发规范

1. **微内核优先**：核心层 `src/kernel/` 保持极简、零外部重依赖，任何非通用能力写入 `src/packs/`。
2. **Playable-First**：每次新增模板或扩展包必须附带最小可运行场景与 `window.__MANFEN_DEBUG__` 状态探针。
3. **强制验收**：改完代码必须通过 `tsc --noEmit`、`vite build` 与 Playwright 无头截图验收（0 `console.error` / 0 `pageerror`）。
4. **参数数据化**：所有速度、重力、血量、光照与关卡配置抽离至独立配置对象，禁止硬编码魔法数字。
