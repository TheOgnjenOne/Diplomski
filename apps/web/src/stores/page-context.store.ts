import { create } from 'zustand';

interface PageContextState {
  /** Human-readable snapshot of what the user currently sees — injected into every AI request. */
  context: string;
  setContext: (ctx: string) => void;
}

export const usePageContextStore = create<PageContextState>((set) => ({
  context: '',
  setContext: (context) => set({ context }),
}));
