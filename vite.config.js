import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Puerto fijo: el Redirect URI registrado en Entra ID debe coincidir exactamente (http://localhost:3000).
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
});
