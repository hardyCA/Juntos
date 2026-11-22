export type MemberRole = "adult" | "child";

export type AvatarId = "adulto_hombre" | "adulto_mujer" | "nino_peque" | "bebe";

export type CharacterMood = "idle" | "happy" | "spend";

export type HouseholdAction =
  | "deposit_safe"
  | "withdraw_safe"
  | "return_safe"
  | "spend_member"
  | "deposit_child"
  | "spend_child"
  | "to_reserve"
  | "from_reserve";

export interface CityLocation {
  name: string;
  lat: number;
  lon: number;
}

export interface HouseholdInfo {
  _id: string;
  inviteCode: string;
  name: string;
  safeBalance: number;
  reserveBalance: number;
  cities: CityLocation[];
  createdAt: number;
}

export interface SafeSummary {
  totalIn: number;
  totalOut: number;
  monthIn?: number;
  monthOut?: number;
  prevMonthIn?: number;
  prevMonthOut?: number;
}

export interface CravingItem {
  text: string;
  icon: string;
  createdAt: number;
}

export interface MemberItem {
  _id: string;
  householdId: string;
  name: string;
  role: MemberRole;
  avatarId: string;
  balance: number | null;
  isPrivate: boolean;
  isHidden: boolean;
  isMe: boolean;
  craving?: CravingItem;
}

export interface MovementItem {
  _id: string;
  householdId: string;
  type: HouseholdAction;
  actorId: string;
  actorName: string;
  targetMemberId?: string;
  targetMemberName?: string;
  amount: number;
  note?: string;
  createdAt: number;
}

export interface HouseholdSession {
  householdId: string;
  memberId: string;
}

export interface ParsedVoiceCommand {
  action: HouseholdAction;
  amount: number;
  note?: string;
  targetMember?: MemberItem;
  speechReply: string;
  mood: CharacterMood;
}

export interface GoalItem {
  _id: string;
  householdId: string;
  title: string;
  description?: string;
  dueDate?: string;
  targetAmount?: number;
  savedAmount: number;
  imageDataUrl?: string;
  suggestedById?: string;
  suggestedByName?: string;
  fulfilledById?: string;
  fulfilledByName?: string;
  completed: boolean;
  createdAt: number;
}

export type ObligationKind = "debt" | "receivable";

export interface ObligationItem {
  _id: string;
  householdId: string;
  kind: ObligationKind;
  title: string;
  amount: number;
  dueDate?: string;
  note?: string;
  settled: boolean;
  createdByName: string;
  createdAt: number;
}
