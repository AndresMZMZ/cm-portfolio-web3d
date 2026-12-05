import { create } from "zustand";

export const useShipDamageStore = create((set) => ({
  health: 100,
  maxHealth: 100,
  isSunk: false,
  lifeId: 0,
  damageShip: (amount = 12, targetLifeId = null) =>
    set((state) => {
      if (
        state.isSunk ||
        (targetLifeId !== null && targetLifeId !== state.lifeId)
      ) {
        return state;
      }
      const health = Math.max(0, state.health - amount);
      return {
        health,
        isSunk: health <= 0,
      };
    }),
  respawnShip: () =>
    set((state) =>
      state.isSunk
        ? {
            health: state.maxHealth,
            isSunk: false,
            lifeId: state.lifeId + 1,
          }
        : state,
    ),
}));
