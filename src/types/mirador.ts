export type AvatarGenderStyle = "boy" | "girl";
export type AvatarHairStyle = "short" | "messy" | "long" | "bob" | "ponytail";
export type AvatarOutfit =
  | "hoodie"
  | "coat"
  | "jacket"
  | "shirt"
  | "dress"
  | "shorts";
export type AvatarAccessory = "none" | "headphones" | "scarf" | "cat";

export interface MiradorAvatarConfig {
  name: string;
  genderStyle: AvatarGenderStyle;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  outfit: AvatarOutfit;
  outfitColor: string;
  accessory: AvatarAccessory;
}

export interface MiradorOccupant {
  visitorId: string;
  x: number;
  y: number;
  isSitting: boolean;
  facing: number;
  avatar: MiradorAvatarConfig;
}

export const DEFAULT_MIRADOR_AVATAR: MiradorAvatarConfig = {
  name: "Viajero",
  genderStyle: "boy",
  hairStyle: "messy",
  hairColor: "#1b1f33",
  outfit: "coat",
  outfitColor: "#25304d",
  accessory: "headphones",
};

export const HAIR_COLORS = [
  { label: "Noche", value: "#1b1f33" },
  { label: "Castaño", value: "#5c3a28" },
  { label: "Plata", value: "#cbd5e1" },
  { label: "Sakura", value: "#f472b6" },
  { label: "Índigo", value: "#6366f1" },
];

export const OUTFIT_COLORS = [
  { label: "Azul Noche", value: "#25304d" },
  { label: "Vino", value: "#7f1d3a" },
  { label: "Crema", value: "#e2e8f0" },
  { label: "Esmeralda", value: "#0f5132" },
  { label: "Lavanda", value: "#5b21b6" },
];
