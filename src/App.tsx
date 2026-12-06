import {useCallback, useEffect, useRef, useState} from 'react';
import {User, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import {AdminDashboard} from './components/AdminDashboard';
import {CharacterDetailView} from './components/CharacterDetailView';
import {ErrorBoundary} from './components/ErrorBoundary';
import {Header} from './components/Header';
import {HomeView} from './components/HomeView';
import {LeftUtilityDock} from './components/LeftUtilityDock';
import {MoonlightAmbience} from './components/MoonlightAmbience';
import {MoonLoadingScreen} from './components/MoonLoadingScreen';
import {MusicPlayerBar} from './components/MusicPlayerBar';
import {OfflineIndicator} from './components/PWAInstallButton';
import {ProfileModal} from './components/ProfileModal';
import {loadEffectsPrefs, saveEffectsPrefs} from './lib/effectsPrefs';
import {auth, googleProvider, verifyAdminAccess} from './lib/firebase';
import {
  incrementCharacterStat,
  subscribeAdminNotifications,
  subscribeCharacterStats,
  subscribeCharacters,
  subscribeSongs,
  subscribeUserCharacterLikes,
  syncUserProfilesOnLogin,
  toggleCharacterLike,
} from './lib/firestoreService';
import {
  AdminNotification,
  Character,
  CharacterStats,
  EffectsPreferences,
  Song,
  UserPublicProfile,
} from './types';

function parseRouteFromLocation(): {view: 'home' | 'detail' | 'admin'; characterId: string | null} {
  const path = window.location.pathname;
  if (path.startsWith('/character/')) {
    const id = decodeURIComponent(path.replace('/character/', '').split('/')[0] || '');
    if (id) return {view: 'detail', characterId: id};
  }
  if (path === '/admin') {
    return {view: 'admin', characterId: null};
  }
  return {view: 'home', characterId: null};
}

export default function App() {
  const [initialLoading, setInitialLoading] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('moon-theme') === 'dark';
  });

  const [route, setRoute] = useState(parseRouteFromLocation);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [characters, setCharacters] = useState<Character[]>([]);
  const [charactersLoading, setCharactersLoading] = useState(true);
  const [statsMap, setStatsMap] = useState<Record<string, CharacterStats>>({});
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [likingIds, setLikingIds] = useState<Set<string>>(() => new Set());
  const [effectsPrefs, setEffectsPrefs] = useState<EffectsPreferences>(loadEffectsPrefs);
  const [songs, setSongs] = useState<Song[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [requestedSongId, setRequestedSongId] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState('');
  const lastTrackedCardClickIdRef = useRef<string | null>(null);

  // Entrance moonlit loading effect
  useEffect(() => {
    const timer = window.setTimeout(() => setInitialLoading(false), 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync light/dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('moon-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Firebase Auth & Server-Verified Admin check
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setNotifications([]);
        return;
      }

      setAuthNotice('');
      try {
        const [adminOk, userProf] = await Promise.all([
          verifyAdminAccess(),
          syncUserProfilesOnLogin(nextUser),
        ]);
        setIsAdmin(adminOk);
        setProfile(userProf);
      } catch (err) {
        console.error('Auth sync error:', err);
      }
    });
    return unsub;
  }, []);

  // Subscribe to characters from Firestore (real-time cross-device sync)
  useEffect(() => {
    setCharactersLoading(true);
    const unsub = subscribeCharacters(
      (list) => {
        setCharacters(list);
        setCharactersLoading(false);
      },
      (err) => {
        console.error(err);
        setCharactersLoading(false);
      },
    );
    return unsub;
  }, []);

  // Subscribe to character view, chat & like counters from Firestore
  useEffect(() => {
    const unsub = subscribeCharacterStats(
      (map) => setStatsMap(map),
      (err) => console.error(err),
    );
    return unsub;
  }, []);

  // Subscribe to signed-in user's own liked character IDs
  useEffect(() => {
    if (!user) {
      setLikedIds(new Set());
      return;
    }
    const unsub = subscribeUserCharacterLikes(
      user.uid,
      (nextSet) => setLikedIds(nextSet),
      (err) => console.error(err),
    );
    return unsub;
  }, [user]);

  // Subscribe to songs playlist from Firestore
  useEffect(() => {
    const unsub = subscribeSongs(
      isAdmin,
      (list) => setSongs(list),
      (err) => console.error(err),
    );
    return unsub;
  }, [isAdmin]);

  // Subscribe to Admin comment notifications when verified Admin is signed in
  useEffect(() => {
    if (!isAdmin) {
      setNotifications([]);
      return;
    }
    const unsub = subscribeAdminNotifications(
      (list) => setNotifications(list),
      (err) => console.error(err),
    );
    return unsub;
  }, [isAdmin]);

  const navigateHome = useCallback(() => {
    window.history.pushState({}, '', '/');
    setRoute({view: 'home', characterId: null});
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const navigateToCharacter = useCallback(
    (id: string) => {
      const isAlreadyViewing = route.view === 'detail' && route.characterId === id;
      lastTrackedCardClickIdRef.current = isAlreadyViewing ? null : id;
      void incrementCharacterStat(id, 'viewCount');
      if (!isAlreadyViewing) {
        window.history.pushState({}, '', `/character/${encodeURIComponent(id)}`);
        setRoute({view: 'detail', characterId: id});
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [route.view, route.characterId],
  );

  const handleTrackDetailView = useCallback((id: string) => {
    if (lastTrackedCardClickIdRef.current === id) {
      lastTrackedCardClickIdRef.current = null;
      return;
    }
    void incrementCharacterStat(id, 'viewCount');
  }, []);

  const handleTrackChat = useCallback((id: string) => {
    void incrementCharacterStat(id, 'chatCount');
  }, []);

  const handleTrackInteraction = useCallback((id: string) => {
    void incrementCharacterStat(id, 'viewCount');
  }, []);

  const navigateToAdmin = useCallback(() => {
    if (!isAdmin) return;
    window.history.pushState({}, '', '/admin');
    setRoute({view: 'admin', characterId: null});
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, [isAdmin]);

  const handleUpdateEffects = useCallback((next: EffectsPreferences) => {
    setEffectsPrefs(next);
    saveEffectsPrefs(next);
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthNotice('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.');
      }
    }
  }, []);

  const handleToggleLike = useCallback(
    async (characterId: string) => {
      if (!user) {
        setAuthNotice('Vui lòng đăng nhập bằng Google để thả tim hoặc rút tim nhân vật.');
        await handleSignIn();
        return;
      }
      if (likingIds.has(characterId)) return;

      setLikingIds((prev) => {
        const next = new Set(prev);
        next.add(characterId);
        return next;
      });
      try {
        await toggleCharacterLike(characterId, user.uid);
      } catch (err) {
        console.error('Toggle like error:', err);
        setAuthNotice('Không thể cập nhật lượt tim lúc này. Vui lòng thử lại.');
      } finally {
        setLikingIds((prev) => {
          const next = new Set(prev);
          next.delete(characterId);
          return next;
        });
      }
    },
    [user, likingIds, handleSignIn],
  );

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAuthNotice('');
      if (route.view === 'admin') {
        navigateHome();
      }
    } catch (err) {
      console.error('Sign out error:', err);
      setAuthNotice('Không thể đăng xuất lúc này. Vui lòng thử lại.');
    }
  };

  const activeCharacter =
    route.characterId ? characters.find((c) => c.id === route.characterId) || null : null;

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  return (
    <ErrorBoundary>
      <div className="relative min-h-screen flex flex-col bg-[#FFFDF7] dark:bg-[#1E1413] text-[#43302E] dark:text-[#FFFDF7] moonlight-backdrop transition-colors duration-200">
        <MoonlightAmbience effects={effectsPrefs} />
        <MoonLoadingScreen visible={initialLoading} />
        <OfflineIndicator />

        <Header
          currentView={route.view}
          onNavigateHome={navigateHome}
          onNavigateAdmin={navigateToAdmin}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          user={user}
          profile={profile}
          isAdmin={isAdmin}
          unreadNotifications={unreadNotifications}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onOpenProfile={() => setProfileOpen(true)}
        />

        <LeftUtilityDock
          characters={characters}
          statsMap={statsMap}
          effects={effectsPrefs}
          onUpdateEffects={handleUpdateEffects}
          onNavigateToCharacter={navigateToCharacter}
        />

        {authNotice && (
          <div className="relative z-10 max-w-xl mx-auto mt-4 px-4 w-full">
            <div className="rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFF1B8]/70 dark:bg-[#271B1A] px-4 py-2.5 text-xs text-center flex items-center justify-center gap-3">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice('')}
                aria-label="Đóng thông báo"
                className="px-1.5 py-0.5 rounded-md hover:bg-[#43302E]/10 dark:hover:bg-white/10 font-semibold"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <main className="relative z-10 flex-1">
          {route.view === 'admin' && isAdmin && user ? (
            <AdminDashboard
              adminUid={user.uid}
              characters={characters}
              songs={songs}
              notifications={notifications}
              onSelectCharacter={navigateToCharacter}
              onPreviewPlaySong={(songId) => setRequestedSongId(songId)}
            />
          ) : route.view === 'detail' && route.characterId ? (
            <CharacterDetailView
              characterId={route.characterId}
              initialCharacter={activeCharacter}
              stats={statsMap[route.characterId]}
              isLiked={likedIds.has(route.characterId)}
              likePending={likingIds.has(route.characterId)}
              user={user}
              profile={profile}
              isAdmin={isAdmin}
              onBack={navigateHome}
              onSignIn={handleSignIn}
              onToggleLike={handleToggleLike}
              onTrackView={handleTrackDetailView}
              onTrackChat={handleTrackChat}
              onTrackInteraction={handleTrackInteraction}
            />
          ) : (
            <HomeView
              characters={characters}
              statsMap={statsMap}
              likedIds={likedIds}
              likingIds={likingIds}
              effects={effectsPrefs}
              loading={charactersLoading}
              onSelectCharacter={navigateToCharacter}
              onToggleLike={handleToggleLike}
            />
          )}
        </main>

        {user && (
          <ProfileModal
            open={profileOpen}
            user={user}
            profile={profile}
            onClose={() => setProfileOpen(false)}
            onUpdated={(updated) => setProfile(updated)}
            onSignOut={handleSignOut}
          />
        )}

        <MusicPlayerBar
          songs={songs}
          requestedSongId={requestedSongId}
          onClearRequestedSong={() => setRequestedSongId(null)}
        />
      </div>
    </ErrorBoundary>
  );
}
