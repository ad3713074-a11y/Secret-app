import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { LyricsResponse, RepeatMode, Track } from '../types/music';
import { musicApi } from '../services/musicApi';
import { offlineStore } from '../services/offlineStore';
import { useLibrary } from './LibraryContext';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isPlayingOffline: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isFullPlayerOpen: boolean;
  isQueueOpen: boolean;

  lyrics: LyricsResponse | null;
  lyricsLoading: boolean;
  activeLyricIndex: number;

  playTrack: (track: Track, list?: Track[]) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;

  addToQueue: (track: Track) => void;
  playTrackNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearUpcomingQueue: () => void;

  openFullPlayer: () => void;
  closeFullPlayer: () => void;
  setQueueOpen: (open: boolean) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { recordPlay, showToast } = useLibrary();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPlayingOffline, setIsPlayingOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [isQueueOpen, setQueueOpen] = useState(false);

  const [lyrics, setLyrics] = useState<LyricsResponse | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  const currentTrack = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  // Create persistent Audio element once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  // Load & play whenever currentTrack changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    let cancelled = false;
    setError(null);
    setIsBuffering(true);
    setCurrentTime(0);
    setDuration(currentTrack.duration || 0);

    const loadAndPlay = async () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }

      // Check real offline IndexedDB audio blob first
      const offlineBlob = await offlineStore.getTrackBlob(currentTrack.id);
      if (cancelled) return;

      if (offlineBlob) {
        const localUrl = URL.createObjectURL(offlineBlob);
        blobUrlRef.current = localUrl;
        audio.src = localUrl;
        setIsPlayingOffline(true);
      } else {
        audio.src = currentTrack.streamUrl;
        setIsPlayingOffline(false);
      }

      audio.load();
      try {
        await audio.play();
        if (!cancelled) {
          setIsPlaying(true);
          setIsBuffering(false);
          recordPlay(currentTrack);
        }
      } catch (err) {
        if (!cancelled) {
          setIsPlaying(false);
          setIsBuffering(false);
          if (err instanceof Error && err.name !== 'AbortError') {
            setError('Playback blocked or stream unavailable. Tap Play to retry.');
          }
        }
      }
    };

    loadAndPlay();

    return () => {
      cancelled = true;
    };
  }, [currentTrack?.id]);

  // Fetch synchronized lyrics whenever currentTrack changes
  useEffect(() => {
    if (!currentTrack) {
      setLyrics(null);
      return;
    }
    const controller = new AbortController();
    setLyricsLoading(true);
    setLyrics(null);

    musicApi
      .getLyrics(currentTrack.title, currentTrack.artist, currentTrack.album, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setLyrics(res);
          setLyricsLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLyrics({
            found: false,
            synced: false,
            lines: [],
            plainLyrics: null,
            source: 'LRCLIB',
            attribution: 'Synchronized lyrics are currently unavailable for this track.',
          });
          setLyricsLoading(false);
        }
      });

    return () => controller.abort();
  }, [currentTrack?.id]);

  const playNext = useCallback(() => {
    if (queue.length === 0) return;

    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
      return;
    }

    if (shuffle && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setCurrentIndex(nextIdx);
      return;
    }

    if (currentIndex + 1 < queue.length) {
      setCurrentIndex(currentIndex + 1);
    } else if (repeatMode === 'all') {
      setCurrentIndex(0);
    } else {
      setIsPlaying(false);
    }
  }, [queue.length, repeatMode, shuffle, currentIndex]);

  const playPrevious = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (repeatMode === 'all') {
      setCurrentIndex(queue.length - 1);
    } else if (audio) {
      audio.currentTime = 0;
    }
  }, [queue.length, currentIndex, repeatMode]);

  // Attach HTMLAudioElement listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      setError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onEnded = () => playNext();
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setError('Unable to stream this track right now. Try skipping to the next track.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [playNext]);

  // Volume & Mute sync
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      setError(null);
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setError('Tap again to start playback.'));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentTrack]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || duration || 0));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  // Real Lock-Screen & Notification Controls via Media Session API
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !currentTrack) {
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.artwork
          ? [
              { src: currentTrack.artworkSmall || currentTrack.artwork, sizes: '150x150', type: 'image/jpeg' },
              { src: currentTrack.artwork, sizes: '512x512', type: 'image/jpeg' },
            ]
          : [],
      });

      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

      navigator.mediaSession.setActionHandler('play', () => togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => togglePlay());
      navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
      navigator.mediaSession.setActionHandler('previoustrack', () => playPrevious());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          seekTo(details.seekTime);
        }
      });
    } catch {
      // Some browsers restrict specific MediaSession handlers
    }
  }, [currentTrack, isPlaying, togglePlay, playNext, playPrevious, seekTo]);

  const playTrack = useCallback((track: Track, list?: Track[]) => {
    if (list && list.length > 0) {
      const idx = list.findIndex((t) => t.id === track.id);
      if (idx >= 0) {
        setQueue(list);
        setCurrentIndex(idx);
      } else {
        setQueue([track, ...list]);
        setCurrentIndex(0);
      }
    } else {
      setQueue((prev) => {
        const existingIdx = prev.findIndex((t) => t.id === track.id);
        if (existingIdx >= 0) {
          setCurrentIndex(existingIdx);
          return prev;
        }
        const nextQueue = [...prev, track];
        setCurrentIndex(nextQueue.length - 1);
        return nextQueue;
      });
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => setIsMuted((m) => !m), []);

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => {
      const next = !s;
      showToast(next ? 'Shuffle enabled' : 'Shuffle disabled');
      return next;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      showToast(
        next === 'off'
          ? 'Repeat off'
          : next === 'all'
            ? 'Repeating queue'
            : 'Repeating current track',
      );
      return next;
    });
  }, [showToast]);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => {
        if (prev.length === 0) {
          setCurrentIndex(0);
          return [track];
        }
        return [...prev, track];
      });
      showToast(`Added "${track.title}" to queue`);
    },
    [showToast],
  );

  const playTrackNext = useCallback(
    (track: Track) => {
      setQueue((prev) => {
        if (prev.length === 0 || currentIndex < 0) {
          setCurrentIndex(0);
          return [track];
        }
        const copy = [...prev];
        copy.splice(currentIndex + 1, 0, track);
        return copy;
      });
      showToast(`"${track.title}" will play next`);
    },
    [currentIndex, showToast],
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      setQueue((prev) => {
        if (index < 0 || index >= prev.length) return prev;
        const copy = prev.filter((_, i) => i !== index);
        if (index < currentIndex) {
          setCurrentIndex((ci) => ci - 1);
        } else if (index === currentIndex) {
          if (copy.length === 0) setCurrentIndex(-1);
          else if (index >= copy.length) setCurrentIndex(copy.length - 1);
        }
        return copy;
      });
    },
    [currentIndex],
  );

  const moveQueueItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      setQueue((prev) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex >= prev.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const copy = [...prev];
        const [item] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, item);
        if (fromIndex === currentIndex) {
          setCurrentIndex(toIndex);
        } else if (fromIndex < currentIndex && toIndex >= currentIndex) {
          setCurrentIndex(currentIndex - 1);
        } else if (fromIndex > currentIndex && toIndex <= currentIndex) {
          setCurrentIndex(currentIndex + 1);
        }
        return copy;
      });
    },
    [currentIndex],
  );

  const clearUpcomingQueue = useCallback(() => {
    setQueue((prev) => {
      if (currentIndex < 0 || currentIndex >= prev.length) return [];
      return [prev[currentIndex]];
    });
    setCurrentIndex((ci) => (ci >= 0 ? 0 : -1));
    showToast('Cleared upcoming queue');
  }, [currentIndex, showToast]);

  const activeLyricIndex = useMemo(() => {
    if (!lyrics?.synced || lyrics.lines.length === 0) return -1;
    let active = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      if (currentTime >= lyrics.lines[i].time - 0.15) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }, [lyrics, currentTime]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      isPlayingOffline,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      isFullPlayerOpen,
      isQueueOpen,
      lyrics,
      lyricsLoading,
      activeLyricIndex,
      playTrack,
      togglePlay,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      playTrackNext,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
      openFullPlayer: () => setIsFullPlayerOpen(true),
      closeFullPlayer: () => setIsFullPlayerOpen(false),
      setQueueOpen,
    }),
    [
      currentTrack,
      queue,
      currentIndex,
      isPlaying,
      isBuffering,
      isPlayingOffline,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      shuffle,
      repeatMode,
      isFullPlayerOpen,
      isQueueOpen,
      lyrics,
      lyricsLoading,
      activeLyricIndex,
      playTrack,
      togglePlay,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      addToQueue,
      playTrackNext,
      removeFromQueue,
      moveQueueItem,
      clearUpcomingQueue,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
