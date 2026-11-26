import React, { useState } from 'react';
import { Check, Copy, UserMinus, UserPlus, Users, X } from 'lucide-react';
import type { FriendEntry } from '../game/types';

interface SquadLobbyModalProps {
  leaderName: string;
  leaderCallsign: string;
  friends: FriendEntry[];
  roomCode: string;
  onToggleSquadInvite: (id: string) => void;
  onAddFriend: (callsign: string) => void;
  onGenerateRoomCode: () => void;
  onClose: () => void;
}

export const SquadLobbyModal: React.FC<SquadLobbyModalProps> = ({
  leaderName,
  leaderCallsign,
  friends,
  roomCode,
  onToggleSquadInvite,
  onAddFriend,
  onGenerateRoomCode,
  onClose,
}) => {
  const [newCallsign, setNewCallsign] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const squadMembers = friends.filter((f) => f.inSquad);
  const squadFull = squadMembers.length >= 3;

  const handleSubmitFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCallsign.trim();
    if (trimmed.length < 3) {
      setFormError('Enter a callsign of at least 3 characters.');
      return;
    }
    if (friends.some((f) => f.callsign.toLowerCase() === trimmed.toLowerCase())) {
      setFormError('Operator is already on your friends roster.');
      return;
    }
    setFormError(null);
    onAddFriend(trimmed);
    setNewCallsign('');
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090D]/82 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Online Friends and Private Squad Lobby"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#111720] border border-[#D8C7AE]/24 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D8C7AE]/15 bg-[#0D131B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2EFE9] tracking-wide">
              Squad Formation & Friends Lobby
            </h2>
            <p className="text-xs text-[#A8A196]">
              Invited squadmates deploy directly alongside you in Team Arena & Zone Control
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Squad Lobby"
            className="w-9 h-9 rounded-lg bg-[#1A2330] hover:bg-[#243042] text-[#F2EFE9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tac-scroll p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Active 4-Operator Squad & Private Room Code */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-display font-bold text-[#E87A24] uppercase">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Active Squad ({1 + squadMembers.length}/4)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tabular text-xs px-2.5 py-1 rounded bg-[#0D131B] border border-[#D8C7AE]/20 text-[#F2EFE9]">
                  ROOM: {roomCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy Room Code"
                  className="p-1.5 rounded bg-[#161E29] hover:bg-[#1E2A3A] text-[#D8C7AE] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#2B9E6B]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onGenerateRoomCode}
                  className="px-2 py-1 rounded bg-[#161E29] hover:bg-[#1E2A3A] text-[11px] text-[#D8C7AE] cursor-pointer"
                >
                  New
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {/* Slot 1: Player Leader */}
              <div className="p-3.5 rounded-lg bg-[#1A2433] border border-[#E87A24]/50 flex items-center justify-between">
                <div>
                  <div className="font-display text-sm font-bold text-[#F2EFE9]">{leaderName} (You)</div>
                  <div className="text-xs text-[#C6B9A5]">{leaderCallsign} · Squad Leader</div>
                </div>
                <span className="text-xs font-semibold text-[#2B9E6B]">Ready</span>
              </div>

              {/* Slots 2-4: Invited Friends */}
              {[0, 1, 2].map((slotIdx) => {
                const member = squadMembers[slotIdx];
                if (!member) {
                  return (
                    <div
                      key={slotIdx}
                      className="p-3.5 rounded-lg bg-[#0D131B]/70 border border-dashed border-[#D8C7AE]/18 flex items-center justify-between text-xs text-[#8A8479]"
                    >
                      <span>Open Tactical Slot #{slotIdx + 2}</span>
                      <span>Invite from Friends</span>
                    </div>
                  );
                }
                return (
                  <div
                    key={member.id}
                    className="p-3.5 rounded-lg bg-[#161E29] border border-[#2B9E6B]/40 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-display text-sm font-bold text-[#F2EFE9]">{member.callsign}</div>
                      <div className="text-xs text-[#A8A196]">
                        {member.rank} · {member.role} · {member.region}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSquadInvite(member.id)}
                      aria-label={`Remove ${member.callsign} from squad`}
                      className="px-2.5 py-1.5 rounded bg-[#1F2937] hover:bg-[#D9463E]/25 text-[#D8C7AE] hover:text-[#EF4444] text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Friends Roster & Add Friend Form */}
          <div className="flex flex-col gap-4">
            <form onSubmit={handleSubmitFriend} className="space-y-1.5">
              <label htmlFor="add-friend-input" className="block text-xs font-semibold text-[#D8C7AE]">
                Add Operator by Callsign
              </label>
              <div className="flex gap-2">
                <input
                  id="add-friend-input"
                  type="text"
                  value={newCallsign}
                  onChange={(e) => setNewCallsign(e.target.value)}
                  placeholder="e.g. Arjun-07"
                  className="flex-1 h-10 px-3 rounded-lg bg-[#0D131B] border border-[#D8C7AE]/20 text-sm text-[#F2EFE9] placeholder-[#6F6A61] focus:outline-none focus:border-[#E87A24]"
                />
                <button
                  type="submit"
                  className="px-4 h-10 rounded-lg bg-[#E87A24] hover:bg-[#F18936] text-[#0B0F14] font-display font-bold text-xs uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  Add Friend
                </button>
              </div>
              {formError && <p className="text-xs text-[#EF4444]">{formError}</p>}
            </form>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#D8C7AE]">Online Roster ({friends.length})</div>
              {friends.map((f) => (
                <div
                  key={f.id}
                  className="p-3 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-[#F2EFE9] truncate">
                      {f.callsign}
                    </div>
                    <div className="text-[11px] text-[#A8A196]">
                      {f.role} · {f.region} ·{' '}
                      <span
                        className={
                          f.status === 'online'
                            ? 'text-[#2B9E6B]'
                            : f.status === 'in-match'
                              ? 'text-[#F2B84B]'
                              : 'text-[#8A8479]'
                        }
                      >
                        {f.status === 'online' ? 'Online' : f.status === 'in-match' ? 'In Match' : 'Away'}
                      </span>
                    </div>
                  </div>

                  {f.inSquad ? (
                    <span className="text-xs font-semibold text-[#2B9E6B] whitespace-nowrap">In Squad</span>
                  ) : (
                    <button
                      type="button"
                      disabled={f.status !== 'online' || squadFull}
                      onClick={() => onToggleSquadInvite(f.id)}
                      aria-label={`Invite ${f.callsign} to squad`}
                      className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                        f.status !== 'online' || squadFull
                          ? 'bg-[#111720] text-[#6F6A61] cursor-not-allowed'
                          : 'bg-[#1D2A3A] hover:bg-[#E87A24] hover:text-[#0B0F14] text-[#F2EFE9]'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Invite</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
