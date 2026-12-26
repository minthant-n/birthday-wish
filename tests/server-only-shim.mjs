// Test-only preload: makes `import "server-only"` resolve to an empty module so
// store adapters (which Next blocks from client bundles at build time) can be
// unit-tested under plain Node + tsx. Loaded via `node --import`.
import { registerHooks } from "node:module";

const emptyModuleUrl = new URL("./server-only-empty.mjs", import.meta.url).href;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: emptyModuleUrl, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
