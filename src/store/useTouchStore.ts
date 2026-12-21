import { create } from 'zustand';

interface TouchState {
  isTouch: boolean;
  keyboardOpen: boolean;
  setKeyboardOpen: (open: boolean) => void;
  toggleKeyboard: () => void;
}

const checkIsTouch = (): boolean => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(pointer: coarse)').matches;
  }
  return false;
};

export const useTouchStore = create<TouchState>((set, get) => ({
  isTouch: checkIsTouch(),
  keyboardOpen: false,
  setKeyboardOpen: (open: boolean) => set({ keyboardOpen: open }),
  toggleKeyboard: () => set({ keyboardOpen: !get().keyboardOpen }),
}));
