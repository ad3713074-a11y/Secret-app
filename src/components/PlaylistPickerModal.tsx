import React, { useState } from 'react';
import { ListMusic, Plus, X } from 'lucide-react';
import type { Track } from '../types/music';
import { useLibrary } from '../context/LibraryContext';
import { Artwork } from './Artwork';

interface PlaylistPickerModalProps {
  track: Track | null;
  onClose: () => void;
}

export const PlaylistPickerModal: React.FC<PlaylistPickerModalProps> = ({ track, onClose }) => {
  const { playlists, addTrackToPlaylist, createPlaylist } = useLibrary();
  const [newName, setNewName] = useState('');

  if (!track) return null;

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = createPlaylist(newName.trim());
    addTrackToPlaylist(created.id, track);
    setNewName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#130E21] border border-white/[0.1] p-6 shadow-2xl">
        <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-white">Add to Playlist</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#9C91B5] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-white/[0.07]">
          <Artwork src={track.artworkSmall || track.artwork} alt={track.title} className="w-11 h-11" rounded="rounded-lg" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{track.title}</p>
            <p className="text-xs text-[#9C91B5] truncate">{track.artist}</p>
          </div>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1.5 mb-5">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                addTrackToPlaylist(pl.id, track);
                onClose();
              }}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-white/[0.03] hover:bg-[#9D5CFF]/15 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#1F1536] flex items-center justify-center text-[#B47CFF] shrink-0">
                  <ListMusic className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                  <p className="text-xs text-[#8B80A3] font-mono tabular-nums">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              </div>
              <Plus className="w-4 h-4 text-[#B47CFF] shrink-0" />
            </button>
          ))}
        </div>

        <form onSubmit={handleCreateAndAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            maxLength={60}
            className="flex-1 h-11 px-3.5 rounded-xl bg-[#0B0814] border border-white/[0.1] text-sm text-white placeholder:text-[#74698D] focus:outline-none focus:border-[#9D5CFF]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="h-11 px-4 rounded-xl bg-[#9D5CFF] hover:bg-[#AD73FF] disabled:opacity-40 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors"
          >
            Create
          </button>
        </form>
      </div>
    </div>
  );
};
