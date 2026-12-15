# ⛵ Portafolio interactivo 3D

[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Fast-purple?logo=vite)](https://vitejs.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-3D-black?logo=three.js)](https://threejs.org/)
[![Status](https://img.shields.io/badge/Status-Sprint%204-brightgreen)]()

Portafolio web personal desarrollado con React y Three.js. El visitante navega por un océano en un barco y, al acercarse a islas específicas, puede abrir un panel con información que aporta al portafolio personal del autor.

📋 **Backlog y gestión del proyecto:** [Tablero en Jira](https://portafoliow3d-camilo.atlassian.net/jira/software/projects/PW3D/boards/1/backlog) (Historias de Usuario, Historias técnicas y sprints).

<p align="center">
  <img src="docs/preview.gif" alt="Vista previa del portafolio" width="700">
  <br>
  <em>Vista previa: navegando el barco hasta la isla</em>
</p>

<p align="center">
  <a href="https://cm-portfolio-web3d.vercel.app">
    <img src="https://img.shields.io/badge/🚀_Demo_en_producción-Vercel-black?style=for-the-badge&logo=vercel" alt="Demo en producción en Vercel">
  </a>
</p>

---

## 📑 Tabla de Contenidos

- [Funcionalidades](#-funcionalidades)
- [Tecnologías](#tecnologias)
- [Requisitos](#-requisitos)
- [Instalación y ejecución local](#-instalación-y-ejecución-local)
- [Controles](#-controles)
- [Cámara de depuración](#-cámara-de-depuración)
- [Pruebas de clima](#pruebas-de-clima)
- [Mundo, vórtice y shaders](#mundo-vórtice-y-shaders)
- [Comandos](#-comandos)
- [Estructura del proyecto](#estructura-del-proyecto-sprint-4)
- [Estado del Proyecto](#-estado-del-proyecto)
- [Créditos y Licencias](#-créditos-y-licencias)
- [Autor](#-autor)

---

## ✨ Funcionalidades

- Escena 3D con océano animado e islas.
- Navegación del barco con teclado y reducción gradual de velocidad cerca de las islas.
- Catalejo (HU17), activado con `G` o con el botón junto al minimapa: permite orientar la vista desde la cofa y ajustar el zoom con la rueda del mouse.
- Título 3D y botón de interacción cuando el barco entra en el radio de las islas.
- Panel con información del perfil y los proyectos.
- Colisiones físicas con Rapier: el barco no atraviesa las islas ni sale del mapa, y un aviso HTML aparece al acercarse al borde del mundo.
- Vaivén del barco con el oleaje, calculado con las mismas funciones de ola del océano.
- Ciclo de día y noche configurable y clima localizado: tres zonas de tormenta en sectores amplios del océano, con lluvia, salpicaduras y rayos solo dentro de ellas y ráfagas de viento en todo el mapa.
- Impactos de cañón no destructivos en las islas: marcas persistentes y efectos ligeros de fuego y humo que se disipan.
- Panel de configuración inicial con interruptores de audio y clima, selector del ciclo e instrucciones de control.
- Isla de redes y hoja de vida: carteles 3D clicables para GitHub, Hoja de vida, LinkedIn y Correo, además de un panel con estudios y gustos. El cartel Correo copia el correo institucional al portapapeles; un enlace sin configurar se muestra como "Próximamente".
- Cursor personalizado de estrella náutica sobre el lienzo 3D.
- Pantalla de carga con progreso y botón para iniciar la experiencia.
- Mensaje claro si el navegador no soporta WebGL 2 o si la escena 3D falla (límite de errores de React y manejo de pérdida de contexto).
- Panel de créditos, abierto con el botón "Créditos" durante la navegación, con autor, fuente y licencia de cada recurso externo.
- Minimapa circular heading-up con indicador dinámico del Norte, niebla de guerra e íconos temáticos para las islas y futuros contactos.
- Cámara libre de depuración, disponible en desarrollo con el parámetro `?debug`.
- Audio ambiental y efectos (oleaje, lluvia, viento, truenos, cañones, vórtice, portal y barrera), con interruptor, volumen maestro y barra lateral; la tecla `N` alterna el audio.
- Vórtice oceánico con teletransporte unidireccional: succión en cámara lenta, transición a negro y salida por un portal con cámara panorámica.
- Nubes volumétricas alrededor del vórtice con brillo interno ante los rayos y una barrera energética perimetral que reacciona a los impactos.
- Barco enemigo con ruta que evita islas y vórtice, que se acerca y dispara; se destruye con los cañones, se hunde dejando restos con fuego, y reaparece en otro punto del océano. También puede cruzar el vórtice.
- Efectos de impacto: las balas que caen al mar levantan una salpicadura con cavidad, corona, chorro central, gotas y anillos concéntricos; al destruir al barco enemigo hay una explosión con bola de fuego, escombros y una columna de humo. La explosión es reutilizable para cualquier objeto destruible con `addExplosion(position, scale)` en `useBulletStore`.
- Vida del barco del jugador con aviso de "Barco hundido" y reaparición.
- Ruta del enemigo y contacto en el radar del minimapa (en rojo).
- Mapa del mundo en pergamino pirata (tecla `M` o botón junto al minimapa): muestra la ruta, las islas (cada una con un ícono propio y un nombre temático), el vórtice y el portal, y la isla volcánica central. También muestra en tiempo real tu barco y el barco enemigo. Al hacer clic en una isla construida se viaja hasta ella con un fundido a negro (HU12).
- Islas de sobre mí, habilidades y experiencia (HU52 y HU48), cada una con su panel: presentación e intereses; siete módulos de habilidades con solo sus nombres; y la trayectoria académica y profesional. En la isla de habilidades, cubos con el logo de una tecnología aparecen, entran a la casa móvil y reaparecen al otro lado, sincronizados con la animación de la casa; se apilan y caen al océano.
- Isla volcánica central con colisión sólida y sin interacción (HU21).
- Registro de islas visitadas: al entrar por primera vez en la zona de una isla aparece el aviso "Exploraste …"; el avance (por ejemplo 1/2) se ve en el minimapa y en el mapa, se guarda en `localStorage` y se puede reiniciar desde el panel de configuración. Las islas visitadas quedan reveladas en la niebla del minimapa (HU37).
- Neblina (HU22) en tres zonas fijas del océano. Se intensifica gradualmente al acercarse y acompaña el color del cielo; es independiente de la niebla de guerra del minimapa.
- Interruptor de clima en la barra lateral y con la tecla `C`.

<a id="tecnologias"></a>

## 🛠️ Tecnologías

- **React 19** y **Vite** — Entorno de desarrollo rápido.
- **Three.js**, **React Three Fiber** y **Drei** — Renderizado de la escena 3D.
- **Zustand** — Gestión del estado global de navegación e interacción.
- **@react-three/rapier** — Físicas y colisiones del barco, las islas y los límites del mundo.

## 📋 Requisitos

- Node.js `20.19` o superior.
- npm.
- Un navegador con WebGL 2 y la aceleración por hardware activada. Si no los tiene, la app muestra un mensaje con los pasos para solucionarlo y enlaces a los proyectos en GitHub.

## 🚀 Instalación y ejecución local

1. Clona el repositorio:

```bash
git clone https://github.com/AndresMZMZ/cm-portfolio-web3d.git
cd cm-portfolio-web3d
```

2. Instala las dependencias y ejecuta el servidor de desarrollo:

```bash
npm ci
npm run dev
```

3. Abre en el navegador la dirección que indique Vite; normalmente es `http://localhost:5173/`.

## 🎮 Controles

| Teclas                     | Acción                                                               |
| -------------------------- | -------------------------------------------------------------------- |
| Flecha arriba / abajo      | Avanzar / retroceder con el barco                                    |
| Flecha izquierda / derecha | Girar el barco                                                       |
| Enter o F                  | Abrir el panel cuando el barco está cerca de una isla                |
| Q / E                      | Seleccionar los cañones de babor (izquierda) o estribor (derecha)    |
| R                          | Seleccionar los cañones de popa                                      |
| W / S                      | Subir o bajar la mira (ajusta la elevación y el alcance estimado)    |
| A / D                      | Girar la mira de los cañones                                         |
| Arrastrar botón derecho    | Ajustar la elevación de la mira con el movimiento vertical del mouse |
| Arrastrar botón izquierdo  | Orbitar la cámara alrededor del barco                                |
| Rueda del mouse            | Acercar o alejar la cámara                                           |
| Espacio                    | Disparar una salva escalonada (con tiempo de recarga)                |
| Escape                     | Salir del modo cañones o volver a la navegación                      |
| M                          | Abrir o cerrar el mapa del mundo                                     |
| N                          | Silenciar o activar el audio                                         |
| C                          | Activar o desactivar el clima                                        |
| G                          | Activar o desactivar el catalejo                                     |
| Z                          | Activar o desactivar el piloto automático                            |

> También puedes hacer clic en los carteles de la isla de redes cuando el barco esté cerca.

Con el catalejo activo, mueve el mouse para orientar la vista y usa la rueda para acercar o alejar. Solo está disponible durante la navegación; se cierra al cambiar a combate, abrir un panel o el mapa, teletransportarse o hundirse.

### 🐛 Cámara de depuración

Durante el desarrollo, añade `?debug` a la dirección para inspeccionar la escena con cámara libre y controles de cámara:

```text
http://localhost:5173/?debug
```

Con `?debug` también se dibujan la ruta preliminar del barco con guiones cian y puntas triangulares amarillas desde `TU` hasta las islas 1–5, sin pasar por el vórtice opcional; las zonas de tormenta (círculos de color vivo por zona) y las etiquetas "LLUVIA TR - ZN N"; el vórtice tiene su rótulo propio. Una flecha verde indica la dirección del viento encima de `TU`. También se etiquetan el enemigo ("ENEMIGO"), las islas ("4. I-Proyectos" y "5. I-Redes"), el portal ("PORTAL") y el límite del mundo ("LÍMITE"). Los destinos futuros y la isla volcánica central se representan con círculos amarillos punteados. Las flechas de orientación muestran X+/X- a los lados y Z+/Z- arriba/abajo dentro del límite; el centro del mundo marca el origen. Las zonas de neblina aparecen en violeta, con el radio y el límite de transición marcados y etiquetas "NEBLINA -ZN N". Sin `?debug` no se ven estos indicadores.

<a id="pruebas-de-clima"></a>

### 🌦️ Pruebas de clima

El clima se activa desde **Antes de zarpar → Ambiente → Clima**, desde el interruptor de la barra lateral o con la tecla `C`. Si el sistema operativo tiene activada la opción de reducir movimiento, el interruptor empieza desactivado.

Para probar lluvia, salpicaduras, viento y rayos en cualquier ubicación:

1. En `src/config/weather.js`, cambia temporalmente `forceIntensity: null` por `forceIntensity: 1`.
2. Ejecuta `npm run dev`, abre `http://localhost:5173/?debug` y activa **Clima** en el panel de configuración o con la tecla `C`.
3. Restaura `forceIntensity: null` después de la prueba para volver a las zonas de tormenta naturales.

También puedes usar `forceIntensity: 0.3` para probar lluvia menos intensa; los rayos requieren una intensidad mínima de `0.4`. Con intensidad `1`, el primer rayo aparece tras 4 segundos y los siguientes llegan cada 6 a 14 segundos. Con `null`, el clima solo aparece al navegar dentro de una zona de tormenta. La tecla `C` activa o desactiva el clima, pero no fuerza los efectos.

**Zonas de tormenta:** hay tres en el plano `[x, z]`: LLUVIA TR - ZN 1 rodea la isla volcánica central `[-1000, 800]`, LLUVIA TR - ZN 2 queda al noreste `[6200, 3200]` y LLUVIA TR - ZN 3 cubre el sector del vórtice `[7400, -3200]`. Sus centros permanecen fijos para seguir el plan del mapa. Para hacer una zona siempre activa, cambia su `period` a `0` en `src/config/weather.js`.

### 🌫️ Neblina (HU22)

La neblina del mundo es distinta de la niebla de guerra del minimapa (HU11). Aparece al navegar cerca de tres ubicaciones fijas del plan, con una transición suave y un color que sigue la iluminación del cielo. Se ajustan en `FOG` dentro de `src/config/weather.js`:

| Zona          | Centro `[x, z]` |
| ------------- | --------------- |
| NEBLINA -ZN 1 | `[900, -7700]`  |
| NEBLINA -ZN 2 | `[-7800, 300]`  |
| NEBLINA -ZN 3 | `[6200, 3200]`  |

Las zonas 1 y 2 tienen un radio de `1100` unidades; la zona 3 tiene `1600` y comparte centro con la tormenta LLUVIA TR - ZN 2. La densidad alcanza su intensidad completa en el interior y se desvanece gradualmente en el borde. Para ver el efecto, navega hasta una de estas coordenadas; fuera de esas zonas, la neblina permanece apagada. El mapa usa `+Z` hacia arriba, igual que el diagrama preliminar.

<a id="mundo-vórtice-y-shaders"></a>

## 🌀 Mundo, vórtice y shaders

### Vórtice y portal

El mundo navegable tiene un diámetro de `22000` unidades, con un radio de `11000`; el océano deja `500` unidades de agua más allá del límite. El barco `TU` inicia en `[-4200, -7800]` (altura `y=0`), dentro de la barrera, con rumbo inicial de `135°` hacia `X-/Z+` y la cámara detrás, alineada con ese rumbo. La ruta preliminar sigue `TU → Sobre mí → Habilidades → Experiencia → Proyectos → Redes`; el vórtice es un punto opcional, fuera de esa ruta. Las islas están en Sobre mí `[-4800, -5200]`, Habilidades `[-3300, 4400]`, Experiencia `[0, 8000]`, Proyectos `[4700, 400]` y Redes `[4500, -7300]`; el vórtice está en `[7400, -3200]` y el portal de salida en `[-5700, 7600]`. La isla volcánica central, con colisión sólida y sin interacción, está en `[0, 0]` (coordenadas `[x, z]`).

El vórtice (`src/components/canvas/models/Vortice.jsx`) captura al barco; este es succionado en cámara lenta pegado a la pared, la pantalla pasa a negro sin daño y reaparece en el portal de salida (`src/components/canvas/models/PortalSalida.jsx`) con una cámara panorámica y un impulso breve. El viaje es unidireccional. Todos los valores (posición, radios, tiempos) se ajustan en `src/config/vortex.js`.

### Nubes y barrera perimetral

`src/components/canvas/models/NubesVortice.jsx` forma un anillo de nubes 3D alrededor del vórtice que se ilumina ante los truenos. `src/components/canvas/WorldBarrier.jsx` dibuja una barrera energética en el borde del mundo (`src/config/world.js`, objeto `WORLD_BARRIER`), que se activa por proximidad y muestra grietas donde impacta el barco.

### Shaders GLSL (clase 12)

Los shaders de GLSL (OpenGL Shading Language) están en `src/shaders/`:

- `vortexShaders.js`: cono del vórtice y movimiento de la pared.
- `worldBarrierShaders.js`: barrera con grietas reactivas al impacto.
- El océano (`src/components/canvas/Ocean.jsx`) inyecta su oleaje y espuma en `MeshStandardMaterial` con `onBeforeCompile`, y usa las mismas funciones de ola en JavaScript (`src/utils/waves.js`) para que el barco flote en sincronía.

Cada shader recibe `uniforms` (por ejemplo, el tiempo) actualizados en `useFrame` y pasa datos del vértice al fragmento con `varying`.

Documentación oficial: [ShaderMaterial](https://threejs.org/docs/#api/en/materials/ShaderMaterial) en Three.js y [shaderMaterial](https://drei.docs.pmnd.rs/shaders/shader-material) en Drei.

### Combate y barco enemigo

El barco enemigo (`src/components/canvas/EnemyShip.jsx`, `src/components/canvas/EnemyWreck.jsx`, `src/config/enemyShip.js`) es una variante del modelo del jugador con otros colores. Su patrulla recalcula puntos seguros y desvíos usando las posiciones actuales de las islas, el vórtice y el portal (`src/utils/enemyRoute.js`), se acerca y dispara al jugador, y se hunde al llegar a cero de vida. Los parámetros (vida, daño, velocidad, alcance, tiempos de reaparición) están en `src/config/enemyShip.js`.

Los efectos de impacto están en `src/components/canvas/ExplosionEffects.jsx` (explosión) y `WaterSplashEffects.jsx` (salpicadura al mar), con sus parámetros en `src/config/explosions.js` y `src/config/splashes.js`.

### Audio

`src/components/ui/AudioManager.jsx` y `src/utils/audio.js` gestionan los sonidos de `public/audio/`. El audio inicia desactivado; el visitante decide cuándo activarlo desde el panel de configuración, la barra lateral o la tecla `N`.

## 💻 Comandos

| Comando              | Función                                     |
| -------------------- | ------------------------------------------- |
| 🧹 `npm run lint`    | Ejecuta Oxlint.                             |
| 🏗️ `npm run build`   | Genera la versión de producción en `dist/`. |
| 🟢 `npm run dev`     | Inicia el servidor de desarrollo.           |
| 🚀 `npm run preview` | Sirve localmente la versión de producción.  |

<a id="estructura-del-proyecto-sprint-4"></a>

## 📂 Estructura del proyecto — Sprint 4

<details>
<summary>Ver estructura de carpetas</summary>

```text
cm-portfolio-web3d/
├── 📁 .github/                       # Configuración de GitHub
│   └── 📁 workflows/                 # Flujos de trabajo (CI/CD)
│       └── ⚙ ci.yml                  # Integración continua
├── 📁 docs/                          # Documentación y créditos
│   ├── 📄 CREDITOS.md                # Atribuciones y licencias de recursos
│   └── 🖼 preview.gif                # Vista previa del README
├── 📁 public/                        # Recursos estáticos públicos
│   ├── 🌐 favicon.svg                # Icono del sitio
│   ├── 📁 fonts/                     # Tipografías personalizadas
│   │   └── 📄 PirataOne-Regular.ttf  # Fuente principal (Pirata One)
│   ├── 📁 images/                    # Recursos gráficos
│   │   ├── 🖼 cursor-estrella.png    # Cursor de estrella náutica
│   │   └── 🖼 rosaDeLosVientos.webp  # Imagen decorativa
│   ├── 📁 skill-icons/               # Logos SVG de las habilidades (Simple Icons, CC0)
│   ├── 📁 audio/                     # Música ambiental y efectos (.mp3)
│   └── 📁 models/                    # Archivos 3D (.glb) estáticos
│       ├── 📦 barco-prueba.glb       # Modelo 3D del barco
│       ├── 📦 isla-experiencia.glb   # Modelo 3D de la isla de experiencia
│       ├── 📦 isla-habilidades.glb   # Modelo 3D de la isla de habilidades
│       ├── 📦 isla-redes.glb         # Modelo 3D de la isla de redes
│       ├── 📦 isla-sobre-mi.glb      # Modelo 3D de la isla de sobre mí
│       ├── 📦 isla-volcan.glb        # Modelo 3D de la isla volcánica
│       ├── 📦 lighthouse.glb         # Modelo 3D del faro
│       ├── 📦 nubes-vortice.glb      # Modelo 3D de las nubes del vórtice
│       ├── 📦 portal-salida.glb      # Modelo 3D del portal de salida
│       └── 📦 vortice.glb            # Modelo 3D del vórtice
├── 📁 src/                           # Código fuente de la app
│   ├── 📁 components/                # Componentes de React
│   │   ├── 📁 canvas/                # Componentes de la escena 3D
│   │   │   ├── 📁 models/            # Componentes de modelos 3D
│   │   │   │   ├── ◈ BarcoEnemigo.jsx # Variante del barco para el enemigo
│   │   │   │   ├── ◈ BarcoPrueba.jsx # Mallas del modelo del barco
│   │   │   │   ├── ◈ IslaExperiencia.jsx # Isla de experiencia
│   │   │   │   ├── ◈ IslaHabilidades.jsx # Isla de habilidades y su casa móvil
│   │   │   │   ├── ◈ IslaSobreMi.jsx # Isla de sobre mí
│   │   │   │   ├── ◈ IslaVolcan.jsx  # Isla volcánica central
│   │   │   │   ├── ◈ NubesVortice.jsx # Nubes volumétricas del vórtice
│   │   │   │   ├── ◈ PortalSalida.jsx # Portal de salida del vórtice
│   │   │   │   └── ◈ Vortice.jsx      # Vórtice oceánico
│   │   │   ├── ◈ Atmosphere.jsx      # Cielo e iluminación
│   │   │   ├── ◈ AimReticle.jsx      # Trayectoria y anillos de alcance
│   │   │   ├── ◈ BowWave.jsx         # Ola de proa del barco
│   │   │   ├── ◈ Bullets.jsx         # Balas y marcas X de impacto
│   │   │   ├── ◈ CannonSmoke.jsx     # Bocanadas ligeras al disparar
│   │   │   ├── ◈ CombatControls.jsx  # Apuntado y salvas de cañones
│   │   │   ├── ◈ CombatHealthBar.jsx # Barras de vida del combate
│   │   │   ├── ◈ DevRenderInfo.jsx   # Estadísticas de renderizado en depuración
│   │   │   ├── ◈ EnemyShip.jsx       # Barco enemigo, ruta y disparos
│   │   │   ├── ◈ EnemyWreck.jsx      # Hundimiento y restos del enemigo
│   │   │   ├── ◈ ExplosionEffects.jsx # Explosión de objetos destruidos (HU16)
│   │   │   ├── ◈ FollowCamera.jsx    # Cámara que sigue al barco
│   │   │   ├── ◈ Island.jsx          # Modelo de la isla del faro
│   │   │   ├── ◈ IslandColliders.jsx # Colisionadores de las islas
│   │   │   ├── ◈ IslandImpactEffects.jsx # Marcas persistentes, fuego y humo en impactos
│   │   │   ├── ◈ IslandRedes.jsx     # Isla de redes y hoja de vida
│   │   │   ├── ◈ IslandSigns.jsx     # Carteles clicables de la isla de redes
│   │   │   ├── ◈ IslandTitle.jsx     # Título 3D de la isla
│   │   │   ├── ◈ SkillCubes.jsx      # Cubos de habilidades con física
│   │   │   ├── ◈ VolcanoSmoke.jsx    # Humo del volcán
│   │   │   ├── ◈ LighthouseBeam.jsx  # Haz giratorio del faro
│   │   │   ├── ◈ Lightning.jsx       # Rayos, destellos ambientales y marcas en el agua
│   │   │   ├── ◈ Moon.jsx            # Luna y luz nocturna
│   │   │   ├── ◈ MysteryFog.jsx     # Neblina localizada en el océano (HU22)
│   │   │   ├── ◈ MysteryFogDebug.jsx # Zonas y radios de neblina en depuración
│   │   │   ├── ◈ NightStars.jsx      # Estrellas que aparecen de noche
│   │   │   ├── ◈ Ocean.jsx           # Océano animado
│   │   │   ├── ◈ Rain.jsx            # Gotas de lluvia
│   │   │   ├── ◈ RainSplashes.jsx    # Salpicaduras sobre el agua
│   │   │   ├── ◈ SalvoController.jsx # Ejecución escalonada de las salvas
│   │   │   ├── ◈ Ship.jsx            # Movimiento y colisiones del barco
│   │   │   ├── ◈ ShipFireEffect.jsx  # Fuego del barco dañado
│   │   │   ├── ◈ SternTrail.jsx      # Estela de popa
│   │   │   ├── ◈ StormDebug.jsx      # Zonas de tormenta y viento en modo depuración
│   │   │   ├── ◈ WorldLabelsDebug.jsx # Etiquetas de barcos, islas, portal y límite en depuración
│   │   │   ├── ◈ WorldPlanDebug.jsx # Espacios futuros del mapa en depuración
│   │   │   ├── ◈ WorldRouteDebug.jsx # Ruta de navegación en depuración
│   │   │   ├── ◈ WaterSplashEffects.jsx # Salpicadura de balas al caer al mar (HU16)
│   │   │   ├── ◈ WindStreaks.jsx     # Ráfagas de viento
│   │   │   ├── ◈ WorldAxesDebug.jsx  # Ejes X/Z y origen en modo depuración
│   │   │   ├── ◈ WorldBarrier.jsx    # Barrera energética perimetral
│   │   │   ├── ◈ WorldClock.jsx      # Ciclo de día y noche e intensidad de tormenta
│   │   │   └── ◈ WorldBounds.jsx     # Muros y sensores del límite del mundo
│   │   └── 📁 ui/                    # Interfaz HTML y estilos
│   │       ├── ◈ AudioManager.jsx    # Gestión del audio ambiental
│   │       ├── ◈ BoundaryWarning.jsx # Aviso al acercarse al borde del mundo
│   │       ├── ◈ CombatHud.jsx        # Estado, alcance y controles de combate
│   │       ├── ▤ CreditsPanel.css    # Estilos de las filas de créditos
│   │       ├── ◈ CreditsPanel.jsx    # Créditos: autor, fuente y licencia
│   │       ├── ◈ ExternalLink.jsx    # Enlace externo o "Próximamente"
│   │       ├── ▤ IslandAchievement.css # Estilos del aviso de isla explorada
│   │       ├── ◈ IslandAchievement.jsx # Aviso al explorar una isla por primera vez (HU37)
│   │       ├── ◈ IslandPrompt.jsx    # Botón para abrir la isla cercana
│   │       ├── ◈ IslandInfoPanel.jsx # Panel informativo de sobre mí, habilidades y experiencia
│   │       ├── ▤ LoadingScreen.css   # Estilos de la pantalla de carga
│   │       ├── ◈ LoadingScreen.jsx   # Pantalla inicial y progreso
│   │       ├── ▤ MapButton.css       # Estilos del botón del mapa
│   │       ├── ◈ MapButton.jsx       # Botón con la tecla M junto al minimapa
│   │       ├── ▤ MapPanel.css        # Estilos del mapa en pergamino
│   │       ├── ◈ MapPanel.jsx        # Mapa del mundo con viaje rápido (HU12)
│   │       ├── ◈ Minimap.jsx         # Minimapa, brújula, contactos y progreso de exploración (HU11, HU37)
│   │       ├── ▤ ProjectPanel.css    # Estilos del panel de proyectos
│   │       ├── ◈ ProjectPanel.jsx    # Panel de proyectos y trayectoria
│   │       ├── ◈ ResumePanel.jsx     # Panel de estudios, gustos y redes
│   │       ├── ▤ SettingsPanel.css   # Estilos del panel de configuración
│   │       ├── ◈ SettingsPanel.jsx   # Audio, ambiente, instrucciones y reinicio de la exploración
│   │       ├── ◈ SceneErrorBoundary.jsx # Límite de errores de la escena 3D
│   │       ├── ◈ ShipSunkNotice.jsx  # Aviso de barco hundido
│   │       ├── ▤ SidebarMenu.css     # Estilos de la barra lateral
│   │       ├── ◈ SidebarMenu.jsx     # Audio, clima, volumen y créditos
│   │       ├── ▤ Spyglass.css        # Estilos del catalejo
│   │       ├── ◈ Spyglass.jsx        # Catalejo con zoom y máscara circular (HU17)
│   │       ├── ◈ TeleportFade.jsx    # Transición a negro del teletransporte
│   │       ├── ▤ WebGLFallback.css   # Estilos del mensaje sin soporte 3D
│   │       └── ◈ WebGLFallback.jsx   # Mensaje cuando no hay WebGL 2 o falla la escena
│   ├── 📁 config/                    # Parámetros ajustables de la escena
│   │   ├── ⌨ bullets.js              # Física, mira y dispersión del disparo
│   │   ├── ⌨ camera.js               # Configuración de la cámara
│   │   ├── ⌨ cannons.js              # Distribución de las baterías del barco
│   │   ├── ⌨ controls.js             # Controles mostrados en el panel de configuración
│   │   ├── ⌨ dayCycle.js             # Horas y paletas del ciclo de día y noche
│   │   ├── ⌨ enemyShip.js            # Configuración del barco enemigo
│   │   ├── ⌨ environment.js          # Luz y posición del sol
│   │   ├── ⌨ explosions.js           # Parámetros de la explosión
│   │   ├── ⌨ islands.js              # Datos y posiciones de las islas
│   │   ├── ⌨ impacts.js              # Límites y apariencia de efectos de impacto
│   │   ├── ⌨ infoPanels.js           # Paneles informativos por isla
│   │   ├── ⌨ profile.js              # Roles y perfil compartidos
│   │   ├── ⌨ skillCubes.js           # Cubos de habilidades: puntos, tiempos y físicas
│   │   ├── ⌨ volcano.js              # Isla volcánica central
│   │   ├── ⌨ keyboardMap.js          # Controles de teclado
│   │   ├── ⌨ lighthouse.js           # Ajustes del faro
│   │   ├── ⌨ minimap.js              # Configuración del minimapa
│   │   ├── ⌨ ship.js                 # Físicas y movimiento del barco
│   │   ├── ⌨ splashes.js             # Parámetros de la salpicadura
│   │   ├── ⌨ vortex.js               # Configuración del vórtice
│   │   ├── ⌨ weather.js              # Tormentas, lluvia, viento y rayos
│   │   ├── ⌨ wake.js                 # Configuración de la estela del barco
│   │   ├── ⌨ waves.js                # Parámetros del oleaje y del vaivén
│   │   ├── ⌨ world.js                # Límites del mundo
│   │   └── ⌨ worldMap.js             # Destinos, acertijos y escala del mapa del mundo
│   ├── 📁 data/                      # Datos y contenido
│   │   └── ⌨ portfolio.js            # Perfil, prácticas, enlaces y créditos
│   ├── 📁 hooks/                     # Hooks personalizados
│   │   └── ⟲ useModeKeys.js          # Acciones de teclado y cambios de modo
│   ├── 📁 store/                     # Estado global (Zustand)
│   │   ├── ⊞ useBulletStore.js       # Balas, impactos, mira y salvas pendientes
│   │   ├── ⊞ useEnemyStore.js        # Estado del barco enemigo
│   │   ├── ⊞ useGameStore.js         # Estado de navegación e interfaz
│   │   ├── ⊞ useShipDamageStore.js   # Estado de daño del barco del jugador
│   │   └── ⊞ useWorldStore.js        # Preferencias del ciclo, del clima y de las islas visitadas
│   ├── 📁 shaders/                   # Shaders GLSL personalizados
│   │   ├── ⌨ vortexShaders.js        # Shaders del vórtice
│   │   └── ⌨ worldBarrierShaders.js  # Shaders de la barrera perimetral
│   ├── 📁 utils/                     # Funciones de utilidad
│   │   ├── ⌨ audio.js                # Gestión de audio ambiental y efectos
│   │   ├── ⌨ cannons.js              # Posiciones y direcciones de las bocas
│   │   ├── ⌨ ballistics.js           # Cálculo de trayectorias balísticas
│   │   ├── ⌨ boxUv.js                # UV de caja para el RoundedBox de los cubos
│   │   ├── ⌨ contact.js              # Contacto (correo y enlaces)
│   │   ├── ⌨ foamTexture.js          # Textura de espuma
│   │   ├── ⌨ houseSync.js            # Sincronía de los cubos con la casa móvil
│   │   ├── ⌨ logDepth.js             # Profundidad logarítmica para los shaders
│   │   ├── ⌨ smokeTexture.js         # Textura de humo
│   │   ├── ⌨ dayCycle.js             # Interpolación de la iluminación por hora
│   │   ├── ⌨ enemyRoute.js           # Ruta y navegación del barco enemigo
│   │   ├── ⌨ fogOfWar.js             # Revelación progresiva del minimapa
│   │   ├── ⌨ islandModel.js          # Preparación y calibración de modelos de isla
│   │   ├── ⌨ islandProximity.js      # Proximidad y frenado en islas
│   │   ├── ⌨ minimapIcons.js         # Íconos vectoriales del minimapa
│   │   ├── ⌨ oceanGeometry.js        # Malla circular del océano
│   │   ├── ⌨ signActions.js          # Acción de cada cartel (panel o enlace)
│   │   ├── ⌨ storm.js                # Zonas de tormenta e intensidad por punto
│   │   ├── ⌨ waves.js                # Funciones de ola en JavaScript
│   │   ├── ⌨ vortexMotion.js         # Movimiento y teletransporte del vórtice
│   │   ├── ⌨ wakeRibbon.js           # Geometría de la estela del barco
│   │   ├── ⌨ wakeState.js            # Estado de la estela del barco
│   │   ├── ⌨ webgl.js                # Comprobación de soporte de WebGL 2
│   │   └── ⌨ worldState.js           # Estado compartido del mundo 3D
│   ├── ▤ App.css                     # Estilos globales de la App
│   ├── ◈ App.jsx                     # Composición de la app y escena
│   ├── ▤ index.css                   # Estilos base
│   └── ◈ main.jsx                    # Punto de entrada de React
├── ⚙ .gitignore                      # Archivos ignorados por Git
├── ⚙ .oxlintrc.json                  # Configuración del linter
├── 🌐 index.html                     # Documento HTML principal
├── ⚙ jsconfig.json                   # Configuración de JavaScript
├── 🔒 package-lock.json              # Bloqueo de dependencias
├── 📦 package.json                   # Manifiesto del proyecto
├── 📄 README.md                      # Documentación principal
└── ⚡ vite.config.js                 # Configuración de Vite
```

</details>

## 🚧 Estado del Proyecto

Este proyecto se encuentra en desarrollo activo.

| Sprint | Entregable                                                                | Estado |
| :----: | ------------------------------------------------------------------------- | :----: |
|   1    | Escena 3D y navegación básica                                             |   ✅   |
|   1    | Panel de proyectos interactivo                                            |   ✅   |
|   1    | Pantalla de carga con progreso                                            |   ✅   |
|   1    | Despliegue en producción (Vercel)                                         |   ✅   |
|   2    | Modelos optimizados para web (HT05)                                       |   ✅   |
|   2    | Panel de configuración con audio e instrucciones (HU02)                   |   ✅   |
|   2    | Vaivén del barco con el oleaje (HU08)                                     |   ✅   |
|   2    | Colisiones con islas y límites del mundo (HU09)                           |   ✅   |
|   2    | Cursor de estrella náutica (HU04)                                         |   ✅   |
|   2    | Isla de redes y hoja de vida (HU28)                                       |   ✅   |
|   3    | Ciclo de día y noche y clima dinámico (HU20)                              |   ✅   |
|   3    | Guías de luces solo en depuración (HT07)                                  |   ✅   |
|   3    | Motor físico de balas y colisiones (HT06)                                 |   ✅   |
|   3    | Modo de combate naval, salvas y retícula táctica (HU13)                   |   ✅   |
|   3    | Optimización y validación de rendimiento (HU30)                           |   ✅   |
|   3    | Zonas de clima amplias y visualizador de depuración (HT10)                |   ✅   |
|   3    | Mensaje claro si el navegador no soporta 3D (HU31)                        |   ✅   |
|   3    | Créditos de modelos y texturas de terceros (HU32)                         |   ✅   |
|   3    | Islas protegidas con efectos visuales de impacto (HU15)                   |   ✅   |
|   3    | Minimapa heading-up, indicador de Norte, niebla e íconos temáticos (HU11) |   ✅   |
|   3    | Estela del barco, ola de proa y espuma de popa (HU10)                     |   ✅   |
|   4    | Música ambiental y efectos con interruptor de audio (HU03)                |   ✅   |
|   4    | Vórtice oceánico con portal de salida (HU50)                              |   ✅   |
|   4    | Nubes volumétricas y barrera perimetral (HU51)                            |   ✅   |
|   4    | Barco enemigo con ruta, combate, hundimiento y restos (HU49)              |   ✅   |
|   4    | Explosión, fuego y humo al destruir un objeto (HU16)                      |   ✅   |
|   4    | Documentación del proyecto (HU33)                                         |   ✅   |
|   4    | Mapa del mundo en pergamino con viaje rápido (HU12)                       |   ✅   |
|   4    | Registro de islas visitadas con aviso y progreso (HU37)                   |   ✅   |
|   4    | Modo catalejo con zoom y máscara circular (HU17)                          |   ✅   |
|   4    | Neblina fija en zonas del mundo (HU22)                                    |   ✅   |
|   4    | Isla volcánica central con colisión sólida y sin interacción (HU21)       |   ✅   |
|   4    | Reorganización del contenido de la isla de proyectos (HU53)               |   ✅   |
|   4    | Reorganización del contenido de la isla de redes y hoja de vida (HU54)    |   ✅   |
|   4    | Isla de sobre mí con presentación personal e intereses (HU52)             |   ✅   |
|   4    | Islas de habilidades y experiencia, con cubos animados y paneles (HU48)   |   ✅   |
|   4    | Preparación de modelos de islas nuevas: UV, topología y baking (HT11)     |   🔄   |

> ✅ Completado · 🔄 En progreso · ⏳ Pendiente

## 📜 Créditos y Licencias

Los modelos 3D, tipografías e imágenes utilizadas tienen sus respectivas atribuciones, que también puedes ver dentro del portafolio con el botón "Créditos". Consulta el archivo [CREDITOS.md](docs/CREDITOS.md) para más detalles.

El código fuente de este proyecto se distribuye bajo licencia MIT con atribución, mientras que los datos personales e identidad del autor tienen todos los derechos reservados. Consulta el archivo [LICENSE](LICENSE) para más información.

`isla-redes.glb` usa CC BY-NC-SA 4.0 (atribución, uso no comercial y compartir adaptaciones bajo la misma licencia); no está cubierto por la MIT del código.

## 👤 Autor

Desarrollado por **Andrés** · [GitHub](https://github.com/AndresMZMZ)
