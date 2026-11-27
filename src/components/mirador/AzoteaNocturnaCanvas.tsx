import { useEffect, useRef } from "react";
import { Application, Assets, Container, Graphics, Sprite } from "pixi.js";
import { MiradorAvatarConfig, MiradorOccupant } from "../../types/mirador";
import {
  CharacterRig,
  CharacterViewDir,
  createCharacterRig,
} from "./AnimeCharacterRenderer";

export interface LocalMiradorState {
  x: number;
  y: number;
  isSitting: boolean;
  facing: 1 | -1;
}

interface AzoteaNocturnaCanvasProps {
  shootingStarSignal: number;
  sitToggleSignal: number;
  avatarConfig: MiradorAvatarConfig;
  remoteOccupants?: MiradorOccupant[];
  speakingIds?: string[];
  activeBubbles?: Record<string, string>;
  onSittingChange?: (isSitting: boolean) => void;
  onLocalStateChange?: (state: LocalMiradorState) => void;
}

interface Star {
  gfx: Graphics;
  baseAlpha: number;
  speed: number;
  phase: number;
}

interface Cloud {
  container: Container;
  speed: number;
  baseY: number;
}

interface ShootingStar {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface CityLight {
  gfx: Graphics;
  phase: number;
  speed: number;
  maxAlpha: number;
}

interface Firefly {
  gfx: Graphics;
  baseX: number;
  baseY: number;
  phase: number;
  speedX: number;
  speedY: number;
  radius: number;
}

// Walkable terrace bounds (normalized 0..1 of screen)
const FLOOR_MIN_X = 0.13;
const FLOOR_MAX_X = 0.87;
const FLOOR_MIN_Y = 0.76;
const FLOOR_MAX_Y = 0.94;
const RAILING_Y = 0.715;
const RAILING_SIT_XS = [0.22, 0.33, 0.44, 0.56, 0.67, 0.78];

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export function AzoteaNocturnaCanvas({
  shootingStarSignal,
  sitToggleSignal,
  avatarConfig,
  remoteOccupants = [],
  speakingIds = [],
  activeBubbles = {},
  onSittingChange,
  onLocalStateChange,
}: AzoteaNocturnaCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const spawnShootingStarRef = useRef<(() => void) | null>(null);
  const toggleSitRef = useRef<(() => void) | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const remoteOccupantsRef = useRef<MiradorOccupant[]>(remoteOccupants);
  remoteOccupantsRef.current = remoteOccupants;
  const speakingSetRef = useRef<Set<string>>(new Set(speakingIds));
  speakingSetRef.current = new Set(speakingIds);
  const activeBubblesRef = useRef<Record<string, string>>(activeBubbles);
  activeBubblesRef.current = activeBubbles;
  const onSittingChangeRef = useRef(onSittingChange);
  onSittingChangeRef.current = onSittingChange;
  const onLocalStateChangeRef = useRef(onLocalStateChange);
  onLocalStateChangeRef.current = onLocalStateChange;

  const lastStarSignalRef = useRef(shootingStarSignal);
  const lastSitSignalRef = useRef(sitToggleSignal);

  useEffect(() => {
    if (shootingStarSignal !== lastStarSignalRef.current) {
      lastStarSignalRef.current = shootingStarSignal;
      spawnShootingStarRef.current?.();
    }
  }, [shootingStarSignal]);

  useEffect(() => {
    if (sitToggleSignal !== lastSitSignalRef.current) {
      lastSitSignalRef.current = sitToggleSignal;
      toggleSitRef.current?.();
    }
  }, [sitToggleSignal]);

  useEffect(() => {
    rigRef.current?.updateConfig(avatarConfig);
  }, [avatarConfig]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let app: Application | null = null;

    const setup = async () => {
      const pixiApp = new Application();
      await pixiApp.init({
        resizeTo: host,
        backgroundColor: 0x07081a,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      });

      if (cancelled) {
        pixiApp.destroy(true, { children: true });
        return;
      }

      app = pixiApp;
      host.innerHTML = "";
      host.appendChild(pixiApp.canvas);
      pixiApp.canvas.style.display = "block";
      pixiApp.canvas.style.width = "100%";
      pixiApp.canvas.style.height = "100%";

      const sceneTexture = await Assets.load("/scenes/azotea-nocturna.jpg");
      if (cancelled) return;

      const world = new Container();
      pixiApp.stage.addChild(world);

      const bgSprite = new Sprite(sceneTexture);
      bgSprite.anchor.set(0.5, 0.5);
      world.addChild(bgSprite);

      // Layers over the base illustration
      const skyLayer = new Container();
      const cloudLayer = new Container();
      const cityLayer = new Container();
      const sitSpotsLayer = new Container();
      const rippleLayer = new Container();
      const characterLayer = new Container();
      const atmosphereLayer = new Container();

      world.addChild(
        skyLayer,
        cloudLayer,
        cityLayer,
        sitSpotsLayer,
        rippleLayer,
        characterLayer,
        atmosphereLayer
      );

      // Crescent moon & soft halo
      const moonGroup = new Container();
      const moonHalo = new Graphics()
        .circle(0, 0, 54)
        .fill({ color: 0xc4b5fd, alpha: 0.08 })
        .circle(0, 0, 32)
        .fill({ color: 0xfef08a, alpha: 0.14 });
      const moonBody = new Graphics()
        .circle(0, 0, 14)
        .fill({ color: 0xfef9c3, alpha: 0.92 })
        .circle(5, -3, 12)
        .fill({ color: 0x0b102e, alpha: 0.96 });
      moonGroup.addChild(moonHalo, moonBody);
      skyLayer.addChild(moonGroup);

      // Twinkling stars
      const stars: Star[] = [];
      const starColors = [0xffffff, 0xe0f2fe, 0xfef3c7, 0xf5d0fe];
      for (let i = 0; i < 110; i++) {
        const gfx = new Graphics();
        const r = Math.random() < 0.18 ? 1.8 : Math.random() * 1.1 + 0.5;
        const color = starColors[i % starColors.length];
        gfx.circle(0, 0, r).fill({ color, alpha: 1 });
        skyLayer.addChild(gfx);
        stars.push({
          gfx,
          baseAlpha: 0.25 + Math.random() * 0.65,
          speed: 0.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Drifting translucent anime clouds
      const clouds: Cloud[] = [];
      for (let i = 0; i < 6; i++) {
        const c = new Container();
        const puffs = 3 + (i % 3);
        for (let p = 0; p < puffs; p++) {
          const g = new Graphics();
          const rx = 55 + Math.random() * 65;
          const ry = 14 + Math.random() * 12;
          g.ellipse(p * 42 - 40, (p % 2) * 6, rx, ry).fill({
            color: i % 2 === 0 ? 0x312e81 : 0x581c87,
            alpha: 0.16,
          });
          c.addChild(g);
        }
        cloudLayer.addChild(c);
        clouds.push({
          container: c,
          speed: 4 + Math.random() * 6,
          baseY: 0.1 + Math.random() * 0.24,
        });
      }

      // Distant city window twinkles
      const cityLights: CityLight[] = [];
      const windowColors = [0xfde68a, 0x67e8f9, 0xf9a8d4, 0xffffff];
      for (let i = 0; i < 75; i++) {
        const g = new Graphics();
        const w = 2 + Math.random() * 3;
        const h = 2 + Math.random() * 2;
        const color = windowColors[i % windowColors.length];
        g.rect(0, 0, w, h).fill({ color, alpha: 1 });
        cityLayer.addChild(g);
        cityLights.push({
          gfx: g,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 1.4,
          maxAlpha: 0.35 + Math.random() * 0.55,
        });
      }

      // Distant airplane beacon
      const planeBeacon = new Graphics()
        .circle(0, 0, 2)
        .fill({ color: 0xfb7185, alpha: 0.9 });
      skyLayer.addChild(planeBeacon);
      let planeX = -40;

      // Railing sit spot indicators
      const sitSpotGraphics: Graphics[] = RAILING_SIT_XS.map(() => {
        const g = new Graphics();
        g.ellipse(0, 0, 12, 4.5)
          .fill({ color: 0x818cf8, alpha: 0.2 })
          .stroke({ width: 1.2, color: 0xc7d2fe, alpha: 0.55 });
        sitSpotsLayer.addChild(g);
        return g;
      });

      // Floating warm bokeh / fireflies over the terrace
      const fireflies: Firefly[] = [];
      for (let i = 0; i < 20; i++) {
        const g = new Graphics();
        const isWarm = i % 3 !== 0;
        const color = isWarm ? 0xfde68a : 0x67e8f9;
        g.circle(0, 0, 5)
          .fill({ color, alpha: 0.14 })
          .circle(0, 0, 1.8)
          .fill({ color, alpha: 0.85 });
        atmosphereLayer.addChild(g);
        fireflies.push({
          gfx: g,
          baseX: Math.random(),
          baseY: 0.62 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          speedX: 0.4 + Math.random() * 0.6,
          speedY: 0.5 + Math.random() * 0.8,
          radius: 12 + Math.random() * 22,
        });
      }

      // Drifting low city mist bands
      const mistBands: { gfx: Graphics; speed: number; baseY: number }[] = [];
      for (let i = 0; i < 4; i++) {
        const g = new Graphics();
        g.ellipse(0, 0, 150 + i * 35, 16 + (i % 2) * 8).fill({
          color: i % 2 === 0 ? 0x6366f1 : 0xa855f7,
          alpha: 0.08,
        });
        cityLayer.addChild(g);
        mistBands.push({
          gfx: g,
          speed: 7 + i * 2.5,
          baseY: 0.52 + i * 0.035,
        });
      }

      // Wind-blown leaves / glowing petals across the terrace
      const leaves: {
        gfx: Graphics;
        x: number;
        y: number;
        vx: number;
        vy: number;
        rotSpeed: number;
        phase: number;
      }[] = [];
      for (let i = 0; i < 7; i++) {
        const g = new Graphics();
        g.ellipse(0, 0, 3.6, 1.8).fill({
          color: i % 2 === 0 ? 0xf9a8d4 : 0x86efac,
          alpha: 0.55,
        });
        atmosphereLayer.addChild(g);
        leaves.push({
          gfx: g,
          x: Math.random(),
          y: 0.68 + Math.random() * 0.25,
          vx: 0.035 + Math.random() * 0.035,
          vy: 0.008 + Math.random() * 0.014,
          rotSpeed: 1.5 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Ambient rooftop cat strolling on the left railing
      const rooftopCat = new Graphics();
      rooftopCat
        .ellipse(0, -4, 6, 4.5)
        .fill({ color: 0x0f172a })
        .circle(5, -8, 4)
        .fill({ color: 0x0f172a })
        .poly([3, -11, 4, -15, 6, -11.5])
        .fill({ color: 0x0f172a })
        .poly([6, -11, 7.5, -15, 8.5, -11])
        .fill({ color: 0x0f172a })
        .moveTo(-5, -4)
        .quadraticCurveTo(-11, -11, -8, -15)
        .stroke({ width: 2, color: 0x0f172a, cap: "round" });
      sitSpotsLayer.addChild(rooftopCat);

      // Player character rig
      const rig = createCharacterRig(avatarConfig);
      rigRef.current = rig;
      characterLayer.addChild(rig.root);

      // Remote occupants rigs
      const remoteRigs = new Map<
        string,
        {
          rig: CharacterRig;
          currentX: number;
          currentY: number;
          targetX: number;
          targetY: number;
          isSitting: boolean;
          facing: 1 | -1;
          viewDir: CharacterViewDir;
          avatarJson: string;
        }
      >();

      // Character movement state (normalized coordinates)
      let charNx = 0.5;
      let charNy = 0.84;
      let targetNx = 0.5;
      let targetNy = 0.84;
      let pendingSit = false;
      let isSitting = false;
      let facing: 1 | -1 = 1;
      let viewDir: CharacterViewDir = "front";
      let lastKeySyncAt = 0;

      const emitLocalState = (sitState: boolean) => {
        onLocalStateChangeRef.current?.({
          x: targetNx,
          y: targetNy,
          isSitting: sitState,
          facing,
        });
      };

      const setSitting = (next: boolean) => {
        if (isSitting !== next) {
          isSitting = next;
          onSittingChangeRef.current?.(next);
        }
      };

      const findNearestSitX = (nx: number) => {
        let best = RAILING_SIT_XS[0];
        let bestDist = Infinity;
        for (const sx of RAILING_SIT_XS) {
          const d = Math.abs(nx - sx);
          if (d < bestDist) {
            bestDist = d;
            best = sx;
          }
        }
        return best;
      };

      toggleSitRef.current = () => {
        if (isSitting) {
          setSitting(false);
          pendingSit = false;
          viewDir = "front";
          targetNx = charNx;
          targetNy = FLOOR_MIN_Y + 0.06;
          emitLocalState(false);
        } else {
          pendingSit = true;
          targetNx = findNearestSitX(charNx);
          targetNy = RAILING_Y;
          facing = targetNx >= charNx ? 1 : -1;
          emitLocalState(true);
        }
      };

      // Shooting stars
      const shootingStars: ShootingStar[] = [];
      const spawnShootingStar = () => {
        const w = pixiApp.screen.width;
        const h = pixiApp.screen.height;
        const gfx = new Graphics();
        skyLayer.addChild(gfx);
        const startX = w * (0.2 + Math.random() * 0.65);
        const startY = h * (0.04 + Math.random() * 0.16);
        const speed = 9 + Math.random() * 5;
        const angle = Math.PI * (0.72 + Math.random() * 0.12);
        shootingStars.push({
          gfx,
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 45 + Math.random() * 25,
          length: 75 + Math.random() * 55,
        });
      };
      spawnShootingStarRef.current = spawnShootingStar;

      // Tap ripple preview on rooftop floor
      const ripples: {
        gfx: Graphics;
        life: number;
        maxLife: number;
        color: number;
      }[] = [];
      const spawnRipple = (x: number, y: number, color = 0xf472b6) => {
        const g = new Graphics();
        g.x = x;
        g.y = y;
        rippleLayer.addChild(g);
        ripples.push({ gfx: g, life: 0, maxLife: 34, color });
      };

      // Keyboard controls (WASD / Arrows)
      const pressedKeys = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => {
        if (
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(
            e.key
          )
        ) {
          pressedKeys.add(e.key.toLowerCase());
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        pressedKeys.delete(e.key.toLowerCase());
      };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      // Subtle parallax target
      let targetParallaxX = 0;
      let targetParallaxY = 0;
      let currentParallaxX = 0;
      let currentParallaxY = 0;

      const onPointerMove = (e: PointerEvent) => {
        const rect = pixiApp.canvas.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
        targetParallaxX = -nx * 10;
        targetParallaxY = -ny * 6;
      };

      const pickViewDir = (dx: number, dy: number): CharacterViewDir => {
        if (Math.abs(dy) >= 0.015 && Math.abs(dy) >= Math.abs(dx) * 0.28) {
          return dy > 0 ? "front" : "back";
        }
        return "side";
      };

      const onPointerDown = (e: PointerEvent) => {
        const rect = pixiApp.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const nx = x / Math.max(rect.width, 1);
        const ny = y / Math.max(rect.height, 1);

        // Railing zone -> walk to nearest sit spot and sit
        if (ny >= 0.63 && ny < FLOOR_MIN_Y) {
          const sitX = findNearestSitX(nx);
          setSitting(false);
          pendingSit = true;
          targetNx = sitX;
          targetNy = RAILING_Y;
          facing = targetNx >= charNx ? 1 : -1;
          viewDir = pickViewDir(targetNx - charNx, targetNy - charNy);
          spawnRipple(sitX * rect.width, RAILING_Y * rect.height, 0x818cf8);
          emitLocalState(true);
          return;
        }

        // Walkable terrace floor
        if (ny >= FLOOR_MIN_Y) {
          setSitting(false);
          pendingSit = false;
          targetNx = clamp(nx, FLOOR_MIN_X, FLOOR_MAX_X);
          targetNy = clamp(ny, FLOOR_MIN_Y, FLOOR_MAX_Y);
          facing = targetNx >= charNx ? 1 : -1;
          viewDir = pickViewDir(targetNx - charNx, targetNy - charNy);
          spawnRipple(
            targetNx * rect.width,
            targetNy * rect.height,
            0xf472b6
          );
          emitLocalState(false);
        }
      };

      pixiApp.canvas.addEventListener("pointermove", onPointerMove);
      pixiApp.canvas.addEventListener("pointerdown", onPointerDown);

      // Layout / resize helper
      const layout = () => {
        const w = pixiApp.screen.width;
        const h = pixiApp.screen.height;
        const texW = sceneTexture.width;
        const texH = sceneTexture.height;
        const scale = Math.max(w / texW, h / texH) * 1.03;

        bgSprite.scale.set(scale);
        bgSprite.x = w * 0.5;
        bgSprite.y = h * 0.5;

        moonGroup.x = w * 0.84;
        moonGroup.y = h * 0.14;

        stars.forEach((s, idx) => {
          const rx = ((idx * 97 + 13) % 100) / 100;
          const ry = ((idx * 53 + 7) % 100) / 100;
          s.gfx.x = rx * w;
          s.gfx.y = ry * h * 0.42;
        });

        clouds.forEach((c, idx) => {
          c.container.x = (idx / clouds.length) * (w + 240) - 120;
          c.container.y = c.baseY * h;
        });

        cityLights.forEach((cl, idx) => {
          const rx = ((idx * 71 + 29) % 100) / 100;
          const ry = ((idx * 43 + 19) % 100) / 100;
          cl.gfx.x = rx * w;
          cl.gfx.y = h * (0.42 + ry * 0.2);
        });

        sitSpotGraphics.forEach((sg, idx) => {
          sg.x = RAILING_SIT_XS[idx] * w;
          sg.y = RAILING_Y * h;
        });
      };

      layout();
      const resizeObserver = new ResizeObserver(layout);
      resizeObserver.observe(host);

      let elapsed = 0;
      let nextShootingStarAt = 3.5;

      pixiApp.ticker.add((ticker) => {
        const dt = ticker.deltaTime;
        const sec = dt / 60;
        elapsed += sec;

        const w = pixiApp.screen.width;
        const h = pixiApp.screen.height;

        // Smooth camera parallax
        currentParallaxX += (targetParallaxX - currentParallaxX) * 0.06;
        currentParallaxY += (targetParallaxY - currentParallaxY) * 0.06;
        world.x = currentParallaxX;
        world.y = currentParallaxY;

        // Keyboard movement
        let kx = 0;
        let ky = 0;
        if (pressedKeys.has("arrowleft") || pressedKeys.has("a")) kx -= 1;
        if (pressedKeys.has("arrowright") || pressedKeys.has("d")) kx += 1;
        if (pressedKeys.has("arrowup") || pressedKeys.has("w")) ky -= 1;
        if (pressedKeys.has("arrowdown") || pressedKeys.has("s")) ky += 1;

        if (kx !== 0 || ky !== 0) {
          setSitting(false);
          pendingSit = false;
          const len = Math.hypot(kx, ky) || 1;
          targetNx = clamp(charNx + (kx / len) * 0.25 * sec, FLOOR_MIN_X, FLOOR_MAX_X);
          targetNy = clamp(charNy + (ky / len) * 0.18 * sec, FLOOR_MIN_Y, FLOOR_MAX_Y);
          if (kx !== 0) facing = kx > 0 ? 1 : -1;
          if (ky !== 0 && kx === 0) {
            viewDir = ky > 0 ? "front" : "back";
          } else if (kx !== 0 && ky === 0) {
            viewDir = "side";
          } else {
            viewDir = Math.abs(ky) >= Math.abs(kx) ? (ky > 0 ? "front" : "back") : "side";
          }
          if (elapsed - lastKeySyncAt > 0.25) {
            lastKeySyncAt = elapsed;
            emitLocalState(false);
          }
        }

        // Move character toward target
        const dx = targetNx - charNx;
        const dy = targetNy - charNy;
        const dist = Math.hypot(dx, dy);
        let isMoving = false;

        if (dist > 0.004) {
          isMoving = true;
          const moveSpeed = 0.22 * sec;
          const step = Math.min(dist, moveSpeed);
          charNx += (dx / dist) * step;
          charNy += (dy / dist) * step;
          if (Math.abs(dx) > 0.001) {
            facing = dx >= 0 ? 1 : -1;
          }
        } else {
          charNx = targetNx;
          charNy = targetNy;
          if (pendingSit) {
            pendingSit = false;
            setSitting(true);
          }
        }

        // Variable atmospheric windForce for hair, cloth, and leaves
        const windForce =
          0.35 +
          Math.sin(elapsed * 0.55) * 0.3 +
          Math.sin(elapsed * 1.45 + 0.8) * 0.18;

        // Position & depth scale character
        const depthT = clamp(
          (charNy - RAILING_Y) / (FLOOR_MAX_Y - RAILING_Y),
          0,
          1
        );
        const baseScale = Math.min(1.15, Math.max(0.75, h / 430));
        const depthScale = baseScale * (0.88 + depthT * 0.22);
        const localMoveVx = isMoving && dist > 0 ? (dx / dist) * 0.7 : 0;

        rig.root.x = charNx * w;
        rig.root.y = charNy * h;
        rig.updateAnimation({
          elapsed,
          dtSec: sec,
          isMoving,
          isSitting,
          facing,
          viewDir,
          depthScale,
          windForce,
          moveVx: localMoveVx,
          rimColor: 0x93c5fd,
          isSpeaking: speakingSetRef.current.has("local"),
          chatText: activeBubblesRef.current["local"] ?? null,
        });

        // Sync & animate remote occupants
        const incoming = remoteOccupantsRef.current;
        const activeIds = new Set<string>();
        for (const occ of incoming) {
          activeIds.add(occ.visitorId);
          const avatarJson = JSON.stringify(occ.avatar);
          let entry = remoteRigs.get(occ.visitorId);
          if (!entry) {
            const remoteRig = createCharacterRig(occ.avatar);
            characterLayer.addChild(remoteRig.root);
            entry = {
              rig: remoteRig,
              currentX: occ.x,
              currentY: occ.y,
              targetX: occ.x,
              targetY: occ.y,
              isSitting: occ.isSitting,
              facing: occ.facing >= 0 ? 1 : -1,
              viewDir: occ.isSitting ? "back" : "front",
              avatarJson,
            };
            remoteRigs.set(occ.visitorId, entry);
          } else {
            entry.targetX = occ.x;
            entry.targetY = occ.y;
            entry.isSitting = occ.isSitting;
            entry.facing = occ.facing >= 0 ? 1 : -1;
            if (entry.avatarJson !== avatarJson) {
              entry.avatarJson = avatarJson;
              entry.rig.updateConfig(occ.avatar);
            }
          }

          const rdx = entry.targetX - entry.currentX;
          const rdy = entry.targetY - entry.currentY;
          const rdist = Math.hypot(rdx, rdy);
          let remoteMoving = false;
          if (rdist > 0.004) {
            remoteMoving = true;
            const step = Math.min(rdist, 0.24 * sec);
            entry.currentX += (rdx / rdist) * step;
            entry.currentY += (rdy / rdist) * step;
            if (Math.abs(rdy) >= 0.028 && Math.abs(rdy) >= Math.abs(rdx) * 0.25) {
              entry.viewDir = rdy > 0 ? "front" : "back";
            } else {
              entry.viewDir = "side";
            }
          } else {
            entry.currentX = entry.targetX;
            entry.currentY = entry.targetY;
          }

          const rDepthT = clamp(
            (entry.currentY - RAILING_Y) / (FLOOR_MAX_Y - RAILING_Y),
            0,
            1
          );
          const rScale = baseScale * (0.88 + rDepthT * 0.22);
          entry.rig.root.x = entry.currentX * w;
          entry.rig.root.y = entry.currentY * h;
          entry.rig.updateAnimation({
            elapsed,
            dtSec: sec,
            isMoving: remoteMoving,
            isSitting: !remoteMoving && entry.isSitting,
            facing: entry.facing,
            viewDir: entry.viewDir,
            depthScale: rScale,
            windForce,
            moveVx: remoteMoving && rdist > 0 ? (rdx / rdist) * 0.7 : 0,
            rimColor: 0x93c5fd,
            isSpeaking: speakingSetRef.current.has(occ.visitorId),
            chatText: activeBubblesRef.current[occ.visitorId] ?? null,
          });
        }

        for (const [vid, entry] of remoteRigs.entries()) {
          if (!activeIds.has(vid)) {
            characterLayer.removeChild(entry.rig.root);
            entry.rig.destroy();
            remoteRigs.delete(vid);
          }
        }

        // Depth-sort characters so foreground overlaps background naturally
        characterLayer.children.sort((a, b) => a.y - b.y);

        // Pulse sit indicators when standing
        sitSpotsLayer.alpha = isSitting
          ? 0.2
          : 0.45 + 0.25 * Math.sin(elapsed * 2.4);

        // Twinkle stars
        for (const s of stars) {
          const twinkle = Math.sin(elapsed * s.speed + s.phase) * 0.35;
          s.gfx.alpha = Math.max(0.08, Math.min(1, s.baseAlpha + twinkle));
        }

        // Drift clouds
        for (const c of clouds) {
          c.container.x += c.speed * sec;
          if (c.container.x > w + 180) {
            c.container.x = -180;
          }
        }

        // Twinkle city windows
        for (const cl of cityLights) {
          const wave = Math.sin(elapsed * cl.speed + cl.phase);
          cl.gfx.alpha = wave > 0.15 ? (wave - 0.15) * cl.maxAlpha : 0.04;
        }

        // Distant airplane beacon
        planeX += 18 * sec;
        if (planeX > w + 50) planeX = -50;
        planeBeacon.x = planeX;
        planeBeacon.y = h * 0.22 - planeX * 0.03;
        planeBeacon.alpha = Math.sin(elapsed * 5) > 0.3 ? 0.9 : 0.1;

        // Fireflies / warm bokeh
        for (const f of fireflies) {
          f.gfx.x =
            f.baseX * w + Math.sin(elapsed * f.speedX + f.phase) * f.radius;
          f.gfx.y =
            f.baseY * h +
            Math.cos(elapsed * f.speedY + f.phase * 1.3) * (f.radius * 0.55);
          f.gfx.alpha =
            0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 1.8 + f.phase));
        }

        // Low city mist bands
        mistBands.forEach((m, idx) => {
          const span = w + 380;
          const rawX = ((elapsed * m.speed + idx * 240) % span) - 190;
          m.gfx.x = rawX;
          m.gfx.y = m.baseY * h + Math.sin(elapsed * 0.4 + idx) * 6;
        });

        // Wind-blown leaves / petals
        const gust = 0.8 + 0.5 * Math.sin(elapsed * 0.35);
        for (const lf of leaves) {
          lf.x += lf.vx * gust * sec;
          lf.y += (lf.vy + Math.sin(elapsed * 2 + lf.phase) * 0.012) * sec;
          if (lf.x > 1.05 || lf.y > 0.98) {
            lf.x = -0.05;
            lf.y = 0.64 + Math.random() * 0.24;
          }
          lf.gfx.x = lf.x * w;
          lf.gfx.y = lf.y * h;
          lf.gfx.rotation = elapsed * lf.rotSpeed;
        }

        // Ambient rooftop cat strolling / resting on left railing
        const catCycle = (elapsed * 0.04) % 1;
        const catX =
          catCycle < 0.5
            ? 0.16 + Math.sin(catCycle * Math.PI * 2) * 0.025
            : 0.16;
        rooftopCat.x = catX * w;
        rooftopCat.y = (RAILING_Y - 0.055) * h;
        rooftopCat.scale.x = catCycle < 0.25 ? 1 : -1;

        // Auto shooting stars
        if (elapsed >= nextShootingStarAt) {
          spawnShootingStar();
          nextShootingStarAt = elapsed + 5 + Math.random() * 7;
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const st = shootingStars[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;

          const progress = st.life / st.maxLife;
          const alpha =
            progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
          const norm = Math.hypot(st.vx, st.vy) || 1;
          const tx = st.x - (st.vx / norm) * st.length;
          const ty = st.y - (st.vy / norm) * st.length;

          st.gfx.clear();
          st.gfx
            .moveTo(tx, ty)
            .lineTo(st.x, st.y)
            .stroke({ width: 2.2, color: 0xe0f2fe, alpha: alpha * 0.85 });
          st.gfx.circle(st.x, st.y, 2.5).fill({ color: 0xffffff, alpha });

          if (st.life >= st.maxLife) {
            skyLayer.removeChild(st.gfx);
            st.gfx.destroy();
            shootingStars.splice(i, 1);
          }
        }

        // Floor tap ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.life += dt;
          const p = rp.life / rp.maxLife;
          rp.gfx.clear();
          rp.gfx
            .ellipse(0, 0, 8 + p * 24, 3.5 + p * 9)
            .stroke({ width: 1.6, color: rp.color, alpha: (1 - p) * 0.85 });
          if (rp.life >= rp.maxLife) {
            rippleLayer.removeChild(rp.gfx);
            rp.gfx.destroy();
            ripples.splice(i, 1);
          }
        }
      });

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        pixiApp.canvas.removeEventListener("pointermove", onPointerMove);
        pixiApp.canvas.removeEventListener("pointerdown", onPointerDown);
        rigRef.current = null;
      };
    };

    let cleanupListeners: (() => void) | undefined;
    void setup().then((fn) => {
      cleanupListeners = fn;
    });

    return () => {
      cancelled = true;
      cleanupListeners?.();
      if (app) {
        app.destroy(true, { children: true });
      }
    };
  }, []);

  return <div ref={hostRef} className="h-full w-full select-none" />;
}
