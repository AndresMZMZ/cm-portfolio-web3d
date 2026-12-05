import { create } from "zustand";

export const useShipDamageStore = create((set) => ({
  health: 100,
  maxHealth: 100,
  damageShip: (amount = 12) =>
    set((state) => ({ health: Math.max(0, state.health - amount) })),
}));
