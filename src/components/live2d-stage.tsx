"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Application } from "pixi.js";
import type { CubismInternalModel, Live2DModel } from "untitled-pixi-live2d-engine/cubism";
import type { Avatar, MouthRig } from "@/lib/avatars";
import { CLOSED_MOUTH, type Mouth, type Vowel } from "@/lib/lip-sync";
import { loadLive2D } from "@/lib/live2d";

type Status = "loading" | "ready" | "failed";

/** Draws the character, centered and standing on the bottom edge of its box. */
export function Live2DStage({
  avatar,
  readMouth,
}: {
  avatar: Avatar;
  /** Set to a reader while the character speaks, and null while silent. */
  readMouth: RefObject<(() => Mouth) | null>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const box = container.current;
    if (!box) return;

    let cancelled = false;
    let cleanUp = () => {};

    async function show(box: HTMLDivElement) {
      const [{ Application, Live2DModel }, settings] = await Promise.all([
        loadLive2D(),
        loadSettings(avatar),
      ]);
      if (cancelled) return;

      const app: Application = new Application();
      await app.init({
        width: box.clientWidth,
        height: box.clientHeight,
        preference: "webgl",
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio,
      });
      if (cancelled) return app.destroy({ removeView: true });

      const model = await Live2DModel.from(settings, {
        ticker: app.ticker,
        autoHitTest: false,
        autoFocus: false,
      }).catch((error) => {
        app.destroy({ removeView: true });
        throw error;
      });
      // The model unhooks itself from the app's ticker, so it has to go first.
      // Its textures stay in PixiJS's cache, ready for the next session.
      const destroy = () => {
        model.destroy();
        app.destroy({ removeView: true });
      };
      if (cancelled) return destroy();
      cleanUp = destroy;

      const internal = model.internalModel as CubismInternalModel;
      supplyRenderOrders(internal);
      const moveMouth = connectMouth(internal, avatar.mouth);
      internal.on("beforeModelUpdate", () =>
        moveMouth(readMouth.current?.() ?? CLOSED_MOUTH),
      );

      const { top, bottom, width } = avatar.frame;
      const layOut = () => {
        app.renderer.resize(box.clientWidth, box.clientHeight);
        const canvasHeight = internal.originalHeight;
        const scale = Math.min(
          box.clientHeight / ((bottom - top) * canvasHeight),
          box.clientWidth / (width * canvasHeight),
        );
        model.scale.set(scale);
        model.position.set(
          (box.clientWidth - internal.originalWidth * scale) / 2,
          box.clientHeight - bottom * canvasHeight * scale,
        );
      };
      layOut();
      const resizeObserver = new ResizeObserver(layOut);
      resizeObserver.observe(box);
      cleanUp = () => {
        resizeObserver.disconnect();
        destroy();
      };

      await settleIntoIdle(model);
      if (cancelled) return;

      app.stage.addChild(model);
      app.canvas.setAttribute("aria-hidden", "true");
      box.append(app.canvas);
      setStatus("ready");
    }

    show(box).catch((error) => {
      console.error(error);
      if (!cancelled) setStatus("failed");
    });

    return () => {
      cancelled = true;
      cleanUp();
    };
  }, [avatar, readMouth]);

  return (
    <div className="relative size-full">
      <div ref={container} className="absolute inset-0 overflow-hidden" />
      <p
        role="status"
        className="absolute inset-0 flex items-center justify-center px-6 text-center font-bold"
      >
        {status === "loading" && `Loading ${avatar.name}…`}
        {status === "failed" &&
          `${avatar.name} couldn’t be loaded. Check that the Live2D files are in public/live2d, then reload the page.`}
      </p>
    </div>
  );
}

/**
 * Gets the model into its idle pose before anyone sees it. Haru has two sets of
 * arms, and would otherwise start with the wrong ones and fade between them.
 */
async function settleIntoIdle(model: Live2DModel) {
  const { internalModel } = model;
  // Does nothing for a model without an idle animation.
  await internalModel.motionManager.startRandomMotion("Idle", 1);
  if (model.destroyed) return;
  // The first update picks the arms, and the next one finishes the fade.
  internalModel.update(1, 0);
  model.update(1000);
}

/** The model's settings file, with the idle animation filled in if it has none. */
async function loadSettings(avatar: Avatar) {
  if (!("idle" in avatar)) return avatar.model;

  const response = await fetch(avatar.model);
  if (!response.ok) throw new Error(`Could not load ${avatar.model}`);
  const settings = await response.json();
  settings.url = avatar.model;
  settings.FileReferences.Motions.Idle = [{ File: avatar.idle }];
  return settings;
}

/**
 * Cubism Core 6 (SDK 5-r.5) moved the draw order from the drawables to the
 * model, but untitled-pixi-live2d-engine 1.5.3 still reads the old place.
 * Remove this once the library supports Core 6.
 */
function supplyRenderOrders({ coreModel }: CubismInternalModel) {
  const model = coreModel.getModel() as unknown as {
    drawables: { renderOrders?: Int32Array };
    getRenderOrders?: () => Int32Array;
  };
  if (!model.drawables.renderOrders && model.getRenderOrders) {
    model.drawables.renderOrders = model.getRenderOrders();
  }
}

/** Finds the model's mouth parameters and returns a function that poses them. */
function connectMouth({ coreModel }: CubismInternalModel, rig: MouthRig) {
  const { ids, maximumValues } = coreModel.getModel().parameters;
  const connect = (id: string) => {
    const index = ids.indexOf(id);
    if (index < 0) throw new Error(`This model has no ${id} parameter`);
    return (amount: number) =>
      coreModel.setParameterValueByIndex(index, amount * maximumValues[index]);
  };

  const setOpen = rig.open && connect(rig.open);
  const setVowels = Object.entries(rig.vowels ?? {}).map(
    ([vowel, id]) => [vowel as Vowel, connect(id)] as const,
  );
  return (mouth: Mouth) => {
    if (setOpen) setOpen(mouth.open);
    for (const [vowel, setVowel] of setVowels) setVowel(mouth.vowels[vowel]);
  };
}
