import { defineConfig } from "vite";
export default defineConfig({ base: process.env.MAFIA_BASE || "./", build: { chunkSizeWarningLimit: 2000 } });
