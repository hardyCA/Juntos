import { useState } from "react";
import { UserPlus, X } from "lucide-react";
import { CharacterMood, MemberItem } from "../types/finance";
import { vibrateSuccess } from "../utils/haptics";
import { CravingModal } from "./CravingModal";
import { PocketsCarousel } from "./PocketsCarousel";

interface FamilyTreeModalProps {
  members: MemberItem[];
  moods: Record<string, CharacterMood>;
  onSelectMember: (member: MemberItem) => void;
  onSetCraving: (memberId: string, text: string, icon: string) => Promise<void>;
  onFulfillCraving: (memberId: string) => Promise<void>;
  onAddMember: () => void;
  onClose: () => void;
}

export function FamilyTreeModal({
  members,
  moods,
  onSelectMember,
  onSetCraving,
  onFulfillCraving,
  onAddMember,
  onClose,
}: FamilyTreeModalProps) {
  const [cravingMember, setCravingMember] = useState<MemberItem | null>(null);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#120d24]/95 px-2 pt-5 pb-6 text-white backdrop-blur-2xl"
      onClick={onClose}
    >
      <div
        className="mx-auto flex h-full w-full max-w-md flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4">
          <div>
            <h3 className="text-base font-bold text-white">Nuestro Árbol</h3>
            <p className="text-[11px] text-white/55">
              Toca tu bolsillo o ✨ para poner antojos
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAddMember}
              className="flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <UserPlus className="h-3.5 w-3.5 text-pink-300" />
              <span>Añadir</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/80"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pt-4">
          <PocketsCarousel
            members={members}
            moods={moods}
            onSelectMember={(m) => {
              onClose();
              onSelectMember(m);
            }}
            onSelectCraving={(m) => setCravingMember(m)}
          />
        </div>
      </div>

      {cravingMember && (
        <CravingModal
          member={cravingMember}
          onSetCraving={async (id, text, icon) => {
            await onSetCraving(id, text, icon);
            vibrateSuccess();
          }}
          onFulfillCraving={async (id) => {
            await onFulfillCraving(id);
            vibrateSuccess();
          }}
          onClose={() => setCravingMember(null)}
        />
      )}
    </div>
  );
}
