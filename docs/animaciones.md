# Movimiento y revisión local con Harness²

## Propuesta visual

El movimiento acompaña el aspecto de himnario impreso: entrada desde el margen en los encabezados, cambio lateral breve al avanzar o retroceder entre himnos, apertura del adorno central y un separador al guardar un favorito. Angular View Transitions enlaza las rutas con una salida breve y una entrada lateral; la marca y Ajustes aparecen solo en Inicio, mientras la lectura mantiene arriba su barra compacta de controles. La navegación inferior subraya la sección activa. No hay rebotes, giros de página en 3D, animación de estrofas al desplazarse ni entradas escalonadas para los 385 resultados.

| Interacción | Comportamiento |
| --- | --- |
| Encabezado de contenido | 6 px desde el margen, 200 ms. |
| Cambio de ruta | View Transition: salida de 120 ms y entrada lateral de 220 ms. |
| Abrir o avanzar un himno | 8 px desde la derecha, 220 ms. |
| Retroceder un himno | 8 px desde la izquierda, 220 ms; también al usar el historial. |
| Adorno de lectura | Dos líneas se abren desde el centro, 240 ms. |
| Favorito | Separador y desplazamiento del corazón de 2 px, 180 ms. |
| Navegación inferior | Subrayado de la sección activa, 180 ms. |

Las entradas animan transformaciones y opacidad, sin cambiar el tamaño de los elementos. La pulsación no encoge el área de un control. No hay esperas ni bloqueos durante las transiciones. El foco llega al título incluso cuando Angular reutiliza la pantalla para otro número. La preferencia del sistema `prefers-reduced-motion` reduce a 1 ms las View Transitions y detiene las animaciones CSS, incluso si cambia con la aplicación abierta. El indicador de carga es la única animación continua mientras se prepara el catálogo y también se detiene con movimiento reducido.

Para probar la aplicación, ejecuta `npm start` y abre `http://127.0.0.1:4200`. La [comparación de movimiento](../public/animaciones.html), disponible en `/animaciones.html`, permite comparar la propuesta con una reconstrucción del movimiento anterior sobre las mismas pantallas actuales. Es una herramienta de revisión fuera de la navegación del himnario.

## Qué aporta Harness²

[Harness² de Google Research](https://github.com/google-research/harness2) optimiza el sistema alrededor de un agente. No genera animaciones ni trae una evaluación estética de interfaces. Su instalación principal está orientada a Linux; su paquete requiere Python 3.12 o 3.13. Aquí se ha probado en macOS únicamente la demo local y nuestro adaptador determinista. No se han instalado los benchmarks profesionales ni los ejecutores de modelos.

La integración fija la revisión upstream `1cfe254e8d25b15f37048c3730134686abe60335`, conserva su licencia Apache 2.0 en el checkout y crea un entorno Python 3.12 con `uv`. No añade Harness² al paquete móvil. El directorio `.harness2/` queda fuera de Git.

El adaptador usa el ciclo real Propose–Probe–Compose de Harness² con un presupuesto `k=1` y modo secuencial. Parte de una revisión básica de navegación; una propuesta predefinida añade comprobaciones de movimiento y otra añade regresiones funcionales. La composición reúne ambas. Cada ejecución abre navegadores reales y conserva resultados, capturas y videos. Los navegadores se ejecutan de forma serial para evitar colisiones con el servidor local.

Las propuestas son código local determinista, siguiendo el mecanismo de la demo upstream. **No hay llamadas a modelos, subagentes, credenciales ni costos de API. No se usa codex-orchestrator.** La integración demuestra el flujo de refinamiento del plan de revisión; no afirma que un agente haya aprendido a diseñar ni que las pruebas puedan medir originalidad. La valoración estética sigue siendo humana.

## Preparar y ejecutar

Con Node 24.14.0, npm, Git y [uv](https://docs.astral.sh/uv/getting-started/installation/) disponibles:

```sh
npm ci
npm run motion:setup
npm run harness:setup
npm run harness:demo
npm run harness:review
npm run harness:report
```

La preparación descarga los navegadores Chromium/WebKit y el checkout fijado de Harness². Después, las revisiones no necesitan modelos ni conexión con servicios externos. Playwright inicia la aplicación local si no está abierta; también puede reutilizar `npm start`. Las pruebas usan contextos de navegador aislados y no modifican las preferencias del navegador habitual.

Para ejecutar directamente la revisión de la app y abrir su informe:

```sh
npm run motion:test
npm run motion:report
```

El informe queda en `artifacts/motion/report/index.html` y se sirve en `http://127.0.0.1:9323`. Incluye capturas y videos por escenario; los fallos también conservan una traza. Las capturas de entrada se detienen a 80 ms para inspeccionar el movimiento; los videos de esas pruebas incluyen esa pausa deliberada y no sirven para estimar la fluidez. Las duraciones se comprueban sobre las animaciones observadas en el navegador.

Cada `harness:review` crea una carpeta nueva bajo `.harness2/runs/motion/`, evitando reutilizar evidencia de código anterior. Allí quedan planes base/propuestos/compuestos, resultados de cada ejecución, adopción y `review.json`. `.harness2/latest-review.json` apunta al último informe completo aprobado; `npm run harness:report` lo abre en el puerto 9323. Un fallo, ausencia de resultados, prueba omitida o inestable impide considerar válida una ejecución. El comando termina con error si no logra una composición completa válida.

## Cobertura y límites

La revisión ejecuta siete escenarios en Chromium a 360 px y WebKit a 390 px: navegación y foco; dirección del cambio de himno e historial; favoritos persistentes; movimiento reducido inicial y en vivo; búsquedas sin tildes, variantes A/B y vacío; rutas inválidas y extremos del catálogo; tema oscuro, tipografía clásica y letra de 34 px. Conserva los números y contenido del catálogo.

Esta evidencia corresponde a navegadores con configuración móvil. No demuestra rendimiento en equipos de gama baja, fluidez sostenida a 60 fps, funcionamiento del almacenamiento nativo ni instalación de Android/iOS. Quedan pendientes las pruebas físicas con WebView de Android y WKWebView de iOS.
