# Vaciamiento · frontend

Esta carpeta es la app completa del juego (React + Vite + Canvas 2D). La
documentación del proyecto, controles, arquitectura, pipeline de arte y
verificación está en el [`README.md`](../README.md) de la raíz.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # producción en dist/
npm run preview  # http://localhost:4173
npm run lint
```

No hay backend ni tests dentro de esta carpeta: la regresión de navegador vive
en `/tmp/opencode/cdp-*.mjs` y requiere `npm run preview` en `4173`.
