import { useCallback, useState } from "react";
import { HouseholdSession } from "../types/finance";

const SESSION_KEY = "juntos_household_session";

function readSession(): HouseholdSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HouseholdSession>;
    if (parsed.householdId && parsed.memberId) {
      return { householdId: parsed.householdId, memberId: parsed.memberId };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function useHouseholdSession() {
  const [session, setSession] = useState<HouseholdSession | null>(() =>
    readSession()
  );

  const saveSession = useCallback((next: HouseholdSession) => {
    setSession(next);
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const clearSession = useCallback(() => {
    setSession(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { session, saveSession, clearSession };
}
