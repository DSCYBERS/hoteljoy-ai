import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";

export default defineConfig(({ command }) => ({
  // pdfkit (used by the PDF export route) still imports the pre-2.x
  // extensionless Noble Ciphers path. Neon/Better Auth requires the 2.x
  // package, so normalize that legacy browser import during Vite builds.
  resolve: {
    alias: [{ find: "@noble/ciphers/aes", replacement: "@noble/ciphers/aes.js" }],
  },
  server: {
    port: 3000,
  },
  plugins: [
    tsConfigPaths(),
    // src/server.ts (our SSR error wrapper) is picked up as the server entry.
    // *.functions.ts modules hold createServerFn handlers (stripped from the client
    // bundle) and statically import *.server.ts helpers, so they are exempt from
    // the client import-protection check; routes/components still are not.
    tanstackStart({
      srcDirectory: "src",
      importProtection: { ignoreImporters: ["**/*.functions.ts"] },
    }),
    viteReact(),
    tailwindcss(),
    // Build-only: emits Vercel Build Output API artifacts in .vercel/output.
    ...(command === "build" ? [nitro({ preset: "vercel" })] : []),
  ],
  test: {
    include: ["tests/**/*.test.ts"],
    exclude: ["e2e/**", "node_modules/**"],
    testTimeout: 30000,
  },
}));
