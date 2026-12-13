import React from 'react';
import { ArrowDown, ArrowUp, Trash2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { Artwork } from './Artwork';

export const QueueDrawer: React.FC = () => {
  const {
    queue,
    currentIndex,
    isQueueOpen,
    setQueueOpen,
    playTrack,
    removeFromQueue,
    moveQueueItem,
    clearUpcomingQueue,
  } = usePlayer();

  if (!isQueueOpen) return null;

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  const upcoming = queue.slice(currentIndex + 1);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/55 backdrop-blur-xs">
      <div className="flex-1" onClick={() => setQueueOpen(false)} />
      <aside className="w-full max-w-sm h-full bg-[#110C1D]/96 backdrop-blur-2xl border-l border-white/[0.1] flex flex-col pb-24 lg:pb-[92px]">
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/[0.07] shrink-0">
          <h2 className="text-base font-bold text-white">Playback Queue</h2>
          <button
            type="button"
            onClick={() => setQueueOpen(false)}
            aria-label="Close queue"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#A99EC2] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {currentTrack && (
            <section>
              <p className="text-xs font-medium text-[#C69EFF] mb-2">Now Playing</p>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#9D5CFF]/15 border border-[#9D5CFF]/30">
                <Artwork
                  src={currentTrack.artworkSmall || currentTrack.artwork}
                  alt={currentTrack.title}
                  className="w-11 h-11"
                  rounded="rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{currentTrack.title}</p>
                  <p className="text-xs text-[#C4BAD9] truncate">{currentTrack.artist}</p>
                </div>
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-[#9C91B5]">
                Next Up ({upcoming.length})
              </p>
              {upcoming.length > 0 && (
                <button
                  type="button"
                  onClick={clearUpcomingQueue}
                  className="text-xs text-rose-300 hover:text-rose-200"
                >
                  Clear
                </button>
              )}
            </div>

            {upcoming.length === 0 ? (
              <p className="text-xs text-[#7E7398] py-4">
                No upcoming tracks queued. Use &ldquo;Add to Queue&rdquo; on any song to line up your session.
              </p>
            ) : (
              <div className="space-y-1">
                {upcoming.map((track, offset) => {
                  const realIndex = currentIndex + 1 + offset;
                  return (
                    <div
                      key={`${track.id}-${realIndex}`}
                      className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/[0.05] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track, queue)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                      >
                        <Artwork
                          src={track.artworkSmall || track.artwork}
                          alt={track.title}
                          className="w-10 h-10"
                          rounded="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{track.title}</p>
                          <p className="text-xs text-[#9C91B5] truncate">{track.artist}</p>
                        </div>
                      </button>

                      <div className="flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={offset === 0}
                          onClick={() => moveQueueItem(realIndex, realIndex - 1)}
                          aria-label="Move up"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8B80A3] hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={realIndex === queue.length - 1}
                          onClick={() => moveQueueItem(realIndex, realIndex + 1)}
                          aria-label="Move down"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8B80A3] hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(realIndex)}
                          aria-label="Remove from queue"
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#8B80A3] hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
