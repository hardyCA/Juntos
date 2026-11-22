import {
  CityLocation,
  CravingItem,
  GoalItem,
  HouseholdAction,
  HouseholdInfo,
  MemberItem,
  MemberRole,
  MovementItem,
  ObligationItem,
  ObligationKind,
  SafeSummary,
} from "../types/finance";

const HOUSEHOLDS_KEY = "juntos_local_households_v3";
const MEMBERS_KEY = "juntos_local_members_v3";
const MOVEMENTS_KEY = "juntos_local_movements_v3";
const GOALS_KEY = "juntos_local_goals_v3";
const OBLIGATIONS_KEY = "juntos_local_obligations_v3";

export const DEFAULT_CITIES: CityLocation[] = [
  { name: "La Paz", lat: -16.4897, lon: -68.1193 },
  { name: "El Alto", lat: -16.5048, lon: -68.1633 },
];

interface StoredMember {
  _id: string;
  householdId: string;
  name: string;
  role: MemberRole;
  avatarId: string;
  balance: number;
  isPrivate: boolean;
  craving?: CravingItem;
  createdAt: number;
}

function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

function notify() {
  window.dispatchEvent(new CustomEvent("juntos:local-v3-update"));
}

export function createLocalHousehold(params: {
  householdName?: string;
  members: Array<{ name: string; role: MemberRole; avatarId: string }>;
}) {
  const households = readList<HouseholdInfo>(HOUSEHOLDS_KEY);
  const existingCodes = new Set(households.map((h) => h.inviteCode));
  let inviteCode = `JUNTOS-${Math.floor(100 + Math.random() * 900)}`;
  while (existingCodes.has(inviteCode)) {
    inviteCode = `JUNTOS-${Math.floor(100 + Math.random() * 900)}`;
  }

  const now = Date.now();
  const householdId = `hh_${now}_${Math.random().toString(36).slice(2, 6)}`;
  const household: HouseholdInfo = {
    _id: householdId,
    inviteCode,
    name: params.householdName?.trim() || "Nuestro Hogar",
    safeBalance: 0,
    reserveBalance: 0,
    cities: DEFAULT_CITIES,
    createdAt: now,
  };

  const allMembers = readList<StoredMember>(MEMBERS_KEY);
  const createdMembers: StoredMember[] = params.members.map((m, i) => ({
    _id: `mb_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
    householdId,
    name: m.name.trim(),
    role: m.role,
    avatarId: m.avatarId,
    balance: 0,
    isPrivate: m.role === "adult",
    createdAt: now + i,
  }));

  writeList(HOUSEHOLDS_KEY, [...households, household]);
  writeList(MEMBERS_KEY, [...allMembers, ...createdMembers]);
  notify();

  return {
    householdId,
    inviteCode,
    creatorMemberId: createdMembers[0]._id,
    members: createdMembers,
  };
}

export function findLocalHouseholdByCode(inviteCode: string): {
  household: HouseholdInfo;
  members: MemberItem[];
} | null {
  const clean = inviteCode.trim().toUpperCase();
  const household = readList<HouseholdInfo>(HOUSEHOLDS_KEY).find(
    (h) => h.inviteCode === clean
  );
  if (!household) return null;

  const members = readList<StoredMember>(MEMBERS_KEY)
    .filter((m) => m.householdId === household._id)
    .map((m) => ({
      ...m,
      isHidden: false,
      isMe: false,
    }));

  return {
    household: {
      ...household,
      cities: household.cities?.length ? household.cities : DEFAULT_CITIES,
    },
    members,
  };
}

export function getLocalHouseholdState(
  householdId: string,
  viewerMemberId: string
): {
  household: HouseholdInfo;
  members: MemberItem[];
  safeSummary: SafeSummary;
} | null {
  const household = readList<HouseholdInfo>(HOUSEHOLDS_KEY).find(
    (h) => h._id === householdId
  );
  if (!household) return null;

  const members = readList<StoredMember>(MEMBERS_KEY)
    .filter((m) => m.householdId === householdId)
    .map((m) => {
      const isMe = m._id === viewerMemberId;
      const isHidden = m.role === "adult" && m.isPrivate && !isMe;
      return {
        _id: m._id,
        householdId: m.householdId,
        name: m.name,
        role: m.role,
        avatarId: m.avatarId,
        balance: isHidden ? null : m.balance,
        isPrivate: m.isPrivate,
        isHidden,
        isMe,
        craving: m.craving,
      };
    });

  const allMovements = readList<MovementItem>(MOVEMENTS_KEY).filter(
    (m) => m.householdId === householdId
  );

  const now = new Date();
  const curStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();

  let totalIn = 0;
  let totalOut = 0;
  let monthIn = 0;
  let monthOut = 0;
  let prevMonthIn = 0;
  let prevMonthOut = 0;

  for (const mv of allMovements) {
    const isIn = mv.type === "deposit_safe" || mv.type === "return_safe";
    const isOut = mv.type === "withdraw_safe" || mv.type === "to_reserve";
    if (isIn) {
      totalIn += mv.amount;
      if (mv.createdAt >= curStart) monthIn += mv.amount;
      else if (mv.createdAt >= prevStart) prevMonthIn += mv.amount;
    } else if (isOut) {
      totalOut += mv.amount;
      if (mv.createdAt >= curStart) monthOut += mv.amount;
      else if (mv.createdAt >= prevStart) prevMonthOut += mv.amount;
    }
  }

  return {
    household: {
      ...household,
      cities: household.cities?.length ? household.cities : DEFAULT_CITIES,
    },
    members,
    safeSummary: { totalIn, totalOut, monthIn, monthOut, prevMonthIn, prevMonthOut },
  };
}

export function getLocalHouseholdMovements(
  householdId: string,
  viewerMemberId: string
): MovementItem[] {
  const members = readList<StoredMember>(MEMBERS_KEY).filter(
    (m) => m.householdId === householdId
  );
  const privacyById = new Map(members.map((m) => [m._id, m.isPrivate]));

  return readList<MovementItem>(MOVEMENTS_KEY)
    .filter((m) => m.householdId === householdId)
    .filter((m) => {
      if (m.type === "spend_member" && m.actorId !== viewerMemberId) {
        return !(privacyById.get(m.actorId) ?? true);
      }
      return true;
    })
    .slice(0, 40);
}

export function addLocalCity(householdId: string, city: CityLocation) {
  const households = readList<HouseholdInfo>(HOUSEHOLDS_KEY).map((h) => {
    if (h._id !== householdId) return h;
    const current = h.cities?.length ? h.cities : DEFAULT_CITIES;
    if (current.some((c) => c.name.toLowerCase() === city.name.toLowerCase())) {
      return h;
    }
    return { ...h, cities: [...current, city] };
  });
  writeList(HOUSEHOLDS_KEY, households);
  notify();
}

export function addLocalMember(params: {
  householdId: string;
  name: string;
  role: MemberRole;
  avatarId: string;
}) {
  const cleanName = params.name.trim();
  if (!cleanName) throw new Error("Escribe un nombre");
  const members = readList<StoredMember>(MEMBERS_KEY);
  const newMember: StoredMember = {
    _id: `mb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    householdId: params.householdId,
    name: cleanName,
    role: params.role,
    avatarId: params.avatarId,
    balance: 0,
    isPrivate: params.role === "adult",
    createdAt: Date.now(),
  };
  writeList(MEMBERS_KEY, [...members, newMember]);
  notify();
}

export function toggleLocalMemberPrivacy(memberId: string) {
  const members = readList<StoredMember>(MEMBERS_KEY).map((m) =>
    m._id === memberId ? { ...m, isPrivate: !m.isPrivate } : m
  );
  writeList(MEMBERS_KEY, members);
  notify();
}

export function executeLocalHouseholdAction(params: {
  householdId: string;
  actorId: string;
  targetMemberId?: string;
  action: HouseholdAction;
  amount: number;
  note?: string;
}) {
  const { householdId, actorId, targetMemberId, action, amount, note } = params;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("El monto debe ser mayor a 0 Bs");
  }

  const cleanAmount = Math.round(amount * 100) / 100;
  const cleanNote = note?.trim() ? note.trim() : undefined;
  const now = Date.now();

  const households = readList<HouseholdInfo>(HOUSEHOLDS_KEY);
  const members = readList<StoredMember>(MEMBERS_KEY);

  const hhIdx = households.findIndex((h) => h._id === householdId);
  const actorIdx = members.findIndex((m) => m._id === actorId);
  if (hhIdx < 0 || actorIdx < 0) throw new Error("Hogar o miembro no válido");

  const hh = { ...households[hhIdx] };
  const actor = { ...members[actorIdx] };
  let targetName: string | undefined;

  if (action === "deposit_safe") {
    hh.safeBalance += cleanAmount;
  } else if (action === "withdraw_safe") {
    if (hh.safeBalance < cleanAmount) {
      throw new Error("Saldo insuficiente en la Caja Fuerte");
    }
    hh.safeBalance -= cleanAmount;
    actor.balance += cleanAmount;
  } else if (action === "return_safe") {
    if (actor.balance < cleanAmount) {
      throw new Error("Saldo insuficiente en tu bolsillo");
    }
    actor.balance -= cleanAmount;
    hh.safeBalance += cleanAmount;
  } else if (action === "spend_member") {
    if (actor.balance < cleanAmount) {
      throw new Error("Saldo insuficiente en tu bolsillo");
    }
    actor.balance -= cleanAmount;
  } else if (action === "deposit_child" || action === "spend_child") {
    const childIdx = members.findIndex((m) => m._id === targetMemberId);
    if (childIdx < 0) throw new Error("Miembro no encontrado");
    const child = { ...members[childIdx] };
    targetName = child.name;
    if (action === "deposit_child") {
      child.balance += cleanAmount;
    } else {
      if (child.balance < cleanAmount) {
        throw new Error(`Saldo insuficiente en ${child.name}`);
      }
      child.balance -= cleanAmount;
    }
    members[childIdx] = child;
  } else if (action === "to_reserve") {
    if (hh.safeBalance < cleanAmount) {
      throw new Error("Saldo insuficiente en la Caja Fuerte");
    }
    hh.safeBalance -= cleanAmount;
    hh.reserveBalance += cleanAmount;
  } else if (action === "from_reserve") {
    if (hh.reserveBalance < cleanAmount) {
      throw new Error("Saldo insuficiente en Reserva");
    }
    hh.reserveBalance -= cleanAmount;
    hh.safeBalance += cleanAmount;
  }

  households[hhIdx] = hh;
  members[actorIdx] = actor;

  const movement: MovementItem = {
    _id: `mv_${now}_${Math.random().toString(36).slice(2, 6)}`,
    householdId,
    type: action,
    actorId,
    actorName: actor.name,
    targetMemberId,
    targetMemberName: targetName,
    amount: cleanAmount,
    note: cleanNote,
    createdAt: now,
  };

  const movements = [movement, ...readList<MovementItem>(MOVEMENTS_KEY)].slice(
    0,
    100
  );

  writeList(HOUSEHOLDS_KEY, households);
  writeList(MEMBERS_KEY, members);
  writeList(MOVEMENTS_KEY, movements);
  notify();
}

export function getLocalGoals(householdId: string): GoalItem[] {
  return readList<GoalItem>(GOALS_KEY)
    .filter((g) => g.householdId === householdId)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
}

export function createLocalGoal(params: {
  householdId: string;
  title: string;
  description?: string;
  dueDate?: string;
  targetAmount?: number;
  imageDataUrl?: string;
  suggestedById: string;
  suggestedByName: string;
}) {
  const cleanTitle = params.title.trim();
  if (!cleanTitle) throw new Error("Escribe un objetivo o deseo");
  const goal: GoalItem = {
    _id: `gl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    householdId: params.householdId,
    title: cleanTitle,
    description: params.description?.trim() || undefined,
    dueDate: params.dueDate?.trim() || undefined,
    targetAmount:
      params.targetAmount && params.targetAmount > 0
        ? Math.round(params.targetAmount * 100) / 100
        : undefined,
    savedAmount: 0,
    imageDataUrl: params.imageDataUrl,
    suggestedById: params.suggestedById,
    suggestedByName: params.suggestedByName,
    completed: false,
    createdAt: Date.now(),
  };
  writeList(GOALS_KEY, [goal, ...readList<GoalItem>(GOALS_KEY)]);
  notify();
}

export function fulfillLocalGoal(params: {
  goalId: string;
  fulfilledById: string;
  fulfilledByName: string;
}) {
  const goals = readList<GoalItem>(GOALS_KEY).map((g) =>
    g._id === params.goalId
      ? {
          ...g,
          completed: true,
          fulfilledById: params.fulfilledById,
          fulfilledByName: params.fulfilledByName,
        }
      : g
  );
  writeList(GOALS_KEY, goals);
  notify();
}

export function removeLocalGoal(goalId: string) {
  writeList(
    GOALS_KEY,
    readList<GoalItem>(GOALS_KEY).filter((g) => g._id !== goalId)
  );
  notify();
}

export function getLocalObligations(householdId: string): ObligationItem[] {
  return readList<ObligationItem>(OBLIGATIONS_KEY)
    .filter((o) => o.householdId === householdId)
    .sort((a, b) => {
      if (a.settled !== b.settled) return a.settled ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
}

export function createLocalObligation(params: {
  householdId: string;
  kind: ObligationKind;
  title: string;
  amount: number;
  dueDate?: string;
  note?: string;
  createdByName: string;
}) {
  const cleanTitle = params.title.trim();
  if (!cleanTitle) throw new Error("Escribe un concepto");
  if (!Number.isFinite(params.amount) || params.amount <= 0) {
    throw new Error("El monto debe ser mayor a 0 Bs");
  }
  const item: ObligationItem = {
    _id: `ob_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    householdId: params.householdId,
    kind: params.kind,
    title: cleanTitle,
    amount: Math.round(params.amount * 100) / 100,
    dueDate: params.dueDate?.trim() || undefined,
    note: params.note?.trim() || undefined,
    settled: false,
    createdByName: params.createdByName,
    createdAt: Date.now(),
  };
  writeList(OBLIGATIONS_KEY, [item, ...readList<ObligationItem>(OBLIGATIONS_KEY)]);
  notify();
}

export function settleLocalObligation(params: {
  obligationId: string;
  applyToSafe: boolean;
  actorId: string;
}) {
  const list = readList<ObligationItem>(OBLIGATIONS_KEY);
  const item = list.find((o) => o._id === params.obligationId);
  if (!item || item.settled) return;

  if (params.applyToSafe) {
    executeLocalHouseholdAction({
      householdId: item.householdId,
      actorId: params.actorId,
      action: item.kind === "debt" ? "withdraw_safe" : "deposit_safe",
      amount: item.amount,
      note: `${item.kind === "debt" ? "Pago" : "Cobro"}: ${item.title}`,
    });
  }

  writeList(
    OBLIGATIONS_KEY,
    list.map((o) =>
      o._id === params.obligationId ? { ...o, settled: true } : o
    )
  );
  notify();
}

export function removeLocalObligation(obligationId: string) {
  writeList(
    OBLIGATIONS_KEY,
    readList<ObligationItem>(OBLIGATIONS_KEY).filter((o) => o._id !== obligationId)
  );
  notify();
}

export function setLocalCraving(params: {
  memberId: string;
  text: string;
  icon: string;
}) {
  const clean = params.text.trim();
  const members = readList<StoredMember>(MEMBERS_KEY).map((m) =>
    m._id === params.memberId
      ? {
          ...m,
          craving: clean
            ? { text: clean.slice(0, 28), icon: params.icon, createdAt: Date.now() }
            : undefined,
        }
      : m
  );
  writeList(MEMBERS_KEY, members);
  notify();
}

export function fulfillLocalCraving(memberId: string) {
  const members = readList<StoredMember>(MEMBERS_KEY).map((m) =>
    m._id === memberId ? { ...m, craving: undefined } : m
  );
  writeList(MEMBERS_KEY, members);
  notify();
}

export function undoLocalMovement(movementId: string, viewerMemberId: string) {
  const movements = readList<MovementItem>(MOVEMENTS_KEY);
  const mv = movements.find((m) => m._id === movementId);
  if (!mv) return;
  if (mv.type === "spend_member" && mv.actorId !== viewerMemberId) {
    throw new Error("Solo el dueño puede anular su gasto personal");
  }

  const households = readList<HouseholdInfo>(HOUSEHOLDS_KEY);
  const members = readList<StoredMember>(MEMBERS_KEY);
  const hhIdx = households.findIndex((h) => h._id === mv.householdId);
  const actorIdx = members.findIndex((m) => m._id === mv.actorId);
  if (hhIdx < 0 || actorIdx < 0) return;

  const hh = { ...households[hhIdx] };
  const actor = { ...members[actorIdx] };
  const amt = mv.amount;

  if (mv.type === "deposit_safe") {
    hh.safeBalance = Math.max(0, hh.safeBalance - amt);
  } else if (mv.type === "withdraw_safe") {
    hh.safeBalance += amt;
    actor.balance = Math.max(0, actor.balance - amt);
  } else if (mv.type === "return_safe") {
    hh.safeBalance = Math.max(0, hh.safeBalance - amt);
    actor.balance += amt;
  } else if (mv.type === "spend_member") {
    actor.balance += amt;
  } else if (mv.type === "deposit_child" && mv.targetMemberId) {
    const cIdx = members.findIndex((m) => m._id === mv.targetMemberId);
    if (cIdx >= 0) {
      members[cIdx] = {
        ...members[cIdx],
        balance: Math.max(0, members[cIdx].balance - amt),
      };
    }
  } else if (mv.type === "spend_child" && mv.targetMemberId) {
    const cIdx = members.findIndex((m) => m._id === mv.targetMemberId);
    if (cIdx >= 0) {
      members[cIdx] = {
        ...members[cIdx],
        balance: members[cIdx].balance + amt,
      };
    }
  } else if (mv.type === "to_reserve") {
    hh.safeBalance += amt;
    hh.reserveBalance = Math.max(0, hh.reserveBalance - amt);
  } else if (mv.type === "from_reserve") {
    hh.safeBalance = Math.max(0, hh.safeBalance - amt);
    hh.reserveBalance += amt;
  }

  households[hhIdx] = hh;
  members[actorIdx] = actor;

  writeList(HOUSEHOLDS_KEY, households);
  writeList(MEMBERS_KEY, members);
  writeList(
    MOVEMENTS_KEY,
    movements.filter((m) => m._id !== movementId)
  );
  notify();
}
