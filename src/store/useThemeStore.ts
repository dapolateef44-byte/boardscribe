import { create } from 'zustand';

export type UiTheme = 'light' | 'dark' | 'sepia';
export type BoardTheme = 'standard' | 'wood' | 'green' | 'blue' | 'brown' | 'monochrome';
export type PieceSet = 'cburnett' | 'alpha' | 'neo' | 'classic';
export type DocFont = 'sans' | 'serif' | 'mono';
export type UiSize = 'sm' | 'md' | 'lg';

interface ThemeState {
  theme: UiTheme;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  font: DocFont;
  uiSize: UiSize;
  setTheme: (theme: UiTheme) => void;
  setBoardTheme: (boardTheme: BoardTheme) => void;
  setPieceSet: (pieceSet: PieceSet) => void;
  setFont: (font: DocFont) => void;
  setUiSize: (uiSize: UiSize) => void;
}

const getInitialUiSize = (): UiSize => {
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem('boardscribe-ui-size') as UiSize;
      if (saved === 'sm' || saved === 'md' || saved === 'lg') {
        if (typeof document !== 'undefined') {
          document.documentElement.setAttribute('data-ui-size', saved);
        }
        return saved;
      }
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-ui-size', 'sm');
      }
    } catch {}
  }
  return 'sm';
};

export const useThemeStore = create<ThemeState>((set) => ({
  theme: 'light',
  boardTheme: 'wood',
  pieceSet: 'cburnett',
  font: 'serif',
  uiSize: getInitialUiSize(),
  setTheme: (theme) => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('sepia');
    } else if (theme === 'sepia') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('sepia');
    } else {
      document.documentElement.classList.remove('dark', 'sepia');
    }
    set({ theme });
  },
  setBoardTheme: (boardTheme) => set({ boardTheme }),
  setPieceSet: (pieceSet) => set({ pieceSet }),
  setFont: (font) => set({ font }),
  setUiSize: (uiSize) => {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('boardscribe-ui-size', uiSize);
      } catch {}
    }
    if (typeof document !== 'undefined') {
      try {
        document.documentElement.setAttribute('data-ui-size', uiSize);
      } catch {}
    }
    set({ uiSize });
  },
}));

export const BOARD_THEMES: Record<
  BoardTheme,
  { name: string; light: string; dark: string; border: string }
> = {
  wood: {
    name: 'Classic Wood',
    light: '#f0d9b5',
    dark: '#b58863',
    border: '#8a6240',
  },
  standard: {
    name: 'Tournament Green',
    light: '#eeeed2',
    dark: '#769656',
    border: '#4d6934',
  },
  blue: {
    name: 'Ocean Blue',
    light: '#dee3e6',
    dark: '#8ca2ad',
    border: '#5c737f',
  },
  green: {
    name: 'Modern Emerald',
    light: '#e8f5e9',
    dark: '#81c784',
    border: '#388e3c',
  },
  brown: {
    name: 'Warm Hazelnut',
    light: '#f7f1e5',
    dark: '#cbb69d',
    border: '#93785b',
  },
  monochrome: {
    name: 'Monochrome Print',
    light: '#f1f5f9',
    dark: '#cbd5e1',
    border: '#475569',
  },
};
