import type { InputManager, PointerState } from './types';

const SCROLL_BLOCK_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export function createInput(target: HTMLElement | Window = window): InputManager {
  const held = new Set<string>();
  const pressed = new Set<string>();
  const pointer: PointerState = {
    x: 0,
    y: 0,
    ndcX: 0,
    ndcY: 0,
    down: false,
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (SCROLL_BLOCK_CODES.has(e.code)) {
      e.preventDefault();
    }
    if (!held.has(e.code)) {
      pressed.add(e.code);
    }
    held.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    held.delete(e.code);
  };

  const updatePointerCoords = (e: PointerEvent): void => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    pointer.ndcX = (e.clientX / w) * 2 - 1;
    pointer.ndcY = -(e.clientY / h) * 2 + 1;
  };

  const onPointerMove = (e: PointerEvent): void => {
    updatePointerCoords(e);
  };

  const onPointerDown = (e: PointerEvent): void => {
    updatePointerCoords(e);
    pointer.down = true;
  };

  const onPointerUp = (e: PointerEvent): void => {
    updatePointerCoords(e);
    pointer.down = false;
  };

  const onBlur = (): void => {
    held.clear();
    pressed.clear();
    pointer.down = false;
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  target.addEventListener('pointermove', onPointerMove as EventListener);
  target.addEventListener('pointerdown', onPointerDown as EventListener);
  window.addEventListener('pointerup', onPointerUp);

  return {
    isDown: (code: string) => held.has(code),
    wasPressed: (code: string) => pressed.has(code),
    getAxis: (negativeCodes: readonly string[], positiveCodes: readonly string[]) => {
      const neg = negativeCodes.some((c) => held.has(c)) ? 1 : 0;
      const pos = positiveCodes.some((c) => held.has(c)) ? 1 : 0;
      return pos - neg;
    },
    getPointer: () => pointer,
    endFrame: () => {
      pressed.clear();
    },
    clear: () => {
      held.clear();
      pressed.clear();
      pointer.down = false;
    },
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      target.removeEventListener('pointermove', onPointerMove as EventListener);
      target.removeEventListener('pointerdown', onPointerDown as EventListener);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
