# Estado de Cancionero

Última actualización 2026-12-06 · Codex

## Objetivo

Consultar el repertorio y las lecturas de la misa desde la PWA, con una biblioteca compartida de canciones.

## Stack

JavaScript, Vite, IndexedDB, Supabase y GitHub Pages.

## Hecho

- El lector de misa ofrece «Corona adviento» para las celebraciones del 13 y el 20 de diciembre de 2026.
- El panel usa la letra de la biblioteca y los controles de tamaño y cierre de las lecturas.
- Las 31 pruebas automatizadas y la compilación de producción pasaron.
- Se verificaron en Chromium móvil el panel, la letra de la biblioteca y el vencimiento con misas de prueba.
- GitHub Pages sirve la versión 2.7.39, con los archivos de la nueva publicación verificados.

## En progreso

- Sin cambios en curso.

## Siguiente paso

- Comprobar el acceso directo desde el lector durante la primera misa programada.

## Pendientes

- Los repertorios del 13 y 20 de diciembre todavía no estaban publicados al verificar la aplicación.

## Decisiones tomadas

- El acceso vence al comenzar el 21 de diciembre de 2026 en Puerto Rico.

## Problemas conocidos

- El panel depende de que el dispositivo tenga sincronizada la canción de la biblioteca.

## Cómo probar

- Ejecutar `npm ci`, `npm test` y `npm run build`.
- Antes del vencimiento, abrir el lector de una misa del 13 o 20 de diciembre de 2026 y pulsar «Corona adviento».
