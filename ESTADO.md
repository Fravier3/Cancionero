# Estado de Cancionero

Última actualización 2026-12-13 · Codex

## Objetivo

Consultar el repertorio y las lecturas de la misa desde la PWA, con una biblioteca compartida de canciones.

## Stack

JavaScript, Vite, IndexedDB, Supabase y GitHub Pages.

## Hecho

- La versión 2.7.48 comprueba las publicaciones al volver al primer plano y aplica una sola recarga cuando está libre la pantalla. Recupera la sección y la fecha de misa y conserva la sesión de Editor.
- Se verificó en Chromium con tamaño de iPad que la recarga ocurre en la misma visita, que usa el HTML de la versión correcta aunque la red responda con una versión anterior, y que espera hasta cerrar el lector o salir de una edición. Pasaron las 31 pruebas y la compilación.

- Se habilitó Supabase Realtime para los cambios publicados en misa, canciones, categorías y respuesta del salmo. El lector actualiza contenido en pantalla sin confirmación, con consultas de respaldo y una comprobación al volver a primer plano.
- Supabase entregó avisos de prueba al canal público de Cancionero. La verificación utilizó una fecha de prueba sin modificar repertorios ni respuestas publicados.
- Pasaron las 31 pruebas y la compilación 2.7.47. Dos visores Chromium con datos de prueba recibieron un cambio en 0.8 segundos. También se verificaron la corrección de letra, el reemplazo automático de canción y la actualización del salmo en un diálogo abierto.

- GitHub Pages sirve la versión 2.7.40. Se verificaron el HTML, el CSS del visor y el service worker en producción.
- El visor añade 20 px entre el título y la letra de las canciones sin categoría. Las 31 pruebas, la compilación de la versión 2.7.40 y la comprobación de canciones con y sin categoría en Chromium con vista móvil pasaron.

- El reconocimiento por foto ya no tiene topes diarios ni acumulados. El cambio en Supabase está activo sin actualizar la PWA.
- La prueba de base aceptó una solicitud con 205 intentos de historial simulado, rechazó duplicados y comprobó permisos y el freno de seis intentos por minuto por sesión. Los datos de prueba se revirtieron; no se llamó a OpenAI.

- El lector de misa ofrece «Corona adviento» para las celebraciones del 13 y el 20 de diciembre de 2026.
- El panel usa la letra de la biblioteca y los controles de tamaño y cierre de las lecturas.
- Las 31 pruebas automatizadas y la compilación de producción pasaron.
- Se verificaron en Chromium móvil el panel, la letra de la biblioteca y el vencimiento con misas de prueba.
- GitHub Pages sirve la versión 2.7.39, con los archivos de la nueva publicación verificados.

## En progreso

- Sin cambios en curso.

## Siguiente paso

- Cargar por primera vez 2.7.48 en la PWA instalada y verificar una próxima actualización al volver a primer plano en un iPad físico.

- Confirmar en un iPhone con la PWA instalada la actualización al publicar desde otro dispositivo.

- Probar la próxima foto real desde el modo Editor, sin necesidad de reinstalar.

- Comprobar el acceso directo desde el lector durante la primera misa programada.

## Pendientes

- Los repertorios del 13 y 20 de diciembre todavía no estaban publicados al verificar la aplicación.

## Decisiones tomadas

- Se eliminaron los topes de 20 al día y 60 acumulados para permitir tandas grandes; se mantuvieron autenticación, deduplicación y freno por ráfagas. [SQL de referencia](docs/supabase-cancionero-photo-limits.sql).

- El acceso vence al comenzar el 21 de diciembre de 2026 en Puerto Rico.

## Problemas conocidos

- El panel depende de que el dispositivo tenga sincronizada la canción de la biblioteca.

## Cómo probar

- Ejecutar `npm ci`, `npm test` y `npm run build`.
- Antes del vencimiento, abrir el lector de una misa del 13 o 20 de diciembre de 2026 y pulsar «Corona adviento».
