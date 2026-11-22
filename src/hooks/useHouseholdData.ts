import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  CityLocation,
  GoalItem,
  HouseholdAction,
  HouseholdInfo,
  HouseholdSession,
  MemberItem,
  MemberRole,
  MovementItem,
  ObligationItem,
  ObligationKind,
  SafeSummary,
} from "../types/finance";
import {
  addLocalCity,
  addLocalMember,
  createLocalGoal,
  createLocalHousehold,
  createLocalObligation,
  executeLocalHouseholdAction,
  findLocalHouseholdByCode,
  fulfillLocalCraving,
  fulfillLocalGoal,
  getLocalGoals,
  getLocalHouseholdMovements,
  getLocalHouseholdState,
  getLocalObligations,
  removeLocalGoal,
  removeLocalObligation,
  setLocalCraving,
  settleLocalObligation,
  toggleLocalMemberPrivacy,
  undoLocalMovement,
} from "../utils/localHouseholdStore";

export const hasConvexUrl = Boolean(import.meta.env.VITE_CONVEX_URL);

function useConvexHouseholdData(session: HouseholdSession) {
  const state = useQuery(anyApi.households.getState, {
    householdId: session.householdId,
    viewerMemberId: session.memberId,
  }) as
    | {
        household: HouseholdInfo;
        members: MemberItem[];
        safeSummary: SafeSummary;
      }
    | null
    | undefined;

  const movements = useQuery(anyApi.movements.listForHousehold, {
    householdId: session.householdId,
    viewerMemberId: session.memberId,
    limit: 40,
  }) as MovementItem[] | undefined;

  const goals = useQuery(anyApi.goals.listForHousehold, {
    householdId: session.householdId,
  }) as GoalItem[] | undefined;

  const obligations = useQuery(anyApi.obligations.listForHousehold, {
    householdId: session.householdId,
  }) as ObligationItem[] | undefined;

  const executeMutation = useMutation(anyApi.households.executeAction);
  const togglePrivacyMutation = useMutation(
    anyApi.households.toggleMemberPrivacy
  );
  const addCityMutation = useMutation(anyApi.households.addCity);
  const addMemberMutation = useMutation(anyApi.households.addMember);

  const createGoalMutation = useMutation(anyApi.goals.createGoal);
  const fulfillGoalMutation = useMutation(anyApi.goals.fulfillGoal);
  const removeGoalMutation = useMutation(anyApi.goals.removeGoal);

  const createObligationMutation = useMutation(
    anyApi.obligations.createObligation
  );
  const settleObligationMutation = useMutation(
    anyApi.obligations.settleObligation
  );
  const removeObligationMutation = useMutation(
    anyApi.obligations.removeObligation
  );
  const undoMovementMutation = useMutation(anyApi.movements.undoMovement);
  const setCravingMutation = useMutation(anyApi.households.setCraving);
  const fulfillCravingMutation = useMutation(anyApi.households.fulfillCraving);

  const executeAction = useCallback(
    async (params: {
      action: HouseholdAction;
      amount: number;
      targetMemberId?: string;
      note?: string;
    }) => {
      await executeMutation({
        householdId: session.householdId,
        actorId: session.memberId,
        ...params,
      });
    },
    [executeMutation, session.householdId, session.memberId]
  );

  const togglePrivacy = useCallback(
    async (memberId: string) => {
      await togglePrivacyMutation({ memberId });
    },
    [togglePrivacyMutation]
  );

  const addCity = useCallback(
    async (city: CityLocation) => {
      await addCityMutation({ householdId: session.householdId, city });
    },
    [addCityMutation, session.householdId]
  );

  const addMember = useCallback(
    async (params: { name: string; role: MemberRole; avatarId: string }) => {
      await addMemberMutation({ householdId: session.householdId, ...params });
    },
    [addMemberMutation, session.householdId]
  );

  const createGoal = useCallback(
    async (params: {
      title: string;
      description?: string;
      dueDate?: string;
      targetAmount?: number;
      imageDataUrl?: string;
      suggestedByName: string;
    }) => {
      await createGoalMutation({
        householdId: session.householdId,
        suggestedById: session.memberId,
        ...params,
      });
    },
    [createGoalMutation, session.householdId, session.memberId]
  );

  const fulfillGoal = useCallback(
    async (goalId: string, fulfilledByName: string) => {
      await fulfillGoalMutation({
        goalId,
        fulfilledById: session.memberId,
        fulfilledByName,
      });
    },
    [fulfillGoalMutation, session.memberId]
  );

  const removeGoal = useCallback(
    async (goalId: string) => {
      await removeGoalMutation({ goalId });
    },
    [removeGoalMutation]
  );

  const createObligation = useCallback(
    async (params: {
      kind: ObligationKind;
      title: string;
      amount: number;
      dueDate?: string;
      note?: string;
      createdByName: string;
    }) => {
      await createObligationMutation({
        householdId: session.householdId,
        ...params,
      });
    },
    [createObligationMutation, session.householdId]
  );

  const settleObligation = useCallback(
    async (obligationId: string, applyToSafe: boolean) => {
      await settleObligationMutation({
        obligationId,
        applyToSafe,
        actorId: session.memberId,
      });
    },
    [settleObligationMutation, session.memberId]
  );

  const removeObligation = useCallback(
    async (obligationId: string) => {
      await removeObligationMutation({ obligationId });
    },
    [removeObligationMutation]
  );

  const undoMovement = useCallback(
    async (movementId: string) => {
      await undoMovementMutation({
        movementId,
        viewerMemberId: session.memberId,
      });
    },
    [undoMovementMutation, session.memberId]
  );

  const setCraving = useCallback(
    async (memberId: string, text: string, icon: string) => {
      await setCravingMutation({ memberId, text, icon });
    },
    [setCravingMutation]
  );

  const fulfillCraving = useCallback(
    async (memberId: string) => {
      await fulfillCravingMutation({ memberId });
    },
    [fulfillCravingMutation]
  );

  return {
    household: state?.household ?? null,
    members: state?.members ?? [],
    safeSummary: state?.safeSummary ?? { totalIn: 0, totalOut: 0 },
    movements: movements ?? [],
    goals: goals ?? [],
    obligations: obligations ?? [],
    isLoading: state === undefined,
    isNotFound: state === null,
    isRealtime: true,
    executeAction,
    togglePrivacy,
    addCity,
    addMember,
    createGoal,
    fulfillGoal,
    removeGoal,
    createObligation,
    settleObligation,
    removeObligation,
    undoMovement,
    setCraving,
    fulfillCraving,
  };
}

function useLocalHouseholdData(session: HouseholdSession) {
  const [state, setState] = useState(() =>
    getLocalHouseholdState(session.householdId, session.memberId)
  );
  const [movements, setMovements] = useState(() =>
    getLocalHouseholdMovements(session.householdId, session.memberId)
  );
  const [goals, setGoals] = useState(() => getLocalGoals(session.householdId));
  const [obligations, setObligations] = useState(() =>
    getLocalObligations(session.householdId)
  );

  const refresh = useCallback(() => {
    setState(getLocalHouseholdState(session.householdId, session.memberId));
    setMovements(
      getLocalHouseholdMovements(session.householdId, session.memberId)
    );
    setGoals(getLocalGoals(session.householdId));
    setObligations(getLocalObligations(session.householdId));
  }, [session.householdId, session.memberId]);

  useEffect(() => {
    refresh();
    window.addEventListener("juntos:local-v3-update", refresh);
    return () => window.removeEventListener("juntos:local-v3-update", refresh);
  }, [refresh]);

  const executeAction = useCallback(
    async (params: {
      action: HouseholdAction;
      amount: number;
      targetMemberId?: string;
      note?: string;
    }) => {
      executeLocalHouseholdAction({
        householdId: session.householdId,
        actorId: session.memberId,
        ...params,
      });
    },
    [session.householdId, session.memberId]
  );

  const togglePrivacy = useCallback(async (memberId: string) => {
    toggleLocalMemberPrivacy(memberId);
  }, []);

  const addCity = useCallback(
    async (city: CityLocation) => {
      addLocalCity(session.householdId, city);
    },
    [session.householdId]
  );

  const addMember = useCallback(
    async (params: { name: string; role: MemberRole; avatarId: string }) => {
      addLocalMember({ householdId: session.householdId, ...params });
    },
    [session.householdId]
  );

  const createGoal = useCallback(
    async (params: {
      title: string;
      description?: string;
      dueDate?: string;
      targetAmount?: number;
      imageDataUrl?: string;
      suggestedByName: string;
    }) => {
      createLocalGoal({
        householdId: session.householdId,
        suggestedById: session.memberId,
        ...params,
      });
    },
    [session.householdId, session.memberId]
  );

  const fulfillGoal = useCallback(
    async (goalId: string, fulfilledByName: string) => {
      fulfillLocalGoal({
        goalId,
        fulfilledById: session.memberId,
        fulfilledByName,
      });
    },
    [session.memberId]
  );

  const removeGoal = useCallback(async (goalId: string) => {
    removeLocalGoal(goalId);
  }, []);

  const createObligation = useCallback(
    async (params: {
      kind: ObligationKind;
      title: string;
      amount: number;
      dueDate?: string;
      note?: string;
      createdByName: string;
    }) => {
      createLocalObligation({
        householdId: session.householdId,
        ...params,
      });
    },
    [session.householdId]
  );

  const settleObligation = useCallback(
    async (obligationId: string, applyToSafe: boolean) => {
      settleLocalObligation({
        obligationId,
        applyToSafe,
        actorId: session.memberId,
      });
    },
    [session.memberId]
  );

  const removeObligation = useCallback(async (obligationId: string) => {
    removeLocalObligation(obligationId);
  }, []);

  const undoMovement = useCallback(
    async (movementId: string) => {
      undoLocalMovement(movementId, session.memberId);
    },
    [session.memberId]
  );

  const setCraving = useCallback(
    async (memberId: string, text: string, icon: string) => {
      setLocalCraving({ memberId, text, icon });
    },
    []
  );

  const fulfillCraving = useCallback(async (memberId: string) => {
    fulfillLocalCraving(memberId);
  }, []);

  return {
    household: state?.household ?? null,
    members: state?.members ?? [],
    safeSummary: state?.safeSummary ?? { totalIn: 0, totalOut: 0 },
    movements,
    goals,
    obligations,
    isLoading: false,
    isNotFound: state === null,
    isRealtime: false,
    executeAction,
    togglePrivacy,
    addCity,
    addMember,
    createGoal,
    fulfillGoal,
    removeGoal,
    createObligation,
    settleObligation,
    removeObligation,
    undoMovement,
    setCraving,
    fulfillCraving,
  };
}

export const useHouseholdData = hasConvexUrl
  ? useConvexHouseholdData
  : useLocalHouseholdData;

export function useConvexCreateHousehold() {
  return useMutation(anyApi.households.createHousehold);
}

export function useConvexLookupCode(inviteCode: string) {
  return useQuery(
    anyApi.households.getByInviteCode,
    hasConvexUrl && inviteCode.trim().length >= 4
      ? { inviteCode }
      : "skip"
  ) as { household: HouseholdInfo; members: MemberItem[] } | null | undefined;
}

export function createHouseholdUnified(
  convexCreate:
    | ((args: {
        householdName?: string;
        members: Array<{ name: string; role: MemberRole; avatarId: string }>;
      }) => Promise<{
        householdId: string;
        inviteCode: string;
        creatorMemberId: string;
      }>)
    | null,
  params: {
    householdName?: string;
    members: Array<{ name: string; role: MemberRole; avatarId: string }>;
  }
) {
  if (hasConvexUrl && convexCreate) {
    return convexCreate(params);
  }
  return Promise.resolve(createLocalHousehold(params));
}

export function lookupHouseholdLocal(inviteCode: string) {
  return findLocalHouseholdByCode(inviteCode);
}
