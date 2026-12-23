import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { NavTab } from '../types/skillswap';

interface TopBarProps {
  activeTab: NavTab;
  userLabel: string;
  userFullName: string;
  userEmail: string;
  userPhotoURL?: string;
  onSelectTab: (tab: NavTab) => void;
  onOpenOfferModal: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'matches', label: 'Peer Matches' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'ai', label: 'AI Studio' },
];

export function TopBar({
  activeTab,
  userLabel,
  userFullName,
  userEmail,
  userPhotoURL,
  onSelectTab,
  onOpenOfferModal,
  onSignOut,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = (userLabel || 'S').slice(0, 1).toUpperCase();
  const isProfileActive = activeTab === 'arena';

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('discover')}
          className="font-display text-[22px] font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          SkillSwap
        </button>

        {/* Zone 2: Clean single-line center navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0F766E]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute left-0 right-0 -bottom-[2px] h-[2px] bg-[#0F766E]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Offer action + User Profile anchored at the far top-right corner */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenOfferModal}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            Offer a Skill
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('arena')}
            title={`${userFullName} (${userEmail}) — Open Profile`}
            aria-label={`Open profile for ${userFullName}`}
            className={`hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] max-w-[170px] ${
              isProfileActive
                ? 'bg-[#E7F6F3] border-[#0F766E] text-[#0F766E]'
                : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:border-[#0F766E]/60 hover:bg-[#F8F9FB]'
            }`}
          >
            <span className="w-7 h-7 rounded-full overflow-hidden bg-[#E7F6F3] text-[#0F766E] border border-[#0F766E]/20 flex items-center justify-center text-[12px] font-semibold shrink-0">
              {userPhotoURL && !avatarFailed ? (
                <img
                  src={userPhotoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </span>
            <span className="text-[13px] font-semibold truncate">{userLabel}</span>
          </button>

          {/* Compact mobile profile avatar right at top-right beside menu toggle */}
          <button
            type="button"
            onClick={() => handleNavClick('arena')}
            aria-label={`Open profile for ${userFullName}`}
            className={`sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-full overflow-hidden border transition-colors cursor-pointer shrink-0 ${
              isProfileActive ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20' : 'border-[#E2E8F0]'
            }`}
          >
            {userPhotoURL && !avatarFailed ? (
              <img
                src={userPhotoURL}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="w-full h-full bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center text-[12px] font-semibold">
                {initials}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-[#0F172A] hover:bg-[#F1F4F7] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet with logged-in user identity */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-white px-5 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('arena')}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#F5F7F8] border border-[#E2E8F0] text-left cursor-pointer"
          >
            <span className="w-9 h-9 rounded-full overflow-hidden bg-[#E7F6F3] text-[#0F766E] flex items-center justify-center text-[13px] font-semibold shrink-0">
              {userPhotoURL && !avatarFailed ? (
                <img
                  src={userPhotoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold text-[#0B1921] truncate">
                {userFullName}
              </span>
              <span className="block text-[12px] text-[#64748B] truncate">{userEmail}</span>
            </span>
          </button>

          <div className="space-y-1 pt-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-md text-[15px] font-medium transition-colors cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'bg-[#ECFDF5] text-[#0F766E]'
                      : 'text-[#475569] hover:bg-[#F8F9FB] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="pt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenOfferModal();
              }}
              className="py-2.5 px-3 text-[13.5px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors min-h-[44px] cursor-pointer"
            >
              Offer a Skill
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-[13.5px] font-semibold text-[#991B1B] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-md transition-colors min-h-[44px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
