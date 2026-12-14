import AimReticle from "@/components/canvas/AimReticle";
import Atmosphere from "@/components/canvas/Atmosphere";
import BowWave from "@/components/canvas/BowWave";
import Bullets from "@/components/canvas/Bullets";
import CannonSmoke from "@/components/canvas/CannonSmoke";
import CombatControls from "@/components/canvas/CombatControls";
import DevRenderInfo from "@/components/canvas/DevRenderInfo";
import EnemyShip from "@/components/canvas/EnemyShip";
import ExplosionEffects from "@/components/canvas/ExplosionEffects";
import FollowCamera from "@/components/canvas/FollowCamera";
import Island from "@/components/canvas/Island";
import IslandColliders from "@/components/canvas/IslandColliders";
import IslandImpactEffects from "@/components/canvas/IslandImpactEffects";
import IslandRedes from "@/components/canvas/IslandRedes";
import IslandSigns from "@/components/canvas/IslandSigns";
import IslandTitle from "@/components/canvas/IslandTitle";
import LighthouseBeam from "@/components/canvas/LighthouseBeam";
import Lightning from "@/components/canvas/Lightning";
import { IslaExperiencia } from "@/components/canvas/models/IslaExperiencia";
import { IslaHabilidades } from "@/components/canvas/models/IslaHabilidades";
import { IslaSobreMi } from "@/components/canvas/models/IslaSobreMi";
import { IslaVolcan } from "@/components/canvas/models/IslaVolcan";
import NubesVortice from "@/components/canvas/models/NubesVortice";
import {
  PortalSalida,
  PortalSalidaColliders,
} from "@/components/canvas/models/PortalSalida";
import { Vortice } from "@/components/canvas/models/Vortice";
import Moon from "@/components/canvas/Moon";
import MysteryFog from "@/components/canvas/MysteryFog";
import MysteryFogDebug from "@/components/canvas/MysteryFogDebug";
import NightStars from "@/components/canvas/NightStars";
import Ocean from "@/components/canvas/Ocean";
import Rain from "@/components/canvas/Rain";
import RainSplashes from "@/components/canvas/RainSplashes";
import SalvoController from "@/components/canvas/SalvoController";
import Ship from "@/components/canvas/Ship";
import SkillCubes from "@/components/canvas/SkillCubes";
import SternTrail from "@/components/canvas/SternTrail";
import StormDebug from "@/components/canvas/StormDebug";
import VolcanoSmoke from "@/components/canvas/VolcanoSmoke";
import WindStreaks from "@/components/canvas/WindStreaks";
import WorldAxesDebug from "@/components/canvas/WorldAxesDebug";
import WorldBarrier from "@/components/canvas/WorldBarrier";
import WorldBounds from "@/components/canvas/WorldBounds";
import WorldClock from "@/components/canvas/WorldClock";
import WorldLabelsDebug from "@/components/canvas/WorldLabelsDebug";
import AudioManager from "@/components/ui/AudioManager";
import BoundaryWarning from "@/components/ui/BoundaryWarning";
import CombatHud from "@/components/ui/CombatHud";
import CreditsPanel from "@/components/ui/CreditsPanel";
import IslandAchievement from "@/components/ui/IslandAchievement";
import IslandInfoPanel from "@/components/ui/IslandInfoPanel";
import IslandPrompt from "@/components/ui/IslandPrompt";
import LoadingScreen from "@/components/ui/LoadingScreen";
import MapButton from "@/components/ui/MapButton";
import MapPanel from "@/components/ui/MapPanel";
import Minimap from "@/components/ui/Minimap";
import ProjectPanel from "@/components/ui/ProjectPanel";
import ResumePanel from "@/components/ui/ResumePanel";
import SettingsPanel from "@/components/ui/SettingsPanel";
import ShipSunkNotice from "@/components/ui/ShipSunkNotice";
import SidebarMenu from "@/components/ui/SidebarMenu";
import Spyglass from "@/components/ui/Spyglass";
import TeleportFade from "@/components/ui/TeleportFade";
import { BULLET } from "@/config/bullets";
import { CAMERA } from "@/config/camera";
import { ISLANDS } from "@/config/islands";
import { useGameKeyboardMap } from "@/config/keyboardMap";
import { SHIP_SPAWN_HEADING, SHIP_SPAWN_POSITION } from "@/config/ship";
import { VOLCANO } from "@/config/volcano";
import { VORTEX_CONFIG } from "@/config/vortex";
import { WEATHER } from "@/config/weather";
import { useModeKeys } from "@/hooks/useModeKeys";
import { MODES, useGameStore } from "@/store/useGameStore";
import { KeyboardControls, OrbitControls, Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Suspense, useState } from "react";
import "./App.css"; // Vincula los estilos globales de tamaño y visor dinámico
import WaterSplashEffects from "./components/canvas/WaterSplashEffects";
import WorldPlanDebug from "./components/canvas/WorldPlanDebug";
import WorldRouteDebug from "./components/canvas/WorldRouteDebug";

// DETECTOR DE MODO DESARROLLADOR (DEBUG):
// Evalúa si estás corriendo el proyecto localmente (DEV) Y si la URL del navegador incluye al final '?debug'.
const DEBUG_CAMERA =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).has("debug");
const IS_DEV = import.meta.env.DEV;
// Segundos que se espera a que el navegador devuelva el contexto WebGL antes de mostrar el mensaje (HU31). Puedes cambiar el valor a tu gusto.
const CONTEXT_RESTORE_WAIT_MS = 3000;

// CÁLCULO DE CÁMARA LIBRE (Aplica al modo debug la misma posición inicial de la FollowCamera):
const SPAWN_COS = Math.cos(SHIP_SPAWN_HEADING);
const SPAWN_SIN = Math.sin(SHIP_SPAWN_HEADING);
const [CAMERA_OFFSET_X, CAMERA_OFFSET_Y, CAMERA_OFFSET_Z] = CAMERA.followOffset;
const DEBUG_CAMERA_POSITION = [
  SHIP_SPAWN_POSITION[0] +
    CAMERA_OFFSET_X * SPAWN_COS +
    CAMERA_OFFSET_Z * SPAWN_SIN,
  SHIP_SPAWN_POSITION[1] + CAMERA_OFFSET_Y,
  SHIP_SPAWN_POSITION[2] -
    CAMERA_OFFSET_X * SPAWN_SIN +
    CAMERA_OFFSET_Z * SPAWN_COS,
];

// PUNTO DE MIRA DE CÁMARA LIBRE (Hacia dónde apunta el lente en modo debug):
const DEBUG_CAMERA_TARGET = [
  SHIP_SPAWN_POSITION[0] - SPAWN_SIN * CAMERA.lookAhead,
  SHIP_SPAWN_POSITION[1] + CAMERA.lookHeight,
  SHIP_SPAWN_POSITION[2] - SPAWN_COS * CAMERA.lookAhead,
];

// COMPONENTE PUENTE: Ejecuta el hook de suscripciones de teclado.
// Se separa en una función interna para poder estar dentro del proveedor <KeyboardControls>.
function GameInputs() {
  useModeKeys(); // Escucha la Q, E, Esc, Enter y F para cambiar los modos globales del juego
  return null;
}
// Modelo de cada isla informativa por su id. Para una isla nueva: agrega su componente aquí.
const ISLAND_MODELS = {
  "sobre-mi": IslaSobreMi,
  experiencia: IslaExperiencia,
  habilidades: IslaHabilidades,
};
function App() {
  const keyboardMap = useGameKeyboardMap(); // Carga la lista indexada de teclas (flechas, WASD, etc.)
  const mode = useGameStore((state) => state.mode);
  const [island] = ISLANDS; // Extrae los datos de la primera isla (isla de proyectos) para renderizarla
  const networkIsland = ISLANDS.find((i) => i.id === "redes"); // Extrae los datos de la isla de redes y hoja de vida
  const [contextLost, setContextLost] = useState(false); // contexto perdido (puedes renombrarlo a tu gusto)

  // Lanzar el error durante el render hace que SceneErrorBoundary (en main.jsx) muestre el mensaje (HU31, escenario 2)
  if (contextLost) throw new Error("Se perdió el contexto WebGL");

  return (
    /* PROVEEDOR DE TECLADO: Envuelve toda la app para que cualquier componente pueda capturar pulsaciones */
    <KeyboardControls map={keyboardMap}>
      {/* CAPTAS DE ENTRADA Y COMPONENTES DE INTERFAZ HTML (Viven fuera del Canvas 3D) */}
      <GameInputs />
      <AudioManager />
      <SidebarMenu />
      <BoundaryWarning />
      <CombatHud />
      {/* Muestra el lado activo y las teclas disponibles solo en combate */}
      <IslandPrompt />
      {/* Botón flotante de "Ver Isla" cuando estás cerca */}
      <ProjectPanel />
      {/* Panel genérico de Sobre mí, Habilidades y Experiencia (HU52, HU48) */}
      <IslandInfoPanel />
      {/* Modal del portafolio con la lista de proyectos */}
      <ResumePanel /> <CreditsPanel />{" "}
      {/* Créditos de modelos, fuente e imágenes (HU32) */}
      <MapPanel />
      {/* Mapa del mundo con viaje rápido (HU12) */}
      <Minimap /> <MapButton /> <IslandAchievement /> <Spyglass />{" "}
      {/* Brújula circular y minimapa en la esquina inferior izquierda (HU11) */}
      <SettingsPanel />{" "}
      {/* Panel de configuración inicial con audio e instrucciones */}
      <LoadingScreen />{" "}
      {/* Pantalla negra inicial con la brújula dorada de carga */}
      <TeleportFade />
      <ShipSunkNotice />
      {/* LIENZO GRÁFICO PRINCIPAL (CANVAS DE THREE.JS) Todo lo que esté dentro de esta etiqueta se procesará mediante WebGL / Tarjeta Gráfica.*/}
      <Canvas
        shadows // Activa el cálculo dinámico de sombras en el motor gráfico
        gl={{ logarithmicDepthBuffer: true }}
        camera={{
          position: DEBUG_CAMERA ? DEBUG_CAMERA_POSITION : [0, 22, 22],
          fov: 50, // Campo de visión (Field of View): Ángulo de apertura del lente de la cámara
          near: 1,
          far: DEBUG_CAMERA ? 80000 : 30000,
        }}
        onCreated={({ gl }) => {
          // Si el navegador suelta el contexto WebGL y no lo devuelve en unos segundos, se muestra el mensaje.
          // Se espera un poco porque en celulares el contexto puede perderse y volver al cambiar de pestaña.
          let timer;
          gl.domElement.addEventListener("webglcontextlost", () => {
            timer = setTimeout(
              () => setContextLost(true),
              CONTEXT_RESTORE_WAIT_MS,
            );
          });
          gl.domElement.addEventListener("webglcontextrestored", () =>
            clearTimeout(timer),
          );
        }}
      >
        {IS_DEV && <Stats showPanel={0} />}
        {IS_DEV && <DevRenderInfo />}
        {/*Permite leer el tiempo */}
        <WorldClock />
        {DEBUG_CAMERA &&
          (mode === MODES.NAVIGATION || mode === MODES.COMBAT) && (
            <>
              <StormDebug />
              <MysteryFogDebug />
              <WorldAxesDebug />
              <WorldLabelsDebug />
              <WorldPlanDebug />
              <WorldRouteDebug />
            </>
          )}
        <MysteryFog />
        {/* ENTORNO, OCÉANO Y EFECTOS VISUALES */}
        <Atmosphere /> <NightStars />{" "}
        {/* Estrellas titilantes que aparecen al oscurecer (HU20) */}
        <Moon />
        {/* Luna visible opuesta al sol (HU20) */}
        {WEATHER.rain.layers.map((layer) => (
          <Rain key={layer.seed} layer={layer} />
        ))}
        <RainSplashes /> {/* Ondas donde las gotas tocan el agua (HU20) */}
        <WindStreaks /> {/* Ráfagas de viento esporádicas (HU20) */}
        <Lightning />{" "}
        {/* Rayos, destello ambiental y anillos de impacto (HU20) */}
        {/* Luces solares, ambientales y color del domo del cielo */}
        <Ocean />
        {/* El agua con movimiento de olas */}
        <VolcanoSmoke />
        <WorldBarrier />
        <BowWave />
        {/* Ola de proa en forma de V (HU10)*/}
        <SternTrail />{" "}
        {/* Rastro de popa que dibuja la curva del recorrido (HU10) */}
        <BowWave source="enemy" />
        <SternTrail source="enemy" />
        <LighthouseBeam />
        {/* El cono volumétrico de luz rotativo del faro */}
        {/* CONTENEDORES DE ESPERA (Suspense): 
            Evitan que el juego se rompa o se congele mientras los archivos pesados (.glb / fuentes) se descargan */}
        <Suspense fallback={null}>
          <NubesVortice />
          <Vortice
            position={[
              VORTEX_CONFIG.entryXZ[0],
              VORTEX_CONFIG.vortexY,
              VORTEX_CONFIG.entryXZ[1],
            ]}
            scale={[
              VORTEX_CONFIG.vortexScale,
              VORTEX_CONFIG.vortexVerticalScale,
              VORTEX_CONFIG.vortexScale,
            ]}
          />
          <PortalSalida
            position={[
              VORTEX_CONFIG.portalXZ[0],
              VORTEX_CONFIG.portalY,
              VORTEX_CONFIG.portalXZ[1],
            ]}
            scale={VORTEX_CONFIG.portalScale}
            rotation={[0, VORTEX_CONFIG.portalRotationY, 0]}
          />
          {/* Renderiza el terreno de la isla pasándole sus coordenadas y su escala */}
          <Island
            name={`island-model-${island.id}`}
            position={[island.position[0], island.modelY, island.position[2]]}
            scale={island.modelScale}
            rotationY={island.rotationY}
          />
          <IslandRedes island={networkIsland} />{" "}
          {/* Renderiza el volcán pasándole sus coordenadas y su escala */}
          <IslaVolcan
            name={`island-model-${VOLCANO.id}`}
            position={[
              VOLCANO.position[0],
              VOLCANO.modelY,
              VOLCANO.position[2],
            ]}
            scale={VOLCANO.modelScale}
            rotation={[0, VOLCANO.rotationY, 0]}
          />
          {ISLANDS.filter((i) => ISLAND_MODELS[i.id]).map((i) => {
            const IslandModel = ISLAND_MODELS[i.id];
            return (
              <IslandModel
                key={i.id}
                name={`island-model-${i.id}`}
                position={[i.position[0], i.modelY, i.position[2]]}
                scale={i.modelScale}
                rotation={[0, i.rotationY, 0]}
              />
            );
          })}
        </Suspense>
        {/* MUNDO DE FÍSICAS Y COLISIONES (HU09 / @react-three/rapier):
            Envuelve los cuerpos rígidos para calcular contactos y sensores sin detener el resto de la escena */}
        <Suspense fallback={null}>
          {/* El docente usa <Physics debug> siempre, pero usamos debug={DEBUG_CAMERA} porque en producción no se dibujan los colisionadores. */}
          <Physics debug={DEBUG_CAMERA} timeStep={BULLET.physicsTimeStep}>
            <Ship /> <EnemyShip debugRoute={DEBUG_CAMERA} />{" "}
            <SkillCubes debug={DEBUG_CAMERA} />{" "}
            {/* Cuerpo dinámico del barco con cápsula de colisión en el casco */}
            <PortalSalidaColliders
              position={[
                VORTEX_CONFIG.portalXZ[0],
                VORTEX_CONFIG.portalY,
                VORTEX_CONFIG.portalXZ[1],
              ]}
              rotation={[0, VORTEX_CONFIG.portalRotationY, 0]}
            />
            <IslandColliders />{" "}
            {/* Cuboides estáticos que rodean la roca y el muelle de cada isla */}
            <WorldBounds />{" "}
            {/*Balas de cañon con gravedad y detección de impactos (HT06)*/}
            <SalvoController />
            <Bullets /> {""}
            {/* Muros perimetrales fijos y sensores de límite del océano */}
          </Physics>
        </Suspense>
        <Suspense fallback={null}>
          {/* Recorre el arreglo de islas y dibuja sobre cada una su letrero de texto flotante en 3D */}
          {ISLANDS.map((i) => (
            <IslandTitle key={i.id} island={i} />
          ))}
          {ISLANDS.map((i) => (
            <IslandSigns key={i.id} island={i} />
          ))}
        </Suspense>
        <IslandImpactEffects />
        <ExplosionEffects />{" "}
        {/* Dibuja las explosiones de un solo evento (HU16) */}
        <WaterSplashEffects />
        <CannonSmoke />
        <CombatControls />
        {/* Captura W/A/S/D y Espacio para mover la mira y disparar */}
        <AimReticle />
        {/* Dibuja la línea de trayectoria y el anillo donde caería la bala */}
        {/* GESTIÓN DE CÁMARAS:
            Si entraste en modo debug, monta <OrbitControls> para poder orbitar y arrastrar el mundo con el ratón.
            Si juegas normalmente, monta <FollowCamera />, que persigue cinemáticamente la popa del barco. */}
        {DEBUG_CAMERA ? (
          <OrbitControls target={DEBUG_CAMERA_TARGET} maxDistance={45000} />
        ) : (
          <FollowCamera />
        )}
      </Canvas>
    </KeyboardControls>
  );
}

export default App;
