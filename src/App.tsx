import { useCallback, useEffect, useRef, useState } from "react";
import { AmbientEcosystem } from "./components/AmbientEcosystem";
import { FamilyTreeModal } from "./components/FamilyTreeModal";
import { DockSection, FloatingDock } from "./components/FloatingDock";
import { GoalsBoard } from "./components/GoalsBoard";
import { HeroDiagonalCard } from "./components/HeroDiagonalCard";
import { InstallPwaBanner } from "./components/InstallPwaBanner";
import {
  AddMemberModal,
  CodeModal,
  ProfileMenuModal,
} from "./components/HouseholdModals";
import { MovementsGlassList } from "./components/MovementsGlassList";
import { ObligationsBoard } from "./components/ObligationsBoard";
import { OnboardingWizard } from "./components/OnboardingWizard";
import { PocketGameModal } from "./components/PocketGameModal";
import {
  BillsModalContext,
  QuickBillsModal,
} from "./components/QuickBillsModal";
import { SafeSummaryModal } from "./components/SafeSummaryModal";
import { TopBar } from "./components/TopBar";
import { vibrateError, vibrateLight, vibrateSuccess } from "./utils/haptics";
import {
  AmbientOverride,
  useAmbientWeather,
} from "./hooks/useAmbientWeather";
import { useHouseholdData } from "./hooks/useHouseholdData";
import { useHouseholdSession } from "./hooks/useHouseholdSession";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";
import {
  CharacterMood,
  HouseholdAction,
  HouseholdSession,
  MemberItem,
} from "./types/finance";
import { parseVoiceCommand } from "./utils/voiceParser";

function Dashboard({
  session,
  onSwitchSession,
  onLeaveHousehold,
}: {
  session: HouseholdSession;
  onSwitchSession: (next: HouseholdSession) => void;
  onLeaveHousehold: () => void;
}) {
  const {
    household,
    members,
    safeSummary,
    movements,
    goals,
    obligations,
    isLoading,
    isNotFound,
    executeAction,
    togglePrivacy,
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
  } = useHouseholdData(session);

  const [ambientOverride, setAmbientOverride] =
    useState<AmbientOverride>("auto");
  const { activeMode: ambientMode } = useAmbientWeather(ambientOverride);

  const [activeTab, setActiveTab] = useState<
    "objetivos" | "cuentas" | "movimientos"
  >("objetivos");
  const [dockSection, setDockSection] = useState<DockSection>("home");

  const [billsModal, setBillsModal] = useState<BillsModalContext | null>(null);
  const [gameMemberId, setGameMemberId] = useState<string | null>(null);
  const [showFamilyTree, setShowFamilyTree] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);

  const [moods, setMoods] = useState<Record<string, CharacterMood>>({});
  const [toast, setToast] = useState<string | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isNotFound) onLeaveHousehold();
  }, [isNotFound, onLeaveHousehold]);

  const activeMember = members.find((m) => m.isMe);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const triggerMood = useCallback((memberId: string, mood: CharacterMood) => {
    setMoods({ [memberId]: mood });
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => setMoods({}), 2400);
  }, []);

  const handleVoiceTranscript = useCallback(
    async (transcript: string) => {
      const parsed = parseVoiceCommand(transcript, members);
      if (!parsed) {
        vibrateError();
        showToast(`No entendí "${transcript}"`);
        return;
      }
      try {
        await executeAction({
          action: parsed.action,
          amount: parsed.amount,
          note: parsed.note,
          targetMemberId: parsed.targetMember?._id,
        });
        vibrateSuccess();
        triggerMood(parsed.targetMember?._id ?? session.memberId, parsed.mood);
        showToast(parsed.speechReply);
      } catch (err) {
        vibrateError();
        showToast(err instanceof Error ? err.message : "No se pudo completar");
      }
    },
    [executeAction, members, session.memberId, showToast, triggerMood]
  );

  const speech = useSpeechRecognition((text) => {
    void handleVoiceTranscript(text);
  });

  const handleToggleVoice = () => {
    if (speech.isListening) {
      speech.stop();
    } else {
      speech.start();
    }
  };

  const handleSubmitBills = async (
    action: HouseholdAction,
    amount: number,
    note?: string,
    targetMemberId?: string
  ) => {
    await executeAction({ action, amount, note, targetMemberId });
    vibrateSuccess();
    const isSpend = action === "spend_member" || action === "spend_child";
    triggerMood(targetMemberId ?? session.memberId, isSpend ? "spend" : "happy");
    showToast(`Listo · Bs ${amount}`);
  };

  const openSafeModal = () => {
    setBillsModal({
      title: "Caja Fuerte",
      primaryAction: "withdraw_safe",
      primaryLabel: "Sacar a mi bolsillo",
      secondaryAction: "deposit_safe",
      secondaryLabel: "Meter a la Caja",
    });
  };

  const openReserveModal = () => {
    setBillsModal({
      title: "Reserva Intocable",
      primaryAction: "to_reserve",
      primaryLabel: "Guardar en Reserva",
      secondaryAction: "from_reserve",
      secondaryLabel: "Sacar a Caja",
    });
  };

  const handleSelectMember = (member: MemberItem) => {
    if (member.isMe || member.role === "child") {
      setGameMemberId(member._id);
    }
  };

  const gameMember = members.find((m) => m._id === gameMemberId);
  const receivedThisMonth = gameMember
    ? movements
        .filter(
          (mv) =>
            mv.type === "withdraw_safe" && mv.actorId === gameMember._id
        )
        .reduce((acc, mv) => acc + mv.amount, 0)
    : 0;

  if (isLoading || !household) {
    return (
      <div className="bg-night-purple flex h-[100dvh] w-full items-center justify-center text-sm font-medium text-white/70">
        Cargando tu hogar…
      </div>
    );
  }

  return (
    <div className="bg-night-purple relative flex h-[100dvh] w-full flex-col overflow-hidden text-white">
      <AmbientEcosystem mode={ambientMode} />

      <div className="relative mx-auto flex h-full w-full max-w-md flex-col">
        <TopBar
          activeMember={activeMember}
          isListening={speech.isListening}
          onOpenCodeModal={() => setShowCodeModal(true)}
          onToggleVoice={handleToggleVoice}
          onOpenProfileMenu={() => setShowProfileMenu(true)}
        />

        {(toast || speech.error) && (
          <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
            <div className="animate-pop-in rounded-full border border-pink-400/35 bg-[#1a152c]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
              {speech.error ?? toast}
            </div>
          </div>
        )}

        <HeroDiagonalCard
          ambientMode={ambientMode}
          safeBalance={household.safeBalance}
          reserveBalance={household.reserveBalance}
          safeSummary={safeSummary}
          onTapSafeBalance={openSafeModal}
          onTapSummary={() => {
            vibrateLight();
            setShowSummaryModal(true);
          }}
          onTapReserve={openReserveModal}
        />

        {/* Píldoras neón principales alineadas a la derecha debajo del corte diagonal */}
        <div className="relative z-30 mt-0.5 flex items-center justify-end gap-2 px-4">
          {(
            [
              { id: "objetivos", label: "Objetivos" },
              { id: "cuentas", label: "Cuentas" },
              { id: "movimientos", label: "Movimientos" },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                  isActive
                    ? "neon-pill-active text-white"
                    : "border border-white/10 bg-[#171626] text-white/60 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-hidden">
          {activeTab === "objetivos" && (
            <GoalsBoard
              goals={goals}
              members={members}
              activeMemberName={activeMember?.name ?? "Familia"}
              onCreateGoal={createGoal}
              onFulfillGoal={fulfillGoal}
              onRemoveGoal={removeGoal}
            />
          )}

          {activeTab === "cuentas" && (
            <ObligationsBoard
              obligations={obligations}
              activeMemberName={activeMember?.name ?? "Familia"}
              onCreateObligation={createObligation}
              onSettleObligation={settleObligation}
              onRemoveObligation={removeObligation}
            />
          )}

          {activeTab === "movimientos" && (
            <MovementsGlassList
              movements={movements}
              onUndo={async (id) => {
                try {
                  await undoMovement(id);
                  vibrateLight();
                  showToast("Movimiento anulado");
                } catch (err) {
                  vibrateError();
                  showToast(
                    err instanceof Error ? err.message : "No se pudo anular"
                  );
                }
              }}
            />
          )}
        </div>
      </div>

      <FloatingDock
        activeSection={dockSection}
        isListening={speech.isListening}
        onSelectHome={() => {
          setDockSection("home");
          setActiveTab("objetivos");
        }}
        onToggleVoice={handleToggleVoice}
        onOpenReserve={() => {
          setDockSection("reserve");
          openReserveModal();
        }}
        onOpenFamily={() => {
          setDockSection("family");
          setShowFamilyTree(true);
        }}
      />

      {showFamilyTree && (
        <FamilyTreeModal
          members={members}
          moods={moods}
          onSelectMember={handleSelectMember}
          onSetCraving={setCraving}
          onFulfillCraving={fulfillCraving}
          onAddMember={() => {
            setShowFamilyTree(false);
            setShowAddMember(true);
          }}
          onClose={() => {
            setShowFamilyTree(false);
            setDockSection("home");
          }}
        />
      )}

      {showSummaryModal && (
        <SafeSummaryModal
          summary={safeSummary}
          safeBalance={household.safeBalance}
          onClose={() => setShowSummaryModal(false)}
        />
      )}

      {gameMember && (
        <PocketGameModal
          member={gameMember}
          receivedThisMonth={receivedThisMonth}
          onTogglePrivacy={(id) => void togglePrivacy(id)}
          onExecute={handleSubmitBills}
          onOpenCustom={() => {
            const target = gameMember;
            setGameMemberId(null);
            if (target.isMe) {
              setBillsModal({
                title: `Bolsillo de ${target.name}`,
                primaryAction: "return_safe",
                primaryLabel: "Devolver a Caja",
                secondaryAction: "spend_member",
                secondaryLabel: "Gastar",
                targetMember: target,
                showPrivacyToggle: target.role === "adult",
              });
            } else {
              setBillsModal({
                title: `Alcancía de ${target.name}`,
                primaryAction: "deposit_child",
                primaryLabel: "Meter plata",
                secondaryAction: "spend_child",
                secondaryLabel: "Gastar",
                targetMember: target,
              });
            }
          }}
          onClose={() => setGameMemberId(null)}
        />
      )}

      {billsModal && (
        <QuickBillsModal
          context={billsModal}
          onTogglePrivacy={(id) => void togglePrivacy(id)}
          onClose={() => {
            setBillsModal(null);
            setDockSection("home");
          }}
          onSubmit={handleSubmitBills}
        />
      )}

      {showCodeModal && (
        <CodeModal
          household={household}
          onClose={() => setShowCodeModal(false)}
        />
      )}

      {showProfileMenu && (
        <ProfileMenuModal
          members={members}
          activeMember={activeMember}
          inviteCode={household.inviteCode}
          ambientOverride={ambientOverride}
          onChangeAmbient={setAmbientOverride}
          onSwitchMember={(memberId) =>
            onSwitchSession({ householdId: household._id, memberId })
          }
          onTogglePrivacy={(id) => void togglePrivacy(id)}
          onOpenAddMember={() => {
            setShowProfileMenu(false);
            setShowAddMember(true);
          }}
          onLeaveHousehold={onLeaveHousehold}
          onClose={() => {
            setShowProfileMenu(false);
            setDockSection("home");
          }}
        />
      )}

      {showAddMember && (
        <AddMemberModal
          onAddMember={addMember}
          onClose={() => setShowAddMember(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  const { session, saveSession, clearSession } = useHouseholdSession();

  return (
    <>
      <InstallPwaBanner />
      {!session ? (
        <OnboardingWizard onComplete={saveSession} />
      ) : (
        <Dashboard
          session={session}
          onSwitchSession={saveSession}
          onLeaveHousehold={clearSession}
        />
      )}
    </>
  );
}
