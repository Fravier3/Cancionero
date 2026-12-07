# Estado de Cancionero

Última actualización 2026-12-07 · Codex

## Objetivo

Consultar el repertorio y las lecturas de la misa desde la PWA, con una biblioteca compartida de canciones.

## Stack

JavaScript, Vite, IndexedDB, Supabase y GitHub Pages.

## Hecho

- El visor añade 20 px entre el título y la letra de las canciones sin categoría. Las 31 pruebas, la compilación de la versión 2.7.40 y la comprobación de canciones con y sin categoría en Chromium con vista móvil pasaron.

- El reconocimiento por foto ya no tiene topes diarios ni acumulados. El cambio en Supabase está activo sin actualizar la PWA.
- La prueba de base aceptó una solicitud con 205 intentos de historial simulado, rechazó duplicados y comprobó permisos y el freno de seis intentos por minuto por sesión. Los datos de prueba se revirtieron; no se llamó a OpenAI.

- El lector de misa ofrece «Corona adviento» para las celebraciones del 13 y el 20 de diciembre de 2026.
- El panel usa la letra de la biblioteca y los controles de tamaño y cierre de las lecturas.
- Las 31 pruebas automatizadas y la compilación de producción pasaron.
- Se verificaron en Chromium móvil el panel, la letra de la biblioteca y el vencimiento con misas de prueba.
- GitHub Pages sirve la versión 2.7.39, con los archivos de la nueva publicación verificados.

## En progreso

- La versión 2.7.40 quedó en un commit local. La revisión automática requiere autorización explícita para subir a la rama principal y activar GitHub Pages.

## Siguiente paso

- Publicar la versión 2.7.40 cuando el usuario lo autorice y verificar la versión servida en GitHub Pages.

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
