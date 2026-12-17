const CORE_URL = "/live2d/live2dcubismcore.min.js";

let runtime: ReturnType<typeof load> | undefined;

/** Loads Cubism Core, PixiJS and the Live2D renderer once, in the browser only. */
export function loadLive2D() {
  runtime ??= load().catch((error) => {
    // Allow another attempt after a failure.
    runtime = undefined;
    throw error;
  });
  return runtime;
}

async function load() {
  // The renderer refuses to load unless Cubism Core is already on the page.
  await loadCore();
  const [pixi, live2d] = await Promise.all([
    import("pixi.js"),
    import("untitled-pixi-live2d-engine/cubism"),
  ]);
  pixi.extensions.add(live2d.Live2DPlugin);
  return { Application: pixi.Application, Live2DModel: live2d.Live2DModel };
}

function loadCore() {
  return new Promise<void>((resolve, reject) => {
    if ("Live2DCubismCore" in window) return resolve();
    const script = document.createElement("script");
    script.src = CORE_URL;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Could not load ${CORE_URL}`));
    };
    document.head.append(script);
  });
}
