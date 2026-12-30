# Changelog

All notable changes to **Manfen WebForge** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-31

### Added
- AI-native 2D/3D Web game micro-kernel (`src/kernel/`) with fixed-timestep game loop, delta clamping, responsive resize, and device pixel ratio cap.
- Three.js r187 3D scene starter & WebGPU/WebGL2-ready rendering architecture.
- Built-in `window.__MANFEN_DEBUG__` runtime inspection probe.
- Playwright headless visual & zero-error verification script (`scripts/verify.mjs`) with QA evidence captures (`qa-evidence/`).
- Project `AGENTS.md` engineering & visual acceptance specification.
- Open-source community files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, GitHub issue/PR templates) and GitHub Actions CI workflow.
