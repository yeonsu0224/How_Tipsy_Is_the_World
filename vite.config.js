import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/How_Tipsy_Is_the_World/" : "/",
  plugins: [react()],
});
