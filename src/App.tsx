import React, { useState } from 'react';
import {
  Compass,
  Crown,
  Disc3,
  Download,
  Heart,
  Home,
  Library,
  ListMusic,
  Menu,
  Mic2,
  Search,
  User,
  X,
} from 'lucide-react';
import type { AlbumSummary, AppScreen, Track, UserPlaylist } from './types/music';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { HomeScreen } from './screens/HomeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { DownloadsScreen } from './screens/DownloadsScreen';
import { LyricsScreen } from './screens/LyricsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { PremiumScreen } from './screens/PremiumScreen';
import {
  AlbumDetailScreen,
  ArtistDetailScreen,
  PlaylistDetailScreen,
} from './screens/DetailScreens';
import { PlayerBar } from './components/PlayerBar';
import { FullScreenPlayer } from './components/FullScreenPlayer';
import { QueueDrawer } from './components/QueueDrawer';
import { PlaylistPickerModal } from './components/PlaylistPickerModal';

const PRIMARY_NAV: { id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'favorites', label: 'Favorites', icon: Heart },
];

const SECONDARY_NAV: { id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'lyrics', label: 'Lyrics', icon: Mic2 },
  { id: 'premium', label: 'Premium', icon: Crown },
  { id: 'profile', label: 'Profile', icon: User },
];

const SecretMusicShell: React.FC = () => {
  const { playlists, favorites, downloads, toastMessage } = useLibrary();
  const { currentTrack } = usePlayer();

  const [screen, setScreen] = useState<AppScreen>('home');
  const [previousScreen, setPreviousScreen] = useState<AppScreen>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [activeArtist, setActiveArtist] = useState<{ id: string; name: string } | null>(null);
  const [activeAlbum, setActiveAlbum] = useState<AlbumSummary | null>(null);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [pickerTrack, setPickerTrack] = useState<Track | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (next: AppScreen) => {
    if (next !== 'artist' && next !== 'album' && next !== 'playlist') {
      setPreviousScreen(next);
    }
    if (next !== 'explore') {
      setSelectedCategoryId(null);
    }
    setScreen(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectCategory = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setScreen('explore');
    setPreviousScreen('explore');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenArtist = (artistId: string, artistName: string) => {
    if (screen !== 'artist' && screen !== 'album' && screen !== 'playlist') {
      setPreviousScreen(screen);
    }
    setActiveArtist({ id: artistId, name: artistName });
    setScreen('artist');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenAlbum = (album: AlbumSummary) => {
    if (screen !== 'artist' && screen !== 'album' && screen !== 'playlist') {
      setPreviousScreen(screen);
    }
    setActiveAlbum(album);
    setScreen('album');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleOpenPlaylist = (playlist: UserPlaylist) => {
    setPreviousScreen('library');
    setActivePlaylistId(playlist.id);
    setScreen('playlist');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[#07050D] text-[#F4F1FA]">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-20 bg-[#0B0814]/92 backdrop-blur-xl border-r border-white/[0.07] pb-[92px]">
        <div className="px-6 h-20 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9D5CFF] to-[#4C1D95] flex items-center justify-center shadow-lg shadow-[#9D5CFF]/25 shrink-0">
              <Disc3 className="w-5 h-5 text-white" />
            </div>
            <span className="font-[var(--font-display)] text-lg font-bold tracking-tight text-white whitespace-nowrap">
              SECRET MUSIC
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-6" aria-label="Main navigation">
          <div className="space-y-0.5">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#9D5CFF]/18 text-white'
                      : 'text-[#A89EC2] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4.5 h-4.5 ${active ? 'text-[#C69EFF]' : ''}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'favorites' && favorites.length > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[#8B80A3]">
                      {favorites.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-white/[0.06] space-y-0.5">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#9D5CFF]/18 text-white'
                      : 'text-[#A89EC2] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4.5 h-4.5 ${active ? 'text-[#C69EFF]' : ''}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'downloads' && downloads.length > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[#8B80A3]">
                      {downloads.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Playlists Quick List */}
          <div className="pt-4 border-t border-white/[0.06] space-y-1">
            <p className="px-3.5 pb-1 text-xs font-medium text-[#7C7196]">Your Playlists</p>
            {playlists.slice(0, 6).map((pl) => {
              const active = screen === 'playlist' && activePlaylistId === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleOpenPlaylist(pl)}
                  className={`w-full h-10 px-3.5 rounded-xl flex items-center gap-2.5 text-sm transition-colors text-left ${
                    active
                      ? 'bg-[#9D5CFF]/15 text-white font-medium'
                      : 'text-[#9C91B5] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <ListMusic className="w-4 h-4 shrink-0 text-[#8B80A3]" />
                  <span className="truncate">{pl.name}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </aside>

      {/* Mobile Compact Sticky Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-3 bg-[#090612]/88 backdrop-blur-xl border-b border-white/[0.07]">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#9D5CFF] to-[#4C1D95] flex items-center justify-center">
            <Disc3 className="w-4 h-4 text-white" />
          </div>
          <span className="font-[var(--font-display)] text-base font-bold tracking-tight text-white">
            SECRET MUSIC
          </span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => navigate('lyrics')}
            aria-label="Lyrics"
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl ${
              screen === 'lyrics' ? 'text-[#C69EFF]' : 'text-[#A99EC2]'
            }`}
          >
            <Mic2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="More destinations"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#D8CFF0]"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Menu for Downloads, Lyrics, Premium, Profile */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs">
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          <div className="w-72 h-full bg-[#110C1D] border-l border-white/[0.1] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-[var(--font-display)] text-base font-bold text-white">
                SECRET MUSIC
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#A99EC2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full h-12 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium ${
                      active ? 'bg-[#9D5CFF]/20 text-white' : 'text-[#C4BAD9] hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 text-[#C69EFF]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Canvas */}
      <main
        className={`flex-1 lg:pl-64 min-w-0 ${
          currentTrack ? 'pb-40 lg:pb-28' : 'pb-24 lg:pb-12'
        }`}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7">
          {screen === 'home' && (
            <HomeScreen
              onNavigate={navigate}
              onSelectCategory={(id) => handleSelectCategory(id)}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'search' && (
            <SearchScreen
              onSelectCategory={(id) => handleSelectCategory(id)}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onOpenPlaylist={handleOpenPlaylist}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'explore' && (
            <ExploreScreen
              selectedCategoryId={selectedCategoryId}
              onSelectCategory={handleSelectCategory}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'library' && (
            <LibraryScreen
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onOpenPlaylist={handleOpenPlaylist}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'favorites' && (
            <FavoritesScreen
              onNavigate={navigate}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'downloads' && (
            <DownloadsScreen
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
            />
          )}

          {screen === 'lyrics' && <LyricsScreen onNavigate={navigate} />}

          {screen === 'profile' && <ProfileScreen onNavigate={navigate} />}

          {screen === 'premium' && <PremiumScreen />}

          {screen === 'artist' && activeArtist && (
            <ArtistDetailScreen
              artistId={activeArtist.id}
              artistName={activeArtist.name}
              onBack={() => navigate(previousScreen)}
              onOpenAlbum={handleOpenAlbum}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'album' && activeAlbum && (
            <AlbumDetailScreen
              album={activeAlbum}
              onBack={() => navigate(previousScreen)}
              onOpenArtist={handleOpenArtist}
              onAddToPlaylist={setPickerTrack}
            />
          )}

          {screen === 'playlist' && activePlaylistId && (
            <PlaylistDetailScreen
              playlistId={activePlaylistId}
              onBack={() => navigate('library')}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
              onAddToPlaylist={setPickerTrack}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe bg-[#0B0814]/94 backdrop-blur-xl border-t border-white/[0.08] grid grid-cols-5 items-center"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#C69EFF]' : 'text-[#8B80A3]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Persistent Player Bar + Full-Screen Player + Queue + Playlist Picker */}
      <PlayerBar
        onOpenLyrics={() => navigate('lyrics')}
        onOpenArtist={handleOpenArtist}
      />
      <FullScreenPlayer
        onAddToPlaylist={setPickerTrack}
        onOpenArtist={handleOpenArtist}
      />
      <QueueDrawer />
      <PlaylistPickerModal track={pickerTrack} onClose={() => setPickerTrack(null)} />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 lg:bottom-24 lg:top-auto lg:right-6 z-50 px-4 py-2.5 rounded-xl bg-[#1D1433]/95 backdrop-blur-xl border border-[#9D5CFF]/40 text-xs sm:text-sm font-medium text-white shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <LibraryProvider>
      <PlayerProvider>
        <SecretMusicShell />
      </PlayerProvider>
    </LibraryProvider>
  );
}
