import React from 'react';
import { Check, Crown, Download, Headphones, Mic2, Shield, Sparkles } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import type { UserProfile } from '../types/music';

interface PlanCard {
  id: UserProfile['premiumPlan'];
  name: string;
  price: string;
  period: string;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}

const PLANS: PlanCard[] = [
  {
    id: 'free',
    name: 'Standard',
    price: '$0',
    period: 'forever',
    tagline: 'Clean listening with zero intrusive pop-up ads.',
    features: [
      'Up to 160 kbps streaming quality',
      'Full access to all 13 regional & global categories',
      'Custom playlists and liked songs',
      'Basic queue controls',
    ],
  },
  {
    id: 'individual',
    name: 'Premium Individual',
    price: '$5.99',
    period: 'per month',
    tagline: 'High-bitrate audio, synced lyrics, and authorized offline downloads.',
    features: [
      'Up to 320 kbps high-fidelity streaming',
      'Offline caching for artist-authorized tracks',
      'Live time-synchronized lyrics with tap-to-seek',
      'Unlimited queue reordering & crossfade',
    ],
    highlighted: true,
  },
  {
    id: 'studio',
    name: 'Premium Studio Hi-Fi',
    price: '$9.99',
    period: 'per month',
    tagline: 'Lossless studio streams where supported plus full audio controls.',
    features: [
      'Lossless studio audio where supported by source',
      'Priority offline download caching',
      'Volume normalization & studio EQ presets',
      'Zero intrusive advertisements across all screens',
    ],
  },
];

export const PremiumScreen: React.FC = () => {
  const { profile, updateProfile, showToast } = useLibrary();

  const handleSelectPlan = (plan: PlanCard) => {
    const isPaid = plan.id !== 'free';
    updateProfile({
      isPremium: isPaid,
      premiumPlan: plan.id,
      audioQuality: plan.id === 'studio' ? 'lossless' : plan.id === 'individual' ? 'high' : 'standard',
    });
    showToast(`Switched preview tier to ${plan.name}`);
  };

  return (
    <div className="space-y-10 pb-8">
      <section className="rounded-3xl bg-gradient-to-br from-[#3E1D78] via-[#1B1033] to-[#0B0714] border border-white/[0.1] p-6 sm:p-10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#D6B8FF] mb-2">
            <Crown className="w-4 h-4" />
            <span>SECRET MUSIC Membership</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
            Pure audio fidelity without distractions.
          </h1>
          <p className="text-sm sm:text-base text-[#CFC6E4] mt-3 leading-relaxed">
            Built for listeners who care about sound quality, dark nocturnal elegance, honest licensing, and seamless offline playback of artist-authorized music.
          </p>
        </div>
      </section>

      {/* Core Benefits */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Headphones,
            title: 'High-Resolution Audio',
            desc: 'Stream up to 320 kbps and lossless tiers wherever supported by the audio source.',
          },
          {
            icon: Download,
            title: 'Authorized Offline Mode',
            desc: 'Cache Creative Commons and artist-permitted tracks locally for offline listening.',
          },
          {
            icon: Mic2,
            title: 'Synchronized Lyrics',
            desc: 'Real-time line-by-line synced lyrics powered by open licensed lyric catalogs.',
          },
          {
            icon: Shield,
            title: 'No Intrusive Ads',
            desc: 'Clean listening environment with zero pop-up interruptions or autoplay banners.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-5 space-y-2.5"
            >
              <div className="w-10 h-10 rounded-xl bg-[#9D5CFF]/15 text-[#C69EFF] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-semibold text-white">{item.title}</h2>
              <p className="text-xs sm:text-sm text-[#9C91B5] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Plans */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h2 className="text-xl font-bold text-white">Choose Your Listening Tier</h2>
          <p className="text-xs text-[#9C91B5]">
            Active plan: <span className="text-[#C69EFF] font-semibold capitalize">{profile.premiumPlan}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {PLANS.map((plan) => {
            const isActive = profile.premiumPlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-6 flex flex-col justify-between border transition-colors ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-[#20133C] to-[#110C1E] border-[#9D5CFF]/55'
                    : 'bg-[#110D1B] border-white/[0.07]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-xs font-medium text-[#C69EFF] inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-white font-mono tabular-nums">{plan.price}</span>
                    <span className="text-xs text-[#9C91B5]">{plan.period}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#A99EC2] mt-2">{plan.tagline}</p>

                  <ul className="mt-5 space-y-2.5 text-sm text-[#DDD5F0]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#B47CFF] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-6 w-full h-11 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-white/[0.08] text-[#C69EFF] border border-[#9D5CFF]/40'
                      : 'bg-[#9D5CFF] hover:bg-[#AE74FF] text-white'
                  }`}
                >
                  {isActive ? 'Current Tier' : `Select ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
