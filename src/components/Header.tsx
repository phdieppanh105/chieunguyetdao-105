import React, {useState} from 'react';
import {User} from 'firebase/auth';
import {LogIn, LogOut, Menu, Moon, ShieldCheck, Sun, User as UserIcon, X} from 'lucide-react';
import {UserPublicProfile} from '../types';
import {LazyMediaImage} from './LazyMediaImage';
import {PWAInstallButton} from './PWAInstallButton';

interface HeaderProps {
  currentView: 'home' | 'detail' | 'admin';
  onNavigateHome: () => void;
  onNavigateAdmin: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  user: User | null;
  profile: UserPublicProfile | null;
  isAdmin: boolean;
  unreadNotifications: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigateHome,
  onNavigateAdmin,
  darkMode,
  onToggleTheme,
  user,
  profile,
  isAdmin,
  unreadNotifications,
  onSignIn,
  onSignOut,
  onOpenProfile,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const displayName =
    profile?.nickname?.trim() || profile?.googleDisplayName || user?.displayName || 'Tài khoản';

  return (
    <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7]/85 dark:bg-[#1E1413]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigateHome();
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#43302E] dark:text-[#FFFDF7] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
        >
          CHIÊU NGUYỆT DAO
        </button>

        {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#43302E]/75 dark:text-[#FFFDF7]/80">
          <button
            type="button"
            onClick={onNavigateHome}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentView === 'home'
                ? 'border-[#43302E] dark:border-[#FFF1B8] text-[#43302E] dark:text-[#FFF1B8]'
                : 'border-transparent hover:text-[#43302E] dark:hover:text-[#FFFDF7]'
            }`}
          >
            Trang chủ
          </button>

          {user && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-[#43302E] dark:hover:text-[#FFFDF7] transition-colors"
            >
              Hồ sơ
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onNavigateAdmin}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                currentView === 'admin'
                  ? 'border-[#43302E] dark:border-[#FFF1B8] text-[#43302E] dark:text-[#FFF1B8]'
                  : 'border-transparent hover:text-[#43302E] dark:hover:text-[#FFFDF7]'
              }`}
            >
              <span>Quản trị viên</span>
              {unreadNotifications > 0 && (
                <span className="tabular-nums text-xs font-semibold px-1.5 py-0.5 rounded-md bg-[#FFF1B8] text-[#43302E]">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Primary Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            title={darkMode ? 'Chế độ sáng' : 'Chế độ tối'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenProfile}
                className="inline-flex items-center gap-2 min-h-[40px] pl-1.5 pr-3 py-1 rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 hover:bg-[#C1DBE8]/25 dark:hover:bg-[#C1DBE8]/10 transition-colors max-w-[180px]"
              >
                {profile?.avatarMediaId ? (
                  <LazyMediaImage
                    mediaId={profile.avatarMediaId}
                    alt={displayName}
                    eager
                    className="w-7 h-7 rounded-lg shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-[#C1DBE8]/55 dark:bg-[#C1DBE8]/20 flex items-center justify-center text-xs font-semibold text-[#43302E] dark:text-[#FFFDF7] shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium truncate text-[#43302E] dark:text-[#FFFDF7]">
                  {displayName}
                </span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:bg-[#43302E]/10 dark:hover:bg-white/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập / Đăng ký</span>
            </button>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu"
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#43302E]/10 dark:hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7] dark:bg-[#1E1413] px-4 py-4 space-y-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateHome();
            }}
            className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#C1DBE8]/25 dark:hover:bg-[#C1DBE8]/10 flex items-center justify-between"
          >
            <span>Trang chủ</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateAdmin();
              }}
              className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/25 dark:hover:bg-[#C1DBE8]/10 flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                Quản trị viên
              </span>
              {unreadNotifications > 0 && (
                <span className="tabular-nums text-xs font-semibold px-2 py-0.5 rounded-md bg-[#FFF1B8] text-[#43302E]">
                  {unreadNotifications}
                </span>
              )}
            </button>
          )}

          {user ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenProfile();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#C1DBE8]/25 dark:hover:bg-[#C1DBE8]/10 flex items-center gap-2"
              >
                <UserIcon className="w-4 h-4" />
                <span>Hồ sơ ({displayName})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOut();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:bg-[#43302E]/10 dark:hover:bg-white/10 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSignIn();
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập / Đăng ký với Google</span>
            </button>
          )}

          <div className="pt-1 sm:hidden">
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
