import { create } from 'zustand'
import type { TradeMode } from './api-contracts'

type WorkspaceState = {
  tradeMode: TradeMode
  setTradeMode: (tradeMode: TradeMode) => void
}

export const useTradingStore = create<WorkspaceState>((set) => ({
  tradeMode: 'manual',
  setTradeMode: (tradeMode) => set({ tradeMode }),
}))
