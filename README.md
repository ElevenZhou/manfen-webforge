# Manfen WebForge（满分 Web 游戏引擎）

[![CI](https://github.com/ElevenZhou/manfen-webforge/actions/workflows/ci.yml/badge.svg)](https://github.com/ElevenZhou/manfen-webforge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Release](https://img.shields.io/badge/Release-v0.1.0-brightgreen.svg)](https://github.com/ElevenZhou/manfen-webforge/releases/tag/v0.1.0)
[![Three.js](https://img.shields.io/badge/Three.js-r187-black.svg)](https://threejs.org/)

> **品牌**：满分（Manfen） · **方向**：Web 路线（AI 原生 2D/3D Web 游戏微内核）

![Manfen WebForge Gameplay Preview](./qa-evidence/02-playing.png)

## 快速开始（Quick Start）

```bash
npm install
npm run dev      # 启动本地开发服务器 (http://localhost:5173)
npm run build    # TypeScript 类型检查 + Vite 生产构建
npm run verify   # Playwright 无头运行验收（0 报错 + 自动截图）
```

## 明星队基因融合（优中选优）

Manfen WebForge 吸收了 Web 游戏方向 Top 10 中最适配 AI Coding Agent 的 6 项核心设计：

1. **Phaser AE 微内核哲学**：核心内核控制在极简 API 表面（≤ 30 个核心导出），让任何大模型能一次性全量装入上下文，零 API 幻觉；物理、粒子、联机、小游戏适配全部作为按需扩展包挂载。
2. **ThreeNative 3D 底座**：3D 通道保持纯正 `THREE.Scene`（Three.js r187+），默认支持 WebGPU 并自动回退 WebGL2，内置 Godot 风格的 `CharacterBody3D` / `RigidBody3D`（Rapier WASM）封装与 Starter Kits。
3. **PixiJS 8 2D 极速通道**：2D 通道统一提供异步初始化的 WebGPU/WebGL 渲染器抽象，兼顾轻量 Canvas 2D 回退。
4. **jgengine 数据驱动规则**：游戏数值、关卡、实体表全部纯 JSON/TS 配置化，便于 AI 精准热改与回放比对。
5. **ForgeAX 国内与跨端适配**：一套代码输出浏览器 PWA、微信小游戏适配层与桌面原生包（Tauri / 无 WebView 原生规划）。
6. **OpenGames 自动化验收**：内置 `window.__MANFEN_DEBUG__` 状态探针、确定性输入回放与 Playwright 视觉/零报错门禁。

## 推荐目录结构

```text
manfen-webforge/
├── package.json
├── AGENTS.md                  # AI 代理协作规范（微内核约束 + 视觉验收红线）
├── src/
│   ├── kernel/
│   │   ├── types.ts           # 微内核统一接口（GameKernel / SceneContract / DebugProbe）
│   │   └── createGame.ts      # 固定步长循环、delta clamp、resize、像素比上限
│   ├── adapters/              # 可插拔渲染与物理适配器（threejs / pixijs / rapier）
│   └── packs/                 # 按需扩展包（input / audio / hud / multiplayer / wechat）
└── scripts/
    └── verify.mjs             # Playwright 无头启动 + 截图 + 零报错验收
```

## 路线图

- **M1（微内核可用）**：完成 `createGame` 统一循环、输入映射、Web Audio 合成器、Debug 探针与 2D/3D 双 Starter Kit。
- **M2（物理与验收）**：接入 Rapier 2D/3D 物理扩展包与确定性输入回放脚本。
- **M3（多端发布）**：补齐微信小游戏适配器与一键静态包/PWA 打包。

## Manfen (满分) Open-Source Suite

| Repository | Role | Link |
| --- | --- | --- |
| **Manfen WebForge** | AI-native 2D/3D Web game micro-kernel & Playwright verification toolkit | https://github.com/ElevenZhou/manfen-webforge |
| **Manfen Godot Bridge** | Godot 4 MCP bridge & headless verification suite for AI agents | https://github.com/ElevenZhou/manfen-godot-bridge |
| **Manfen GameStudio** | Multi-agent AI game production cockpit & workflow orchestrator | https://github.com/ElevenZhou/manfen-gamestudio |
| **Manfen SkillPack** | Curated AI game development skills, prompts, and QA checklists | https://github.com/ElevenZhou/manfen-skillpack |

## License

MIT © Manfen Contributors. See [LICENSE](./LICENSE).
