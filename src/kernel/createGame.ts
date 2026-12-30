import type {
  ManfenDebugProbe,
  ManfenDebugSnapshot,
  ManfenGameConfig,
  ManfenKernelHandle,
  ManfenSceneHooks,
} from './types';

const DEFAULT_MAX_DELTA = 0.05;
const DEFAULT_MAX_DPR = 2;
const DEFAULT_FIXED_STEP = 1 / 60;

export function createGame(
  config: ManfenGameConfig,
  hooks: ManfenSceneHooks,
): ManfenKernelHandle {
  const maxDelta = config.maxDeltaSeconds ?? DEFAULT_MAX_DELTA;
  const maxPixelRatio = Math.min(config.maxPixelRatio ?? DEFAULT_MAX_DPR, 2);
  const fixedStep = config.fixedStepSeconds ?? DEFAULT_FIXED_STEP;

  let rafId = 0;
  let running = false;
  let paused = false;
  let disposed = false;
  let initialized = false;

  let lastTimeMs = 0;
  let accumulator = 0;
  let frameCount = 0;
  let smoothedFps = 60;

  const getPixelRatio = (): number =>
    Math.min(window.devicePixelRatio || 1, maxPixelRatio);

  const handleResize = (): void => {
    if (disposed) return;
    hooks.onResize?.(window.innerWidth, window.innerHeight, getPixelRatio());
  };

  const buildSnapshot = (): ManfenDebugSnapshot => {
    const partial = hooks.getDebugSnapshot?.() ?? {};
    return {
      brand: 'Manfen WebForge',
      backend: partial.backend ?? config.backend,
      phase: partial.phase ?? (paused ? 'paused' : 'playing'),
      fps: Math.round(smoothedFps),
      frame: frameCount,
      entities: partial.entities ?? 0,
      custom: partial.custom ?? {},
    };
  };

  const pause = (): void => {
    if (disposed) return;
    paused = true;
    accumulator = 0;
  };

  const resume = (): void => {
    if (disposed) return;
    if (paused) {
      paused = false;
      lastTimeMs = performance.now();
      accumulator = 0;
    }
  };

  const registerDebugProbe = (): void => {
    const probe: ManfenDebugProbe = {
      brand: 'Manfen WebForge',
      title: config.title,
      backend: config.backend,
      getSnapshot: buildSnapshot,
      pause,
      resume,
    };
    window.__MANFEN_DEBUG__ = probe;
  };

  const tick = (nowMs: number): void => {
    if (!running || disposed) return;
    rafId = window.requestAnimationFrame(tick);

    const rawDt = Math.max(0, (nowMs - lastTimeMs) / 1000);
    lastTimeMs = nowMs;

    if (rawDt > 0.0001) {
      const instantFps = Math.min(240, 1 / rawDt);
      smoothedFps = smoothedFps * 0.9 + instantFps * 0.1;
    }

    const clampedDt = Math.min(rawDt, maxDelta);
    frameCount += 1;

    if (!paused) {
      accumulator += clampedDt;
      let subSteps = 0;
      while (accumulator >= fixedStep && subSteps < 5) {
        hooks.onFixedUpdate?.(fixedStep);
        accumulator -= fixedStep;
        subSteps += 1;
      }
    }

    const alpha = paused ? 0 : Math.min(1, accumulator / fixedStep);
    hooks.onRender?.(alpha, paused ? 0 : clampedDt);
  };

  const start = async (): Promise<void> => {
    if (disposed || running) return;
    if (!initialized) {
      await hooks.onInit?.();
      initialized = true;
      window.addEventListener('resize', handleResize);
      handleResize();
      registerDebugProbe();
    }
    running = true;
    lastTimeMs = performance.now();
    accumulator = 0;
    rafId = window.requestAnimationFrame(tick);
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', handleResize);
    hooks.onDispose?.();
    if (window.__MANFEN_DEBUG__?.title === config.title) {
      delete window.__MANFEN_DEBUG__;
    }
  };

  return {
    start,
    pause,
    resume,
    isPaused: () => paused,
    getPixelRatio,
    dispose,
  };
}
