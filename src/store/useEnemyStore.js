import { ENEMY_SHIP } from "@/config/enemyShip";
import { BULLET } from "@/config/bullets";
import { useBulletStore } from "@/store/useBulletStore";
import { create } from "zustand";

// Estado del barco enemigo (HU49). Solo guarda lo que cambia pocas veces (vivo, vida, restos).
// La posición cambia en cada fotograma, así que va en el objeto mutable enemyPose, fuera de React.
// Nombres en inglés: enemyPose (pose del enemigo), damageEnemy (dañar al enemigo), respawnEnemy (reaparecer),
// wrecks (restos), alive (vivo), health (vida).
let nextWreckId = 1;
let nextVortexTransitId = 1;

export const enemyPose = {
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  speed: ENEMY_SHIP.speed,
  teleportPhase: "idle",
};

export const useEnemyStore = create((set, get) => ({
  alive: true,
  health: ENEMY_SHIP.maxHealth,
  fireHits: [],
  enemyId: 1, // Cambia en cada reaparición para reiniciar el componente del barco
  spawnCount: 0, // 0 = primera aparición, cerca del jugador
  respawnAt: 0, // Instante (segundos) en que debe aparecer el siguiente
  wrecks: [], // Restos en pantalla: { id, x, z, yaw }
  vortexQueue: [],

  enqueueVortexTransit: (vessel) => {
    const existing = get().vortexQueue.find((ticket) => ticket.vessel === vessel);
    if (existing) return existing;

    const queue = get().vortexQueue;
    const ticket = {
      id: nextVortexTransitId++,
      vessel,
      slot: queue.length
        ? Math.max(...queue.map((entry) => entry.slot)) + 1
        : 0,
    };
    set((state) => ({ vortexQueue: [...state.vortexQueue, ticket] }));
    return ticket;
  },

  isVortexTransitFirst: (ticket) =>
    Boolean(ticket && get().vortexQueue[0]?.id === ticket.id),

  releaseVortexTransit: (ticketId) =>
    set((state) => ({
      vortexQueue: state.vortexQueue.filter((ticket) => ticket.id !== ticketId),
    })),

  // ACCIÓN: Resta vida; si llega a 0, crea restos, explosión y programa la reaparición.
  damageEnemy: (amount = ENEMY_SHIP.damagePerHit, firePosition = null) => {
    const state = get();
    if (!state.alive) return;
    const health = Math.max(0, state.health - amount);
    const fireHits = firePosition
      ? [...state.fireHits, firePosition]
      : state.fireHits;
    if (health > 0) {
      set({ health, fireHits });
      return;
    }

    useBulletStore
      .getState()
      .addExplosion(
        [
          enemyPose.x,
          BULLET.seaLevel + ENEMY_SHIP.explosionHeight,
          enemyPose.z,
        ],
        ENEMY_SHIP.explosionScale,
      );
    set({
      alive: false,
      health: 0,
      respawnAt: performance.now() / 1000 + ENEMY_SHIP.respawnDelay,
      wrecks: [
        ...state.wrecks,
        {
          id: nextWreckId++,
          x: enemyPose.x,
          z: enemyPose.z,
          yaw: enemyPose.yaw,
          fireHits,
        },
      ],
      fireHits,
    });
  },

  // ACCIÓN: Aparece un barco nuevo con la vida completa.
  respawnEnemy: () =>
    set((state) => ({
      alive: true,
      health: ENEMY_SHIP.maxHealth,
      fireHits: [],
      enemyId: state.enemyId + 1,
      spawnCount: state.spawnCount + 1,
    })),

  removeWreck: (id) =>
    set((state) => ({ wrecks: state.wrecks.filter((wreck) => wreck.id !== id) })),
}));