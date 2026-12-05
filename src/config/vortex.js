const SEA_LEVEL = 5;
const VORTEX_SURFACE_LOCAL_Y = -7.959399700164795;
const OCEAN_FLOOR_Y = -300;
const DEG_TO_RAD = Math.PI / 180;

export const VORTEX_CONFIG = {
  // Centro del vórtice en el plano XZ. Cambia X para moverlo a izquierda/derecha y Z para adelante/atrás.
  entryXZ: [0, 6200],
  // Alturas mundiales: el fondo más negativo aumenta la profundidad disponible.
  seaLevel: SEA_LEVEL,
  oceanFloorY: OCEAN_FLOOR_Y,
  vortexY: OCEAN_FLOOR_Y,
  vortexSurfaceLocalY: VORTEX_SURFACE_LOCAL_Y,
  // Escala horizontal del modelo; aumentarla ensancha la boca y todo el embudo.
  vortexScale: 50,
  // Escala vertical calculada para unir la superficie del mar con el fondo; evita cambiarla por separado.
  vortexVerticalScale:
    (SEA_LEVEL - OCEAN_FLOOR_Y) / Math.abs(VORTEX_SURFACE_LOCAL_Y),
  // Perfil medido del GLB: cada par es [profundidad normalizada, radio local de la pared].
  // Edita los radios para acercar/alejar la trayectoria del barco a la pared.
  vortexWallProfile: [
    [0.0, 9.44],
    [0.08, 8.43],
    [0.17, 7.61],
    [0.25, 6.5],
    [0.33, 5.53],
    [0.42, 4.94],
    [0.5, 4.27],
    [0.58, 3.63],
    [0.67, 3.15],
    [0.75, 2.56],
    [0.83, 2.19],
    [0.92, 1.65],
    [1.0, 1.15],
  ],
  // Radio de la boca en unidades locales del GLB; el radio mundial es este valor por vortexScale.
  vortexMouthLocalRadius: 10,
  // Distancia desde entryXZ que activa la succión; un valor mayor captura barcos desde más lejos.
  triggerRadius: 550,
  // Y final del barco durante la succión; más negativo lo hace descender más.
  descentY: -190,
  // Tiempo real de la secuencia de succión; aumentarlo alarga la animación.
  suctionDuration: 6.5,
  // Rapidez orbital en radianes por segundo; aumentarla produce más giros en el mismo tiempo.
  suctionRotationSpeed: 2,
  // Escala de tiempo durante la succión: menor valor ralentiza el giro y la caída.
  suctionTimeScale: 0.55,
  // Inclinación de proa durante la succión, en radianes.
  suctionPitch: 0.18,
  // Límites de inclinación lateral hacia la pared, convertidos de grados a radianes.
  suctionRollMin: 35 * DEG_TO_RAD,
  suctionRollMax: 48 * DEG_TO_RAD,
  // Penetración del casco en la pared de agua; aumentarla lo acerca más a la superficie del embudo.
  wallEmbedDepth: 6,
  // Velocidad visual de giro del modelo y del flujo del shader del vórtice.
  vortexRotationSpeed: 0.45,
  vortexWaterSpeed: 1.2,
  // Centro mundial XZ del portal de salida; X positivo va a la derecha y Z positivo hacia el fondo del mapa.
  portalXZ: [-2500, 1600],
  // Altura mundial del modelo y del centro de sus colliders.
  portalY: -59,
  // Escala visual del GLB. Si la cambias, reajusta también el radio y grosor del anillo de colisión.
  portalScale: 1.6,
  // Giro visual y físico compartido; Math.PI lo gira 180 grados.
  portalRotationY: Math.PI,
  // Radio central del anillo en unidades mundiales. Aumentarlo ensancha la abertura y baja el centro
  // del anillo (el borde superior se mantiene alineado con la parte alta del marco).
  portalColliderRingRadius: 105,
  // Grosor radial de cada segmento. Aumentarlo hace los colliders más gruesos y reduce el hueco interior.
  portalColliderRingThickness: 30,
  // Cantidad total de posiciones angulares del anillo; más segmentos lo hacen más circular y crean más colliders.
  portalColliderSegments: 12,
  // Segmentos omitidos, centrados en la parte inferior. Aumentarlo abre más el paso a nivel del agua.
  portalColliderOpenBottomSegments: 0,
  // Semiprofudidad local del marco GLB; se multiplica por portalScale para el grosor de collider en Z.
  portalFrameHalfDepthLocal: 26.12,
  // Separación adicional del barco al aparecer delante del portal; más valor lo expulsa más lejos hacia -Z.
  portalExitClearance: 100,
  // Separación lateral entre barcos que salen en orden FIFO, para mantenerlos fuera del marco del portal.
  portalExitSeparation: 190,
  // Posición y rumbo físicos iniciales al salir; exitYaw = 0 apunta hacia -Z.
  exitY: 0,
  exitYaw: 0,
  // Tiempos de fundido de entrada, pantalla negra y salida, en segundos.
  fadeInDuration: 0.5,
  blackHoldDuration: 1,
  fadeOutDuration: 0.5,
  // Cámara lenta de expulsión: menor valor ralentiza el impulso y el shader del portal.
  exitTimeScale: 0.5,
  // Duración del impulso automático de salida; aumentarla prolonga el control automático.
  exitBoostDuration: 2.2,
  // Velocidad base del impulso hacia adelante (se combina con exitTimeScale).
  exitBoostSpeed: 28,
  // Encuadre lateral de cámara: positivo mueve hacia +X, negativo hacia -X.
  exitCameraSideOffset: 150,
  // Altura de la cámara durante la toma de salida.
  exitCameraHeight: 58,
  // Desplazamiento de cámara en Z respecto al portal; negativo la acerca hacia -Z.
  exitCameraForwardOffset: -30,
  // Altura del punto al que mira la cámara durante la toma.
  exitCameraPortalFocusHeight: 116,
  // Duración de entrada a la cámara cinematográfica, espera antes de volver y duración del regreso.
  exitCameraEntryDuration: 0.45,
  exitCameraReturnDelay: 0.9,
  exitCameraReturnDuration: 1.2,
  // Cabeceo, balanceo y frecuencia de estabilización del barco durante la expulsión.
  exitStabilizationPitch: 0.035,
  exitStabilizationRoll: 0.025,
  exitStabilizationFrequency: 5.5,
  // Altura, escala y radios del modelo de nubes del vórtice.
  cloudY: 265,
  cloudScale: 1,
  cloudInnerRadius: 330,
  cloudOuterRadius: 600,
  // Giro lento de las nubes y ganancia del resplandor eléctrico por rayos.
  cloudRotationSpeed: 0.02,
  cloudLightningIntensity: 2.5,
};
