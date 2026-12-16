# Diseño de la aplicación

La interfaz se plantea en español y prioriza localizar un himno por número o texto y leer su contenido con comodidad. Deben conservarse los números originales, las variantes A/B, la separación entre estrofas y coros, y la estructura de líneas del catálogo.

Las rutas implementadas son Inicio (`/`), catálogo (`/himnos`), lectura (`/himno/:id`), Favoritos (`/favoritos`) y Ajustes (`/ajustes`). La portada presenta la marca IEUCB Mackenna, el título “Himnario” y dos tarjetas: “Todos los himnos” y “Favoritos”. La lupa central de la navegación inferior abre el catálogo y enfoca la búsqueda; el acceso “Todos los himnos” abre el catálogo sin abrir el teclado. El botón de búsqueda es circular y más grande; una capa translúcida con degradado inferior acompaña la navegación sin cubrir el ancho con una barra sólida. Catálogo y Favoritos usan títulos directos; se omiten lemas y rótulos redundantes. Desde el catálogo se busca por número o texto; la lectura ofrece navegación entre himnos y control de favoritos. La navegación y los estados comunican resultados vacíos y rutas de lectura inválidas.

El tema visual usa tonos vino, crema y papel, con una opción oscura; la pantalla de ajustes permite elegir tema, tamaño de letra y estilo tipográfico de lectura. Las dos familias tipográficas (“Sistema”, sin remates, y “Clásica”, con remates) usan fuentes disponibles en cada dispositivo y se guardan en preferencias locales; no se descargan fuentes. La cabecera de marca con el acceso a Ajustes aparece solo en Inicio; en catálogo, favoritos y ajustes ofrece un enlace visible de regreso a Inicio. En lectura, una barra compacta y fija al desplazarse contiene volver, tamaño de letra y favorito; ambas barras respetan las áreas seguras. La navegación inferior contiene un único botón central de búsqueda. Las rutas usan Angular View Transitions con entradas y salidas breves; el movimiento respeta `prefers-reduced-motion`. El diseño de movimiento se inspira en márgenes, adornos y separadores de un libro. Los detalles y las pruebas están en [Movimiento y revisión local](animaciones.md). La revisión visual en navegador cubrió tres pantallas en viewport móvil de 360 px; se comprobó la lupa y la navegación en un Android físico.

Los controles deben tener nombres accesibles, foco visible y áreas táctiles amplias. Mantener contraste suficiente y permitir lectura con texto grande. Evitar añadir autores, categorías o metadatos que no estén respaldados por la fuente.

En Android, Atrás desde cualquier himno vuelve al catálogo, incluso después de recorrer otros himnos. Atrás desde el catálogo vuelve a Inicio; los himnos anteriores no reaparecen en ese recorrido. La lupa y la flecha del lector también vuelven al catálogo. En Inicio, dos pulsaciones dentro de 2 segundos cierran la aplicación y la primera muestra un aviso. El teclado recibe Atrás antes que la navegación.

## Pantallas de referencia

La revisión en navegador cubrió búsqueda por consulta completa y número, variantes A/B, estado vacío, lectura con navegación anterior/siguiente, favoritos y persistencia de ajustes al recargar. Consulta la [muestra visual de pantallas](../public/pantallas.html) y la captura de referencia:

![Captura de pantallas de referencia del Himnario Mackenna](screens/pantallas.png)
