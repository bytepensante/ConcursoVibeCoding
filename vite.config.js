import { defineConfig } from 'vite';

export default defineConfig({
  // Prepara Leaflet al arrancar y evita una recarga al abrir el mapa por primera vez.
  optimizeDeps: { include: ['leaflet'] },
});
