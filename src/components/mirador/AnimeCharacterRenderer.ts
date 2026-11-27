import { Container, Graphics, Text, TextStyle } from "pixi.js";
import { MiradorAvatarConfig } from "../../types/mirador";
import {
  createClothHairPhysics,
  updateClothHairPhysics,
} from "./ClothHairPhysics";

export type CharacterViewDir = "front" | "back" | "side";

function hexToNum(hex: string): number {
  const clean = hex.replace("#", "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isNaN(parsed) ? 0x1b1f33 : parsed;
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
    dtSec?: number;
    isMoving: boolean;
    isSitting: boolean;
    facing: 1 | -1;
    viewDir: CharacterViewDir;
    depthScale: number;
    windForce?: number;
    moveVx?: number;
    rimColor?: number;
    isSpeaking?: boolean;
    chatText?: string | null;
  }) => void;
  destroy: () => void;
}

const SKIN = 0xf8dcd0;
const SKIN_SHADE = 0xe3b9a8;
const BLUSH = 0xf48fb1;
const PANTS_DARK = 0x171d2f;
const SHOE_WHITE = 0xe2e8f0;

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

  // Articulated Makoto Shinkai semi-realistic anime layers
  const hairBackGfx = new Graphics();
  const backLeg = new Graphics();
  const frontLeg = new Graphics();
  const backArm = new Graphics();
  const garmentGfx = new Graphics();
  const frontArm = new Graphics();
  const headGroup = new Container();
  const headBaseGfx = new Graphics();
  const faceGfx = new Graphics();
  const hairFrontGfx = new Graphics();
  const accessoryGfx = new Graphics();

  headGroup.addChild(headBaseGfx, faceGfx, hairFrontGfx, accessoryGfx);
  bodyContainer.addChild(
    hairBackGfx,
    backLeg,
    frontLeg,
    backArm,
    garmentGfx,
    frontArm,
    headGroup
  );

  const catGfx = new Graphics();
  petContainer.addChild(catGfx);

  // Nameplate
  const nameBg = new Graphics();
  const nameText = new Text({
    text: initialConfig.name || "Viajero",
    style: new TextStyle({
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 10.5,
      fontWeight: "700",
      fill: 0xf8fafc,
    }),
  });
  nameText.anchor.set(0.5, 0.5);
  nameplate.addChild(nameBg, nameText);

  // Ephemeral speech bubble
  const bubbleBg = new Graphics();
  const bubbleText = new Text({
    text: "",
    style: new TextStyle({
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: 11.5,
      fontWeight: "600",
      fill: 0xffffff,
      wordWrap: true,
      wordWrapWidth: 152,
      align: "center",
    }),
  });
  bubbleText.anchor.set(0.5, 0.5);
  bubbleGroup.addChild(bubbleBg, bubbleText);
  bubbleGroup.visible = false;

  const physics = createClothHairPhysics();
  let currentConfig = initialConfig;
  let lastStaticKey = "";
  let lastBubbleText = "";

  const drawNameplate = (name: string) => {
    const label = (name || "Viajero").slice(0, 14);
    nameText.text = label;
    const padX = 9;
    const w = Math.max(40, nameText.width + padX * 2);
    const h = 17;
    nameBg.clear();
    nameBg
      .roundRect(-w / 2, -h / 2, w, h, 8.5)
      .fill({ color: 0x090b1a, alpha: 0.72 })
      .stroke({ width: 1, color: 0x93c5fd, alpha: 0.4 });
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

  const drawCat = (visible: boolean, isSitting: boolean, rimColor: number) => {
    catGfx.clear();
    petContainer.visible = visible;
    if (!visible) return;

    catGfx.x = 24;
    catGfx.y = isSitting ? -4 : 0;

    catGfx.ellipse(2, 1, 9, 3).fill({ color: 0x040510, alpha: 0.4 });
    catGfx
      .moveTo(5, -4)
      .quadraticCurveTo(13, -13, 10, -19)
      .stroke({ width: 2.2, color: 0x1e293b, cap: "round" });
    catGfx
      .ellipse(0, -7, 6.2, 7.5)
      .fill({ color: 0x1e293b })
      .stroke({ width: 1.1, color: rimColor, alpha: 0.45 });
    catGfx
      .circle(0, -16.5, 5.2)
      .fill({ color: 0x1e293b })
      .stroke({ width: 1.1, color: rimColor, alpha: 0.45 });
    catGfx
      .poly([-4.8, -19.5, -3.5, -24.5, -0.5, -20.5])
      .fill({ color: 0x1e293b })
      .poly([4.8, -19.5, 3.5, -24.5, 0.5, -20.5])
      .fill({ color: 0x1e293b });
  };

  /**
   * Draws static/semi-static articulated parts (legs, torso, arms, head)
   * when pose/config/rimColor changes.
   */
  const redrawArticulatedBody = (
    config: MiradorAvatarConfig,
    viewDir: CharacterViewDir,
    isSitting: boolean,
    rimColor: number
  ) => {
    const hairBase = hexToNum(config.hairColor);
    const coatBase = hexToNum(config.outfitColor);
    const coatDark = shadeColor(coatBase, 0.72);
    const coatLight = shadeColor(coatBase, 1.16);
    const isGirl = config.genderStyle === "girl";
    const isSide = viewDir === "side" && !isSitting;
    const isBack = viewDir === "back" || isSitting;
    const isShorts = config.outfit === "shorts";
    const isDress = config.outfit === "dress";

    const shoulderW = isGirl ? 11.5 : 14;
    const waistW = isGirl ? 8.5 : 11;

    // Legs (slender semi-realistic anime proportions, hip at y = -40)
    backLeg.clear();
    frontLeg.clear();

    const legColor = isDress || isShorts ? SKIN_SHADE : PANTS_DARK;
    const frontLegColor = isDress || isShorts ? SKIN : PANTS_DARK;

    if (isSitting) {
      // Bent knees & legs dangling gracefully over the railing
      backLeg
        .roundRect(-7.5, -36, 6.2, 24, 3)
        .fill({ color: legColor })
        .roundRect(-8, -14, 7, 5, 2)
        .fill({ color: SHOE_WHITE })
        .stroke({ width: 1, color: rimColor, alpha: 0.35 });
      frontLeg
        .roundRect(1.5, -36, 6.2, 24, 3)
        .fill({ color: frontLegColor })
        .roundRect(1, -14, 7, 5, 2)
        .fill({ color: SHOE_WHITE })
        .stroke({ width: 1, color: rimColor, alpha: 0.4 });
      backLeg.x = 0;
      backLeg.y = 0;
      frontLeg.x = 0;
      frontLeg.y = 0;
    } else if (isSide) {
      backLeg
        .roundRect(-3.2, 0, 6.2, 38, 3)
        .fill({ color: shadeColor(legColor, 0.85) })
        .roundRect(-3, 35, 11, 5.5, 2.5)
        .fill({ color: SHOE_WHITE });
      backLeg.x = -1.5;
      backLeg.y = -39;

      frontLeg
        .roundRect(-3.2, 0, 6.5, 38, 3)
        .fill({ color: frontLegColor })
        .roundRect(-3, 35, 11.5, 5.5, 2.5)
        .fill({ color: SHOE_WHITE })
        .moveTo(-3, 35)
        .lineTo(8, 35)
        .stroke({ width: 1, color: rimColor, alpha: 0.4 });
      frontLeg.x = 1.5;
      frontLeg.y = -39;
    } else {
      backLeg
        .roundRect(-3.2, 0, 6.2, 38, 3)
        .fill({ color: legColor })
        .roundRect(-3.6, 35, 7.5, 5, 2.5)
        .fill({ color: SHOE_WHITE });
      backLeg.x = -4.5;
      backLeg.y = -39;

      frontLeg
        .roundRect(-3.2, 0, 6.2, 38, 3)
        .fill({ color: frontLegColor })
        .roundRect(-3.6, 35, 7.5, 5, 2.5)
        .fill({ color: SHOE_WHITE });
      frontLeg.x = 4.5;
      frontLeg.y = -39;
    }

    // Shorts overlay if shorts outfit
    if (isShorts && !isSitting) {
      backLeg.roundRect(-3.8, -1, 7.5, 13, 2).fill({ color: coatDark });
      frontLeg.roundRect(-3.8, -1, 7.5, 13, 2).fill({ color: coatBase });
    }

    // Arms (slender anime arms, shoulder at y = -72 / -66 sitting)
    const torsoTopY = isSitting ? -69 : -74;
    backArm.clear();
    frontArm.clear();

    const sleeveLen = config.outfit === "shirt" || isShorts ? 14 : 29;
    const drawArm = (g: Graphics, armShade: number) => {
      g.roundRect(-2.8, 0, 5.6, 30, 2.8)
        .fill({ color: SKIN_SHADE })
        .roundRect(-3.2, 0, 6.4, sleeveLen, 3)
        .fill({ color: armShade })
        .circle(0, 31, 2.6)
        .fill({ color: SKIN });
    };

    if (isSide) {
      backArm.visible = false;
      frontArm.visible = true;
      drawArm(frontArm, coatLight);
      frontArm
        .moveTo(-2.5, 1)
        .lineTo(-2.5, sleeveLen - 2)
        .stroke({ width: 1.2, color: rimColor, alpha: 0.45 });
      frontArm.x = 0.5;
      frontArm.y = torsoTopY + 3;
    } else {
      backArm.visible = true;
      frontArm.visible = true;
      drawArm(backArm, coatBase);
      drawArm(frontArm, coatDark);
      backArm.x = -shoulderW - 1.5;
      backArm.y = torsoTopY + 3;
      frontArm.x = shoulderW + 1.5;
      frontArm.y = torsoTopY + 3;
    }

    // Semi-realistic Anime Head (graceful oval + delicate chin)
    headGroup.y = torsoTopY - 14;
    headBaseGfx.clear();
    faceGfx.clear();
    hairFrontGfx.clear();
    accessoryGfx.clear();

    if (isSide) {
      // Makoto Shinkai profile face
      headBaseGfx
        .roundRect(-3.5, 8, 7, 9, 2.5)
        .fill({ color: SKIN_SHADE })
        .poly([
          -10,
          -12,
          7,
          -12,
          12.5,
          -2,
          14.5,
          3.5,
          12,
          5,
          11.5,
          9.5,
          6,
          13,
          -6,
          12,
          -12,
          3,
        ])
        .fill({ color: SKIN });

      faceGfx.ellipse(6.5, 5.5, 3, 1.5).fill({ color: BLUSH, alpha: 0.45 });
      faceGfx
        .ellipse(8.2, 1.5, 2.1, 2.8)
        .fill({ color: 0x2a1f36 })
        .circle(7.7, 0.5, 0.9)
        .fill({ color: 0xffffff });

      // Side hair crown & bangs + Rim Light
      hairFrontGfx
        .arc(-1, -2, 13.8, Math.PI * 0.6, Math.PI * 1.98)
        .fill({ color: hairBase })
        .poly([-1, -15, 13, -7, 10, 2, 4, -2, 1, 4, -4, -3])
        .fill({ color: hairBase })
        .arc(-1, -2, 14, Math.PI * 1.05, Math.PI * 1.92)
        .stroke({ width: 1.8, color: rimColor, alpha: 0.72 });
    } else if (isBack) {
      // Back / 3-4 back view looking at skyline
      headBaseGfx
        .roundRect(-3.5, 8, 7, 9, 2.5)
        .fill({ color: SKIN_SHADE })
        .ellipse(0, -1, 13, 13.5)
        .fill({ color: hairBase });

      // Layered back hair crown + Makoto Shinkai sky rim light
      hairFrontGfx
        .ellipse(0, -2, 13.2, 12.5)
        .fill({ color: hairBase })
        .arc(0, -2, 13.2, Math.PI * 1.08, Math.PI * 1.92)
        .stroke({ width: 2, color: rimColor, alpha: 0.75 });
    } else {
      // Front graceful anime face
      headBaseGfx
        .roundRect(-3.5, 8, 7, 9, 2.5)
        .fill({ color: SKIN_SHADE })
        .poly([-11, -10, 11, -10, 11.5, 3, 7, 11.5, 0, 13.5, -7, 11.5, -11.5, 3])
        .fill({ color: SKIN });

      faceGfx
        .ellipse(-6.5, 6, 2.6, 1.3)
        .fill({ color: BLUSH, alpha: 0.45 })
        .ellipse(6.5, 6, 2.6, 1.3)
        .fill({ color: BLUSH, alpha: 0.45 });

      for (const ex of [-4.6, 4.6]) {
        faceGfx
          .ellipse(ex, 2.2, 2.2, 2.9)
          .fill({ color: 0x261d33 })
          .circle(ex - 0.6, 1.1, 0.95)
          .fill({ color: 0xffffff })
          .circle(ex + 0.6, 3.6, 0.6)
          .fill({ color: rimColor, alpha: 0.85 });
      }
      faceGfx
        .moveTo(-1.5, 8.5)
        .quadraticCurveTo(0, 9.5, 1.5, 8.5)
        .stroke({ width: 1.1, color: 0xb07c6d, cap: "round" });

      // Front hair & bangs + sky rim light
      hairFrontGfx
        .arc(0, -2, 13.5, Math.PI * 0.92, Math.PI * 2.08)
        .fill({ color: hairBase })
        .poly([
          -13,
          -3,
          -10,
          5,
          -7,
          -2,
          -3,
          0,
          0,
          -4,
          4,
          0,
          7,
          -2,
          10,
          5,
          13,
          -3,
          10,
          -13,
          -10,
          -13,
        ])
        .fill({ color: hairBase })
        .arc(0, -2, 13.6, Math.PI * 1.08, Math.PI * 1.92)
        .stroke({ width: 1.8, color: rimColor, alpha: 0.72 });
    }

    if (config.accessory === "headphones") {
      accessoryGfx
        .arc(0, -2, 14.8, Math.PI * 1.05, Math.PI * 1.95)
        .stroke({ width: 2.6, color: 0x38bdf8, alpha: 0.95 });
    }

    // Keep unused waistW referenced cleanly for garment helper
    void waistW;
    drawCat(config.accessory === "cat", isSitting, rimColor);
    drawNameplate(config.name);
  };

  /**
   * Redraws spring-deformed flowing hair tips & clothing hem every frame!
   */
  const redrawFlowingClothAndHair = (
    config: MiradorAvatarConfig,
    viewDir: CharacterViewDir,
    isSitting: boolean,
    rimColor: number,
    sway: {
      hairOffset: number;
      tipLeftOffset: number;
      tipRightOffset: number;
      clothOffset: number;
    }
  ) => {
    const hairBase = hexToNum(config.hairColor);
    const hairDark = shadeColor(hairBase, 0.72);
    const coatBase = hexToNum(config.outfitColor);
    const coatDark = shadeColor(coatBase, 0.74);
    const coatLight = shadeColor(coatBase, 1.15);

    const isGirl = config.genderStyle === "girl";
    const isSide = viewDir === "side" && !isSitting;
    const isBack = viewDir === "back" || isSitting;
    const shoulderW = isGirl ? 11.5 : 14;
    const waistW = isGirl ? 8.5 : 11;

    // 1. Flowing back hair strands with spring physics
    hairBackGfx.clear();
    const headY = (isSitting ? -69 : -74) - 14;
    const hairLen =
      config.hairStyle === "long"
        ? 44
        : config.hairStyle === "ponytail"
          ? 38
          : config.hairStyle === "bob"
            ? 24
            : 18;

    if (isSide) {
      const tipX = -10 + sway.hairOffset;
      const tipY = headY + hairLen * 0.78;
      hairBackGfx
        .poly([
          -5,
          headY - 8,
          -14,
          headY + 4,
          tipX - 4,
          tipY,
          tipX + 6,
          tipY - 4,
          -2,
          headY + 10,
        ])
        .fill({ color: hairDark })
        .moveTo(-14, headY + 4)
        .lineTo(tipX - 4, tipY)
        .stroke({ width: 1.4, color: rimColor, alpha: 0.55 });
    } else if (
      isBack ||
      config.hairStyle === "long" ||
      config.hairStyle === "ponytail" ||
      config.hairStyle === "bob"
    ) {
      const leftTipX = -11 + sway.tipLeftOffset;
      const rightTipX = 11 + sway.tipRightOffset;
      const midTipX = sway.hairOffset;
      const bottomY = headY + hairLen;

      if (config.hairStyle === "ponytail") {
        hairBackGfx
          .poly([
            -3,
            headY + 2,
            3,
            headY + 2,
            midTipX + 6,
            bottomY,
            midTipX - 6,
            bottomY,
          ])
          .fill({ color: hairDark })
          .circle(0, headY + 2, 2.8)
          .fill({ color: 0xf472b6 });
      } else {
        hairBackGfx
          .poly([
            -12,
            headY + 2,
            12,
            headY + 2,
            rightTipX,
            bottomY - 3,
            midTipX,
            bottomY + 2,
            leftTipX,
            bottomY - 3,
          ])
          .fill({ color: isBack ? hairBase : hairDark })
          .moveTo(leftTipX, bottomY - 3)
          .lineTo(-12, headY + 2)
          .stroke({ width: 1.3, color: rimColor, alpha: 0.45 });
      }
    }

    // 2. Flowing clothing / garment with spring-driven hem
    garmentGfx.clear();
    const torsoTopY = isSitting ? -69 : -74;
    const isLongCoat = config.outfit === "coat";
    const isDress = config.outfit === "dress";
    const isHoodie = config.outfit === "hoodie" || config.outfit === "jacket";

    const hemY = isSitting
      ? -34
      : isLongCoat
        ? -24
        : isDress
          ? -26
          : -37;
    const hemHalf = isLongCoat || isDress ? waistW + 7 : waistW + 2;
    const hemShift = isSitting ? sway.clothOffset * 0.45 : sway.clothOffset;

    if (isSide) {
      garmentGfx
        .poly([
          -6,
          torsoTopY,
          6,
          torsoTopY,
          9 + hemShift * 0.5,
          hemY,
          -11 + hemShift,
          hemY + 1,
        ])
        .fill({ color: coatBase })
        .moveTo(-6, torsoTopY)
        .lineTo(-11 + hemShift, hemY + 1)
        .stroke({ width: 1.5, color: rimColor, alpha: 0.55 });
    } else {
      garmentGfx
        .poly([
          -shoulderW,
          torsoTopY + 2,
          shoulderW,
          torsoTopY + 2,
          hemHalf + hemShift,
          hemY,
          -hemHalf + hemShift,
          hemY,
        ])
        .fill({ color: coatBase });

      // Subtle vertical fold
      garmentGfx
        .poly([
          0,
          torsoTopY + 4,
          shoulderW,
          torsoTopY + 2,
          hemHalf + hemShift,
          hemY,
          hemShift * 0.5,
          hemY,
        ])
        .fill({ color: coatDark, alpha: 0.28 });

      // Rim light along shoulder line
      garmentGfx
        .moveTo(-shoulderW + 1, torsoTopY + 2)
        .lineTo(shoulderW - 1, torsoTopY + 2)
        .stroke({ width: 1.8, color: rimColor, alpha: 0.65 });
    }

    if (isHoodie) {
      garmentGfx
        .roundRect(-9, torsoTopY + 1, 18, 9, 4)
        .fill({ color: coatLight })
        .stroke({ width: 1, color: rimColor, alpha: 0.35 });
    }

    if (config.accessory === "scarf") {
      garmentGfx
        .roundRect(-9.5, torsoTopY - 1, 19, 6.5, 3.2)
        .fill({ color: 0xe11d48 })
        .poly([
          2,
          torsoTopY + 4,
          7,
          torsoTopY + 4,
          8 + hemShift * 0.9,
          torsoTopY + 22,
          2 + hemShift * 0.9,
          torsoTopY + 22,
        ])
        .fill({ color: 0xbe123c });
    }
  };

  redrawArticulatedBody(initialConfig, "back", false, 0x93c5fd);

  return {
    root,
    updateConfig(config) {
      currentConfig = config;
      lastStaticKey = "";
    },
    updateAnimation({
      elapsed,
      dtSec = 1 / 60,
      isMoving,
      isSitting,
      facing,
      viewDir,
      depthScale,
      windForce = 0.25,
      moveVx = 0,
      rimColor = 0x93c5fd,
      isSpeaking = false,
      chatText = null,
    }) {
      const effectiveView: CharacterViewDir = isSitting ? "back" : viewDir;
      const staticKey = `${effectiveView}-${isSitting ? "sit" : "stand"}-${currentConfig.hairStyle}-${currentConfig.hairColor}-${currentConfig.outfit}-${currentConfig.outfitColor}-${currentConfig.accessory}-${currentConfig.genderStyle}-${rimColor}`;

      if (staticKey !== lastStaticKey) {
        lastStaticKey = staticKey;
        redrawArticulatedBody(currentConfig, effectiveView, isSitting, rimColor);
      }

      // Step spring physics for wind + movement inertia
      const localWind = effectiveView === "side" ? windForce * facing : windForce;
      const sway = updateClothHairPhysics(physics, {
        elapsed,
        windForce: localWind,
        moveVx,
        dtSec,
      });

      redrawFlowingClothAndHair(
        currentConfig,
        effectiveView,
        isSitting,
        rimColor,
        sway
      );

      // Elongated ground shadow
      shadow.clear();
      shadow
        .ellipse(
          4,
          isSitting ? 3 : 1,
          isMoving ? 20 : 17,
          isSitting ? 4.5 : 5.2
        )
        .fill({ color: 0x03040d, alpha: 0.48 });

      root.scale.set(depthScale);
      bodyContainer.scale.x = effectiveView === "side" ? facing : 1;

      if (isSitting) {
        bodyContainer.y = Math.sin(elapsed * 2.0) * 1.0;
        bodyContainer.rotation = 0;
        backLeg.y = 0;
        frontLeg.y = 0;
        backLeg.rotation = Math.sin(elapsed * 1.6) * 0.035;
        frontLeg.rotation = -Math.sin(elapsed * 1.6) * 0.035;
        backArm.rotation = 0.06;
        frontArm.rotation = -0.06;
        headGroup.rotation = Math.sin(elapsed * 1.0) * 0.02;
      } else if (isMoving) {
        const stride = Math.sin(elapsed * 10.5);
        bodyContainer.y = Math.abs(Math.cos(elapsed * 10.5)) * -2.2;
        // Slight natural body lean forward while walking
        bodyContainer.rotation = effectiveView === "side" ? 0.045 : stride * 0.015;

        if (effectiveView === "side") {
          backLeg.y = -39;
          frontLeg.y = -39;
          backLeg.rotation = stride * 0.42;
          frontLeg.rotation = -stride * 0.42;
        } else {
          backLeg.rotation = 0;
          frontLeg.rotation = 0;
          backLeg.y = -39 - Math.max(0, stride) * 6;
          frontLeg.y = -39 - Math.max(0, -stride) * 6;
        }

        frontArm.rotation = stride * 0.28;
        backArm.rotation = -stride * 0.28;
        headGroup.rotation = Math.sin(elapsed * 5.2) * 0.02;
      } else {
        bodyContainer.y = Math.sin(elapsed * 2.1) * 1.0;
        bodyContainer.rotation = 0;
        backLeg.y = -39;
        frontLeg.y = -39;
        backLeg.rotation = 0;
        frontLeg.rotation = 0;
        backArm.rotation = Math.sin(elapsed * 1.8) * 0.025;
        frontArm.rotation = -Math.sin(elapsed * 1.8) * 0.025;
        headGroup.rotation = Math.sin(elapsed * 1.2) * 0.018;
      }

      nameplate.y = (isSitting ? -102 : -108) + bodyContainer.y * 0.4;

      updateBubble(chatText);
      if (bubbleGroup.visible) {
        bubbleGroup.y = nameplate.y - 23;
      }

      voiceRing.clear();
      if (isSpeaking) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
        voiceRing
          .ellipse(0, isSitting ? 2 : 1, 22 + pulse * 6, 7 + pulse * 2.5)
          .stroke({ width: 2.2, color: 0x38bdf8, alpha: 0.45 + pulse * 0.45 });
      }
    },
    destroy() {
      root.destroy({ children: true });
    },
  };
}
