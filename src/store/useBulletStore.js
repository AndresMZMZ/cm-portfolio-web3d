import { BULLET } from '@/config/bullets'
import { EXPLOSIONS } from '@/config/explosions'
import { SPLASHES } from '@/config/splashes'
import { IMPACTS } from '@/config/impacts'
import { getImpactTime } from '@/utils/ballistics'
import { create } from 'zustand'

// Almacén de balas e impactos (HT06). Es aparte de useGameStore porque sus datos cambian por otras razones:
// las balas aparecen y desaparecen, mientras que los modos del juego solo cambian por acciones del jugador.
// Nombres en inglés: fireBullet (disparar), kind (tipo), target (objetivo).
let nextId = 1
let nextSalvoId = 1
let nextShotId = 1

function removeSalvoShot(activeSalvos, salvoId, shotId) {
  if (salvoId == null) return activeSalvos
  return activeSalvos.flatMap((salvo) => {
    if (salvo.id !== salvoId) return [salvo]
    const shots = salvo.shots.filter((shot) => shot.shotId !== shotId)
    return shots.length > 0 ? [{ ...salvo, shots }] : []
  })
}

export const useBulletStore = create((set) => ({
  bullets: [], // Balas en vuelo: { id, position: [x, y, z], velocity: [x, y, z] }
  impacts: [], // Impactos recientes, para dibujar el destello: { id, position, kind, target }
  scorchMarks: [], // Marcas persistentes de impactos en islas (máximo configurado en config/impacts.js)
  islandEffects: [], // Fuego y humo temporales de impactos en islas
  cannonSmokePuffs: [], // Bocanadas ligeras al disparar
  explosions: [], // Explosiones de un solo evento (HU16): bola de fuego, destello, onda sobre el agua, escombros y humo
  splashes: [], // Salpicaduras de balas al caer al mar (HU16): { id, position: [x, y, z] }
  salvoQueue: [], // Disparos individuales pendientes, cada uno con su instante fireAt
  activeSalvos: [], // Salvas programadas o con balas todavía en vuelo
  aim: { elevation: BULLET.elevation, yaw: 0 }, // Mira del modo cañones (HU13): elevación y giro lateral de la mira, en radianes. Se ajusta con W/S y A/D.
  setAim: (aim) => set({ aim }), // ACCIÓN: Ajusta la mira del modo cañones con W/S y A/D. 'aim' es un objeto { elevation, yaw } en radianes.

  // ACCIÓN: Crear una bala desde 'position' con velocidad 'velocity' (arreglos [x, y, z]).
  // Si ya hay maxActive balas, se retira la más antigua.
  fireBullet: (
    position,
    velocity,
    salvoId = null,
    shotId = null,
    launchTime = 0,
    source = "player",
    targetLifeId = null,
  ) =>
    set((s) => {
      const flightTime = getImpactTime(position, velocity, launchTime)
      const bullet = {
        id: nextId++,
        position: [...position],
        velocity: [...velocity],
        ttl: Number.isFinite(flightTime)
          ? Math.max(
              BULLET.minimumLifetime,
              flightTime + BULLET.flightTimeMargin,
            )
          : BULLET.minimumLifetime,
        salvoId,
        shotId,
        launchTime,
        source,
        targetLifeId,
      }
      const oldest = s.bullets.length >= BULLET.maxActive ? s.bullets[0] : null
      const activeSalvos = s.activeSalvos.map((salvo) =>
        salvo.id === salvoId
          ? {
              ...salvo,
              shots: salvo.shots.map((shot) =>
                shot.shotId === shotId ? { ...shot, launchTime } : shot,
              ),
            }
          : salvo,
      )
      return {
        bullets: [...(oldest ? s.bullets.slice(1) : s.bullets), bullet],
        activeSalvos: oldest
          ? removeSalvoShot(activeSalvos, oldest.salvoId, oldest.shotId)
          : activeSalvos,
      }
    }),

  scheduleSalvo: (shots) => {
    if (shots.length === 0) return null
    const salvoId = nextSalvoId++
    const scheduledShots = shots.map((shot) => ({
      ...shot,
      salvoId,
      shotId: nextShotId++,
    }))
    set((s) => ({
      salvoQueue: [...s.salvoQueue, ...scheduledShots],
      activeSalvos: [...s.activeSalvos, { id: salvoId, shots: scheduledShots }],
    }))
    return salvoId
  },

  cancelPendingSalvos: (source) =>
    set((s) => {
      const launchedShotIds = new Set(
        s.bullets.map((bullet) => bullet.shotId).filter(Boolean),
      )
      const cancelledShotIds = new Set(
        s.salvoQueue
          .filter((shot) => shot.source === source)
          .map((shot) => shot.shotId),
      )
      for (const salvo of s.activeSalvos) {
        for (const shot of salvo.shots) {
          if (
            shot.source === source &&
            !launchedShotIds.has(shot.shotId)
          ) {
            cancelledShotIds.add(shot.shotId)
          }
        }
      }
      if (cancelledShotIds.size === 0) return s

      return {
        salvoQueue: s.salvoQueue.filter(
          (shot) => !cancelledShotIds.has(shot.shotId),
        ),
        activeSalvos: s.activeSalvos.flatMap((salvo) => {
          const shots = salvo.shots.filter(
            (shot) => !cancelledShotIds.has(shot.shotId),
          )
          return shots.length > 0 ? [{ ...salvo, shots }] : []
        }),
      }
    }),

  takeDueShots: (now) => {
    let dueShots = []
    set((s) => {
      dueShots = s.salvoQueue.filter((shot) => shot.fireAt <= now)
      return dueShots.length
        ? {
            salvoQueue: s.salvoQueue.filter((shot) => shot.fireAt > now),
          }
        : s
    })
    return dueShots
  },

  // ACCIÓN: Retirar una bala (por impacto o por fin de su vida). Si ya no existe, no hace nada.
  removeBullet: (id) =>
    set((s) => {
      const bullet = s.bullets.find((item) => item.id === id)
      if (!bullet) return s
      return {
        bullets: s.bullets.filter((item) => item.id !== id),
        activeSalvos: removeSalvoShot(
          s.activeSalvos,
          bullet.salvoId,
          bullet.shotId,
        ),
      }
    }),

  // ACCIÓN: Registrar un impacto. kind: 'sea' (mar), 'island' (isla), 'bounds' (límite del mundo) u 'object' (otro).
  // target es el name del objeto golpeado (por ejemplo 'island-proyectos'); HU14 y HU15 lo usarán para reaccionar.
  addImpact: (impact) => set((s) => ({ impacts: [...s.impacts, { id: nextId++, ...impact }] })),

  // ACCIÓN: Retirar un impacto cuando termina su destello.
  removeImpact: (id) => set((s) => ({ impacts: s.impacts.filter((i) => i.id !== id) })),

  addIslandImpact: (impact) =>
    set((s) => {
      const id = nextId++
      const record = {
        id,
        position: [...impact.position],
        normal: [...impact.normal],
        createdAt: impact.createdAt,
      }
      return {
        scorchMarks: [...s.scorchMarks, record].slice(-IMPACTS.maxScorchMarks),
        islandEffects: [...s.islandEffects, record].slice(
          -IMPACTS.maxActiveIslandEffects,
        ),
      }
    }),

  removeIslandEffect: (id) =>
    set((s) => ({ islandEffects: s.islandEffects.filter((effect) => effect.id !== id) })),

  pruneScorchMarks: (now) =>
    set((s) => {
      const scorchMarks = s.scorchMarks.filter(
        (mark) => now - mark.createdAt < IMPACTS.scorchMarkDuration,
      )
      return scorchMarks.length === s.scorchMarks.length ? s : { scorchMarks }
    }),

  addCannonSmoke: (position) =>
    set((s) => ({
      cannonSmokePuffs: [
        ...s.cannonSmokePuffs,
        { id: nextId++, position: [...position] },
      ].slice(-IMPACTS.maxCannonSmokePuffs),
    })),

  removeCannonSmoke: (id) =>
    set((s) => ({
      cannonSmokePuffs: s.cannonSmokePuffs.filter((puff) => puff.id !== id),
    })),
  // ACCIÓN: Crear una explosión en 'position' ([x, y, z]); 'scale' ajusta su tamaño (1 = objeto pequeño, ~4 = barco).
  // Si ya hay maxActive explosiones, se retira la más antigua.
  addExplosion: (position, scale = 1) =>
    set((s) => ({
      explosions: [
        ...s.explosions,
        { id: nextId++, position: [...position], scale },
      ].slice(-EXPLOSIONS.maxActive),
    })),

  removeExplosion: (id) =>
    set((s) => ({ explosions: s.explosions.filter((e) => e.id !== id) })),
  // ACCIÓN: Crear una salpicadura en 'position' ([x, y, z]). Si ya hay maxActive, se retira la más antigua.
  addSplash: (position) =>
    set((s) => ({
      splashes: [...s.splashes, { id: nextId++, position: [...position] }].slice(
        -SPLASHES.maxActive,
      ),
    })),

  removeSplash: (id) =>
    set((s) => ({ splashes: s.splashes.filter((splash) => splash.id !== id) })),
}))
