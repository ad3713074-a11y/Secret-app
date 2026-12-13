import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  rounded?: string;
}

export const Artwork: React.FC<ArtworkProps> = ({
  src,
  alt,
  className = 'w-12 h-12',
  rounded = 'rounded-xl',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} ${rounded} shrink-0 flex items-center justify-center bg-gradient-to-br from-[#2B174D] via-[#170E2B] to-[#0C0816] border border-white/[0.08] text-[#B47CFF]/70 select-none overflow-hidden`}
        aria-label={alt}
      >
        <Disc3 className="w-1/2 h-1/2 max-w-8 max-h-8" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} ${rounded} shrink-0 object-cover bg-[#140E22] select-none`}
    />
  );
};
