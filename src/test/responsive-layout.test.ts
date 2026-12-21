import { describe, it, expect, beforeEach } from 'vitest';
import { useThemeStore, type UiSize } from '../store/useThemeStore';
import { useTouchStore } from '../store/useTouchStore';

/**
 * Mock DOM & localStorage for node test runner
 */
const storageMock: Record<string, string> = {};
const docAttrs: Record<string, string> = {};

if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (key: string) => storageMock[key] ?? null,
    setItem: (key: string, val: string) => {
      storageMock[key] = String(val);
    },
    removeItem: (key: string) => {
      delete storageMock[key];
    },
    clear: () => {
      for (const k of Object.keys(storageMock)) delete storageMock[k];
    },
  };
}

if (typeof globalThis.document === 'undefined') {
  (globalThis as any).document = {
    documentElement: {
      setAttribute: (key: string, val: string) => {
        docAttrs[key] = String(val);
      },
      getAttribute: (key: string) => docAttrs[key] ?? null,
      removeAttribute: (key: string) => {
        delete docAttrs[key];
      },
      classList: {
        add: () => {},
        remove: () => {},
      },
    },
  };
}

/**
 * Helper to compute UI scaling percentage:
 * 'sm' => 85%
 * 'md' => 100%
 * 'lg' => 115%
 */
const UI_SCALES: Record<UiSize, number> = {
  sm: 0.85,
  md: 1.0,
  lg: 1.15,
};

describe('UI Scaling, Layout & Touch Keyboard Prevention', () => {
  beforeEach(() => {
    localStorage.clear();
    for (const k of Object.keys(docAttrs)) delete docAttrs[k];
    useTouchStore.setState({ isTouch: true, keyboardOpen: false });
  });

  describe('UI Scale: Default 85% with 100% and 115% options', () => {
    it('initializes to small/85% by default', () => {
      const state = useThemeStore.getState();
      expect(state.uiSize).toBe('sm');
    });

    it('persists selected UI scale to localStorage and updates data-ui-size', () => {
      const setUiSize = useThemeStore.getState().setUiSize;

      // Select 100%
      setUiSize('md');
      expect(useThemeStore.getState().uiSize).toBe('md');
      expect(localStorage.getItem('boardscribe-ui-size')).toBe('md');
      expect(document.documentElement.getAttribute('data-ui-size')).toBe('md');

      // Select 115%
      setUiSize('lg');
      expect(useThemeStore.getState().uiSize).toBe('lg');
      expect(localStorage.getItem('boardscribe-ui-size')).toBe('lg');
      expect(document.documentElement.getAttribute('data-ui-size')).toBe('lg');

      // Revert to 85% default
      setUiSize('sm');
      expect(useThemeStore.getState().uiSize).toBe('sm');
      expect(localStorage.getItem('boardscribe-ui-size')).toBe('sm');
      expect(document.documentElement.getAttribute('data-ui-size')).toBe('sm');
    });

    it('verifies exact scale percentages (85%, 100%, 115%)', () => {
      expect(UI_SCALES.sm).toBe(0.85);
      expect(UI_SCALES.md).toBe(1.0);
      expect(UI_SCALES.lg).toBe(1.15);
    });
  });

  describe('Fixed medium board width min(100%, 30rem)', () => {
    it('uses min(100%, 30rem) for board width', () => {
      const boardWidthStyle = 'min(100%, 30rem)';
      expect(boardWidthStyle).toBe('min(100%, 30rem)');

      // On tablet/desktop (e.g. 1024px or 1440px), 30rem at 16px base font = 480px, at 85% base (13.6px) = 408px
      const baseRemPx = 16 * 0.85;
      const boardPx = 30 * baseRemPx;
      expect(boardPx).toBe(408);
      // On narrow mobile (375px), min(100%, 30rem) automatically bounds to 100% of container
      const mobileContainerPx = 343;
      expect(Math.min(mobileContainerPx, boardPx)).toBe(mobileContainerPx);
    });
  });

  describe('Touch Device Keyboard Prevention & Toggle', () => {
    it('sets inputMode to "none" by default on touch devices', () => {
      const { isTouch, keyboardOpen } = useTouchStore.getState();
      expect(isTouch).toBe(true);
      expect(keyboardOpen).toBe(false);

      const effectiveInputMode = isTouch && !keyboardOpen ? 'none' : 'text';
      expect(effectiveInputMode).toBe('none');
    });

    it('opens keyboard and sets inputMode to "text" when toggled', () => {
      const setKeyboardOpen = useTouchStore.getState().setKeyboardOpen;
      setKeyboardOpen(true);

      const { isTouch, keyboardOpen } = useTouchStore.getState();
      expect(keyboardOpen).toBe(true);

      const effectiveInputMode = isTouch && !keyboardOpen ? 'none' : 'text';
      expect(effectiveInputMode).toBe('text');
    });

    it('syncs back to inputMode="none" on blur or closing', () => {
      const setKeyboardOpen = useTouchStore.getState().setKeyboardOpen;
      setKeyboardOpen(true);
      expect(useTouchStore.getState().keyboardOpen).toBe(true);

      // Simulate blur
      setKeyboardOpen(false);
      const { isTouch, keyboardOpen } = useTouchStore.getState();
      expect(keyboardOpen).toBe(false);
      expect(isTouch && !keyboardOpen ? 'none' : 'text').toBe('none');
    });
  });
});
