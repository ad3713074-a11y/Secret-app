import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  Lock,
  Shield,
  Sliders,
  Trash2,
  User,
} from 'lucide-react';
import type { AppScreen, AudioQuality } from '../types/music';
import { useLibrary } from '../context/LibraryContext';
import { ANDROID_PROJECT_FILES } from '../data/androidProjectKit';

interface ProfileScreenProps {
  onNavigate: (screen: AppScreen) => void;
}

const QUALITY_OPTIONS: { id: AudioQuality; label: string; detail: string }[] = [
  { id: 'low', label: 'Data Saver', detail: '96 kbps · Lowest cellular data usage' },
  { id: 'standard', label: 'Standard', detail: '160 kbps · Balanced daily listening' },
  { id: 'high', label: 'High Quality', detail: '320 kbps · Rich studio detail' },
  { id: 'lossless', label: 'Lossless', detail: 'FLAC / Master · Where supported by source' },
];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onNavigate }) => {
  const {
    profile,
    updateProfile,
    favorites,
    playlists,
    downloads,
    history,
    clearHistory,
    clearAllDownloads,
    showToast,
  } = useLibrary();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [selectedAndroidFile, setSelectedAndroidFile] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || 'Midnight Listener',
      bio: bio.trim(),
    });
    showToast('Profile updated');
  };

  const handleCopyFile = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      showToast('Copied to clipboard');
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      showToast('Copy failed — please select and copy manually');
    }
  };

  const activeFile = ANDROID_PROJECT_FILES[selectedAndroidFile];

  return (
    <div className="space-y-10 pb-8 max-w-5xl">
      {/* Header & Account Summary */}
      <section className="rounded-3xl bg-gradient-to-br from-[#2B1554] via-[#150E26] to-[#0B0714] border border-white/[0.09] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#9D5CFF]/20 border border-[#C69EFF]/35 flex items-center justify-center text-[#D8BEFF] shrink-0">
            <User className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#C69EFF] capitalize">
              {profile.premiumPlan} Member · Local Account
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-0.5">{profile.displayName}</h1>
            <p className="text-xs sm:text-sm text-[#A99EC2] mt-1">
              {favorites.length} likes · {playlists.length} playlists · {downloads.length} offline · {history.length} plays
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('premium')}
          className="h-11 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
        >
          <Crown className="w-4 h-4" />
          <span>Manage Premium</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Identity */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#B47CFF]" />
            <h2 className="text-lg font-semibold text-white">Account Profile</h2>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-xs font-medium text-[#A99EC2]">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              className="w-full h-11 px-3.5 rounded-xl bg-[#090612] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#9D5CFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-bio" className="block text-xs font-medium text-[#A99EC2]">
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={140}
              className="w-full p-3.5 rounded-xl bg-[#090612] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#9D5CFF] resize-none"
            />
          </div>

          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-[#9D5CFF] hover:bg-[#AE74FF] text-sm font-semibold text-white transition-colors"
          >
            Save Profile
          </button>
        </form>

        {/* Audio Quality Settings */}
        <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#B47CFF]" />
            <h2 className="text-lg font-semibold text-white">Audio Quality</h2>
          </div>

          <div className="space-y-2">
            {QUALITY_OPTIONS.map((opt) => {
              const selected = profile.audioQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    updateProfile({ audioQuality: opt.id });
                    showToast(`Audio quality set to ${opt.label}`);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'bg-[#9D5CFF]/15 border-[#9D5CFF]/55 text-white'
                      : 'bg-[#0B0814] border-white/[0.06] text-[#CFC6E4] hover:border-white/[0.14]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="text-xs text-[#9C91B5]">{opt.detail}</p>
                  </div>
                  {selected && <Check className="w-4 h-4 text-[#C69EFF] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Privacy & Storage Controls */}
      <section className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#B47CFF]" />
          <h2 className="text-lg font-semibold text-white">Privacy &amp; Playback Controls</h2>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {[
            {
              key: 'privateSession' as const,
              title: 'Private Session',
              desc: 'Pause recording newly played songs into your listening history.',
              value: profile.privateSession,
            },
            {
              key: 'recordHistory' as const,
              title: 'Listening History',
              desc: 'Keep recently played songs saved locally on this device.',
              value: profile.recordHistory,
            },
            {
              key: 'normalizeVolume' as const,
              title: 'Volume Normalization',
              desc: 'Maintain consistent loudness across independent and catalog streams.',
              value: profile.normalizeVolume,
            },
            {
              key: 'dataSaver' as const,
              title: 'Cellular Data Saver',
              desc: 'Prefer lower bandwidth streams and reduce artwork prefetching.',
              value: profile.dataSaver,
            },
          ].map((setting) => (
            <div key={setting.key} className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">{setting.title}</p>
                <p className="text-xs text-[#9C91B5] mt-0.5">{setting.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={setting.value}
                onClick={() => updateProfile({ [setting.key]: !setting.value })}
                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                  setting.value ? 'bg-[#9D5CFF]' : 'bg-white/[0.12]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform duration-150 ${
                    setting.value ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={clearHistory}
            className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-rose-500/15 hover:text-rose-200 text-xs font-medium text-[#CFC6E4] inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Listening History</span>
          </button>
          <button
            type="button"
            onClick={clearAllDownloads}
            className="h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-rose-500/15 hover:text-rose-200 text-xs font-medium text-[#CFC6E4] inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Clear Offline Audio Cache</span>
          </button>
          <span className="text-xs text-[#8B80A3] inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            All personal preferences stay stored locally on your device.
          </span>
        </div>
      </section>

      {/* Native Android Studio Reference Kit */}
      <section className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-[#B47CFF]" />
            <div>
              <h2 className="text-lg font-semibold text-white">Android Studio Project Kit</h2>
              <p className="text-xs text-[#9C91B5]">
                Kotlin + Jetpack Compose + Media3 ExoPlayer + Firebase &amp; Debug APK build instructions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleCopyFile(activeFile.content, selectedAndroidFile)}
            className="h-10 px-4 rounded-xl bg-white/[0.07] hover:bg-[#9D5CFF] text-xs font-medium text-white inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap transition-colors"
          >
            {copiedIdx === selectedAndroidFile ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedIdx === selectedAndroidFile ? 'Copied' : 'Copy File'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ANDROID_PROJECT_FILES.map((file, idx) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setSelectedAndroidFile(idx)}
              className={`h-9 px-3.5 rounded-xl text-xs font-mono whitespace-nowrap shrink-0 transition-colors ${
                selectedAndroidFile === idx
                  ? 'bg-[#9D5CFF] text-white'
                  : 'bg-[#0B0814] text-[#A99EC2] hover:text-white border border-white/[0.06]'
              }`}
            >
              {file.path.split('/').pop()}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-[#090611] border border-white/[0.08] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center justify-between gap-2 text-xs text-[#9C91B5]">
            <span className="font-mono truncate">{activeFile.path}</span>
            <span className="shrink-0">{activeFile.language}</span>
          </div>
          <pre className="p-4 text-xs font-mono text-[#E2D9F5] overflow-x-auto leading-relaxed max-h-80">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
