import { Container, Graphics, Text, TextStyle } from "pixi.js";
import { MiradorAvatarConfig } from "../../types/mirador";

export type CharacterViewDir = "front" | "back" | "side";

function hexToNum(hex: string): number {
  const clean = hex.replace("#", "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isNaN(parsed) ? 0x22263a : parsed;
}

function shadeColor(hex: number, factor: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

export interface CharacterRig {
  root: Container;
  updateConfig: (config: MiradorAvatarConfig) => void;
  updateAnimation: (params: {
    elapsed: number;
    isMoving: boolean;
    isSitting: boolean;
    facing: 1 | -1;
    viewDir: CharacterViewDir;
    depthScale: number;
    isSpeaking?: boolean;
    chatText?: string | null;
  }) => void;
  destroy: () => void;
}

const INK = 0x181826;
const SKIN = 0xffe8de;
const SKIN_SHADE = 0xf4c7b8;
const BLUSH = 0xfda4af;
const SHOE_COLOR = 0xf8fafc;
const SHOE_SOLE = 0x334155;

export function createCharacterRig(
  initialConfig: MiradorAvatarConfig
): CharacterRig {
  const root = new Container();
  const voiceRing = new Graphics();
  const shadow = new Graphics();
  const bodyContainer = new Container();
  const petContainer = new Container();
  const nameplate = new Container();
  const bubbleGroup = new Container();

  root.addChild(
    voiceRing,
    shadow,
    petContainer,
    bodyContainer,
    nameplate,
    bubbleGroup
  );

  // Articulated sub-parts
  const backLeg = new Graphics();
  const frontLeg = new Graphics();
  const backArm = new Graphics();
  const coatGfx = new Graphics();
  const frontArm = new Graphics();
  const headGroup = new Container();
  const headBaseGfx = new Graphics();
  const faceGfx = new Graphics();
  const hairGfx = new Graphics();
  const accessoryGfx = new Graphics();

  headGroup.addChild(headBaseGfx, faceGfx, hairGfx, accessoryGfx);
  bodyContainer.addChild(
    backLeg,
    frontLeg,
    backArm,
    coatGfx,
    frontArm,
    headGroup
  );

  // Companion cat
  const catGfx = new Graphics();
  petContainer.addChild(catGfx);

  // Nameplate
  const nameBg = new Graphics();
  const nameText = new Text({
    text: initialConfig.name || "Viajero",
    style: new TextStyle({
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 11,
      fontWeight: "700",
      fill: 0xf8fafc,
    }),
  });
  nameText.anchor.set(0.5, 0.5);
  nameplate.addChild(nameBg, nameText);

  // Ephemeral chat bubble
  const bubbleBg = new Graphics();
  const bubbleText = new Text({
    text: "",
    style: new TextStyle({
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 11.5,
      fontWeight: "600",
      fill: 0xffffff,
      wordWrap: true,
      wordWrapWidth: 148,
      align: "center",
    }),
  });
  bubbleText.anchor.set(0.5, 0.5);
  bubbleGroup.addChild(bubbleBg, bubbleText);
  bubbleGroup.visible = false;

  let currentConfig = initialConfig;
  let lastPoseKey = "";
  let lastBubbleText = "";

  const drawNameplate = (name: string) => {
    const label = (name || "Viajero").slice(0, 14);
    nameText.text = label;
    const padX = 9;
    const w = Math.max(40, nameText.width + padX * 2);
    const h = 18;
    nameBg.clear();
    nameBg
      .roundRect(-w / 2, -h / 2, w, h, 9)
      .fill({ color: 0x090b1a, alpha: 0.74 })
      .stroke({ width: 1, color: 0xa5b4fc, alpha: 0.4 });
  };

  const updateBubble = (text: string | null | undefined) => {
    const clean = (text ?? "").trim().slice(0, 90);
    if (!clean) {
      bubbleGroup.visible = false;
      lastBubbleText = "";
      return;
    }
    bubbleGroup.visible = true;
    if (clean === lastBubbleText) return;
    lastBubbleText = clean;
    bubbleText.text = clean;
    const w = Math.max(46, bubbleText.width + 18);
    const h = Math.max(24, bubbleText.height + 12);
    bubbleBg.clear();
    bubbleBg
      .roundRect(-w / 2, -h / 2, w, h, 11)
      .fill({ color: 0x0f172a, alpha: 0.88 })
      .stroke({ width: 1.2, color: 0x818cf8, alpha: 0.7 });
  };

  const drawCat = (visible: boolean, isSitting: boolean) => {
    catGfx.clear();
    petContainer.visible = visible;
    if (!visible) return;

    const catColor = 0xf8fafc;
    const earInner = 0xfda4af;
    catGfx.x = 27;
    catGfx.y = isSitting ? -5 : 0;

    catGfx.ellipse(0, 0, 9, 3.2).fill({ color: 0x040510, alpha: 0.4 });
    catGfx
      .moveTo(5, -4)
      .quadraticCurveTo(13, -12, 10, -18)
      .stroke({ width: 2.5, color: INK, cap: "round" });
    catGfx
      .ellipse(0, -7, 7, 7.5)
      .fill({ color: catColor })
      .stroke({ width: 1.4, color: INK });
    catGfx
      .circle(0, -16, 6)
      .fill({ color: catColor })
      .stroke({ width: 1.4, color: INK });
    catGfx
      .poly([-5.5, -19, -4, -25, -0.5, -20.5])
      .fill({ color: catColor })
      .stroke({ width: 1.3, color: INK })
      .poly([5.5, -19, 4, -25, 0.5, -20.5])
      .fill({ color: catColor })
      .stroke({ width: 1.3, color: INK });
    catGfx
      .circle(-3.5, -21, 1)
      .fill({ color: earInner })
      .circle(3.5, -21, 1)
      .fill({ color: earInner });
    catGfx
      .circle(-2, -16, 0.9)
      .fill({ color: INK })
      .circle(2, -16, 0.9)
      .fill({ color: INK });
  };

  const drawShoe = (g: Graphics, x: number, y: number, sideView: boolean) => {
    if (sideView) {
      g.roundRect(x - 4, y - 3, 12, 7.5, 3.5)
        .fill({ color: SHOE_COLOR })
        .stroke({ width: 1.6, color: INK })
        .roundRect(x - 4, y + 2.5, 12, 2.2, 1)
        .fill({ color: SHOE_SOLE });
    } else {
      g.roundRect(x - 4.5, y - 3, 9, 7, 3.5)
        .fill({ color: SHOE_COLOR })
        .stroke({ width: 1.6, color: INK })
        .roundRect(x - 4.5, y + 2, 9, 2, 1)
        .fill({ color: SHOE_SOLE });
    }
  };

  const redrawCharacter = (
    config: MiradorAvatarConfig,
    viewDir: CharacterViewDir,
    isSitting: boolean
  ) => {
    const hairBase = hexToNum(config.hairColor);
    const hairDark = shadeColor(hairBase, 0.72);
    const coatBase = hexToNum(config.outfitColor);
    const coatDark = shadeColor(coatBase, 0.76);
    const coatLight = shadeColor(coatBase, 1.18);
    const pantsColor = 0x1e2538;

    const isSide = viewDir === "side" && !isSitting;
    const isBack = viewDir === "back" || isSitting;

    // Ground shadow
    shadow.clear();
    shadow
      .ellipse(0, isSitting ? 2 : 1, isSitting ? 17 : 19, 5.5)
      .fill({ color: 0x03040d, alpha: 0.45 });

    // Legs (pivot at hip)
    backLeg.clear();
    frontLeg.clear();
    if (isSitting) {
      // Dangling cute legs over the railing
      backLeg
        .roundRect(-8.5, -18, 7, 15, 3)
        .fill({ color: pantsColor })
        .stroke({ width: 1.5, color: INK });
      drawShoe(backLeg, -5, -4, false);

      frontLeg
        .roundRect(1.5, -18, 7, 15, 3)
        .fill({ color: pantsColor })
        .stroke({ width: 1.5, color: INK });
      drawShoe(frontLeg, 5, -4, false);

      backLeg.x = 0;
      backLeg.y = 0;
      frontLeg.x = 0;
      frontLeg.y = 0;
    } else if (isSide) {
      // Side profile legs with visible stride pivot
      backLeg
        .roundRect(-3.5, 0, 7, 18, 3)
        .fill({ color: shadeColor(pantsColor, 0.85) })
        .stroke({ width: 1.5, color: INK });
      drawShoe(backLeg, -1, 16, true);
      backLeg.x = -2;
      backLeg.y = -18;

      frontLeg
        .roundRect(-3.5, 0, 7.5, 18, 3)
        .fill({ color: pantsColor })
        .stroke({ width: 1.5, color: INK });
      drawShoe(frontLeg, -1, 16, true);
      frontLeg.x = 2;
      frontLeg.y = -18;
    } else {
      // Front / Back legs
      backLeg
        .roundRect(-3.5, 0, 7, 18, 3)
        .fill({ color: pantsColor })
        .stroke({ width: 1.5, color: INK });
      drawShoe(backLeg, 0, 16, false);
      backLeg.x = -5.5;
      backLeg.y = -18;

      frontLeg
        .roundRect(-3.5, 0, 7, 18, 3)
        .fill({ color: pantsColor })
        .stroke({ width: 1.5, color: INK });
      drawShoe(frontLeg, 0, 16, false);
      frontLeg.x = 5.5;
      frontLeg.y = -18;
    }

    // Flowing cozy Chibi Coat / Cloak
    coatGfx.clear();
    const coatTop = isSitting ? -47 : -52;
    const coatBot = isSitting ? -16 : -17;

    if (isSide) {
      // Flowing A-line coat silhouette in profile (wider at back)
      coatGfx
        .poly([
          -7,
          coatTop,
          7,
          coatTop,
          13,
          coatBot,
          -18,
          coatBot + 2,
        ])
        .fill({ color: coatBase })
        .stroke({ width: 1.7, color: INK });

      // Coat fold / shading
      coatGfx
        .poly([-2, coatTop + 6, -15, coatBot + 1, -8, coatBot + 1])
        .fill({ color: coatDark, alpha: 0.45 });

      // Cute collar
      coatGfx
        .roundRect(-6, coatTop - 1, 14, 5.5, 2.5)
        .fill({ color: 0xf8fafc })
        .stroke({ width: 1.4, color: INK });
    } else {
      // Front / Back A-line coat
      coatGfx
        .poly([
          -10,
          coatTop,
          10,
          coatTop,
          17,
          coatBot,
          -17,
          coatBot,
        ])
        .fill({ color: coatBase })
        .stroke({ width: 1.7, color: INK });

      // Subtle vertical fold
      coatGfx
        .moveTo(0, coatTop + 6)
        .lineTo(0, coatBot - 2)
        .stroke({ width: 1.2, color: coatDark, alpha: 0.55 });

      // Collar / ribbon
      coatGfx
        .roundRect(-9, coatTop - 1, 18, 6, 3)
        .fill({ color: isBack ? coatLight : 0xf8fafc })
        .stroke({ width: 1.4, color: INK });
    }

    if (config.accessory === "scarf") {
      coatGfx
        .roundRect(-10, coatTop - 2, 20, 7, 3.5)
        .fill({ color: 0xf43f5e })
        .stroke({ width: 1.4, color: INK });
    }

    // Arms (cozy wide sleeves like reference image!)
    backArm.clear();
    frontArm.clear();
    if (isSide) {
      backArm.visible = false;
      frontArm.visible = true;
      frontArm
        .poly([-4, 0, 5, 0, 7, 19, -5, 19])
        .fill({ color: coatLight })
        .stroke({ width: 1.5, color: INK })
        .circle(1, 20, 3.2)
        .fill({ color: SKIN })
        .stroke({ width: 1.3, color: INK });
      frontArm.x = 1;
      frontArm.y = coatTop + 5;
    } else {
      backArm.visible = true;
      frontArm.visible = true;
      backArm
        .poly([-4, 0, 4, 0, 5, 19, -5, 19])
        .fill({ color: coatBase })
        .stroke({ width: 1.5, color: INK })
        .circle(0, 20, 3)
        .fill({ color: SKIN_SHADE })
        .stroke({ width: 1.3, color: INK });
      backArm.x = -12;
      backArm.y = coatTop + 5;

      frontArm
        .poly([-4, 0, 4, 0, 5, 19, -5, 19])
        .fill({ color: coatBase })
        .stroke({ width: 1.5, color: INK })
        .circle(0, 20, 3)
        .fill({ color: SKIN })
        .stroke({ width: 1.3, color: INK });
      frontArm.x = 12;
      frontArm.y = coatTop + 5;
    }

    // Big expressive Chibi Head
    headGroup.y = coatTop - 17;
    headBaseGfx.clear();
    faceGfx.clear();
    hairGfx.clear();
    accessoryGfx.clear();

    if (isSide) {
      // Profile chibi head (facing right; flipped for left)
      headBaseGfx
        .ellipse(0, 0, 19, 17.5)
        .fill({ color: SKIN })
        .stroke({ width: 1.7, color: INK });

      // Cute tiny nose bump on right edge
      headBaseGfx
        .circle(18.5, 4, 2.2)
        .fill({ color: SKIN })
        .stroke({ width: 1.4, color: INK });

      // Blush & expressive side anime eye
      faceGfx.ellipse(10, 6.5, 4.2, 2.2).fill({ color: BLUSH, alpha: 0.65 });
      faceGfx
        .ellipse(11.5, 2, 3.2, 4.4)
        .fill({ color: 0x3b2314 })
        .circle(10.6, 0.5, 1.3)
        .fill({ color: 0xffffff })
        .circle(12.2, 4.2, 0.8)
        .fill({ color: 0xfde68a });

      // Hair volume (back + swept bangs + ahoge)
      hairGfx
        .arc(-1, -1, 19.8, Math.PI * 0.55, Math.PI * 1.92)
        .fill({ color: hairBase })
        .stroke({ width: 1.7, color: INK });
      hairGfx
        .poly([-18, -4, -23, 5, -13, 12, -4, 4])
        .fill({ color: hairBase })
        .stroke({ width: 1.6, color: INK });
      // Side bangs over forehead
      hairGfx
        .poly([0, -19, 17, -11, 14, -1, 6, -4, 2, 3, -4, -6])
        .fill({ color: hairBase })
        .stroke({ width: 1.6, color: INK });
      // White anime hair shine
      hairGfx
        .moveTo(-8, -11)
        .quadraticCurveTo(2, -13, 10, -9)
        .stroke({ width: 2.2, color: 0xffffff, alpha: 0.78, cap: "round" });
      // Cute top ahoge
      hairGfx
        .moveTo(-2, -19)
        .quadraticCurveTo(-8, -28, 2, -25)
        .stroke({ width: 2, color: INK, cap: "round" });
    } else if (isBack) {
      // Back of head (walking up or sitting looking at city)
      headBaseGfx
        .ellipse(0, 0, 19.5, 17.5)
        .fill({ color: hairBase })
        .stroke({ width: 1.7, color: INK });

      // Subtle neck & back hair tufts
      hairGfx
        .poly([-14, 10, -8, 17, 0, 14, 8, 17, 14, 10])
        .fill({ color: hairDark })
        .stroke({ width: 1.4, color: INK });

      if (config.hairStyle === "long" || config.hairStyle === "ponytail") {
        hairGfx
          .roundRect(-14, 4, 28, 22, 9)
          .fill({ color: hairBase })
          .stroke({ width: 1.6, color: INK });
      }

      // White anime hair shine arc
      hairGfx
        .moveTo(-10, -7)
        .quadraticCurveTo(0, -10, 10, -7)
        .stroke({ width: 2.2, color: 0xffffff, alpha: 0.72, cap: "round" });

      // Top ahoge
      hairGfx
        .moveTo(0, -17)
        .quadraticCurveTo(6, -26, -3, -24)
        .stroke({ width: 2, color: INK, cap: "round" });
    } else {
      // Front view (walking toward camera!)
      headBaseGfx
        .ellipse(0, 0, 19.5, 17.5)
        .fill({ color: SKIN })
        .stroke({ width: 1.7, color: INK });

      // Rosy cheeks
      faceGfx
        .ellipse(-10.5, 8.2, 3.8, 2)
        .fill({ color: BLUSH, alpha: 0.7 })
        .ellipse(10.5, 8.2, 3.8, 2)
        .fill({ color: BLUSH, alpha: 0.7 });

      // Two large expressive anime eyes (clearly visible below bangs)
      for (const ex of [-7.2, 7.2]) {
        faceGfx
          .ellipse(ex, 4.2, 3.3, 4.4)
          .fill({ color: 0x3b2314 })
          .circle(ex - 0.9, 2.5, 1.4)
          .fill({ color: 0xffffff })
          .circle(ex + 0.9, 6.2, 0.85)
          .fill({ color: 0xfde68a });
      }
      // Cute tiny mouth
      faceGfx
        .moveTo(-2, 10.5)
        .quadraticCurveTo(0, 12.2, 2, 10.5)
        .stroke({ width: 1.3, color: INK, cap: "round" });

      // Front hair & wispy bangs cleanly framing forehead above eyes
      hairGfx
        .arc(0, -1, 20.2, Math.PI * 0.95, Math.PI * 2.05)
        .fill({ color: hairBase })
        .stroke({ width: 1.7, color: INK });
      hairGfx
        .poly([
          -19,
          -3,
          -15,
          6,
          -12,
          -2,
          -7,
          -0.5,
          -2,
          -4,
          3,
          -0.5,
          8,
          -4,
          12,
          -1,
          15,
          6,
          19,
          -3,
          14,
          -15,
          -14,
          -15,
        ])
        .fill({ color: hairBase })
        .stroke({ width: 1.5, color: INK });

      // White anime hair shine
      hairGfx
        .moveTo(-10, -10)
        .quadraticCurveTo(0, -12.5, 10, -10)
        .stroke({ width: 2.2, color: 0xffffff, alpha: 0.78, cap: "round" });

      // Cute top ahoge
      hairGfx
        .moveTo(0, -18)
        .quadraticCurveTo(-6, -27, 3, -24)
        .stroke({ width: 2, color: INK, cap: "round" });
    }

    // Headphones accessory
    if (config.accessory === "headphones") {
      accessoryGfx
        .arc(0, -2, 21.5, Math.PI * 1.05, Math.PI * 1.95)
        .stroke({ width: 3.2, color: 0x38bdf8, alpha: 0.95 });
    }

    drawCat(config.accessory === "cat", isSitting);
    drawNameplate(config.name);
  };

  redrawCharacter(initialConfig, "front", false);

  return {
    root,
    updateConfig(config) {
      currentConfig = config;
      lastPoseKey = "";
      redrawCharacter(config, "front", false);
    },
    updateAnimation({
      elapsed,
      isMoving,
      isSitting,
      facing,
      viewDir,
      depthScale,
      isSpeaking = false,
      chatText = null,
    }) {
      const effectiveView: CharacterViewDir = isSitting ? "back" : viewDir;
      const poseKey = `${effectiveView}-${isSitting ? "sit" : "stand"}-${currentConfig.hairStyle}-${currentConfig.hairColor}-${currentConfig.outfit}-${currentConfig.outfitColor}-${currentConfig.accessory}-${currentConfig.genderStyle}`;
      if (poseKey !== lastPoseKey) {
        lastPoseKey = poseKey;
        redrawCharacter(currentConfig, effectiveView, isSitting);
      }

      root.scale.set(depthScale);
      bodyContainer.scale.x = effectiveView === "side" ? facing : 1;

      if (isSitting) {
        bodyContainer.y = Math.sin(elapsed * 2.2) * 1.1;
        backLeg.y = 0;
        frontLeg.y = 0;
        backLeg.rotation = Math.sin(elapsed * 1.8) * 0.05;
        frontLeg.rotation = -Math.sin(elapsed * 1.8) * 0.05;
        backArm.rotation = 0.08;
        frontArm.rotation = -0.08;
        coatGfx.rotation = 0;
        headGroup.rotation = Math.sin(elapsed * 1.1) * 0.025;
      } else if (isMoving) {
        const stride = Math.sin(elapsed * 11.5);
        bodyContainer.y = Math.abs(Math.cos(elapsed * 11.5)) * -2.8;
        if (effectiveView === "side") {
          backLeg.y = -18;
          frontLeg.y = -18;
          backLeg.rotation = stride * 0.55;
          frontLeg.rotation = -stride * 0.55;
        } else {
          // Front & Back walking: clear alternating up/down foot steps (no sliding!)
          backLeg.rotation = 0;
          frontLeg.rotation = 0;
          backLeg.y = -18 - Math.max(0, stride) * 6;
          frontLeg.y = -18 - Math.max(0, -stride) * 6;
        }
        frontArm.rotation = stride * 0.34;
        backArm.rotation = -stride * 0.34;
        coatGfx.rotation =
          effectiveView === "side"
            ? -0.04 + Math.sin(elapsed * 11.5) * 0.03
            : stride * 0.025;
        headGroup.rotation = Math.sin(elapsed * 5.8) * 0.03;
      } else {
        bodyContainer.y = Math.sin(elapsed * 2.4) * 1.2;
        if (!isSitting) {
          backLeg.y = -18;
          frontLeg.y = -18;
        }
        backLeg.rotation = 0;
        frontLeg.rotation = 0;
        backArm.rotation = Math.sin(elapsed * 2.0) * 0.03;
        frontArm.rotation = -Math.sin(elapsed * 2.0) * 0.03;
        coatGfx.rotation = 0;
        headGroup.rotation = Math.sin(elapsed * 1.3) * 0.02;
      }

      nameplate.y = (isSitting ? -92 : -98) + bodyContainer.y * 0.5;

      updateBubble(chatText);
      if (bubbleGroup.visible) {
        bubbleGroup.y = nameplate.y - 24;
      }

      voiceRing.clear();
      if (isSpeaking) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
        const rx = 22 + pulse * 6;
        const ry = 7 + pulse * 2.5;
        voiceRing
          .ellipse(0, isSitting ? 2 : 1, rx, ry)
          .stroke({ width: 2.2, color: 0x38bdf8, alpha: 0.45 + pulse * 0.45 });
      }
    },
    destroy() {
      root.destroy({ children: true });
    },
  };
}
