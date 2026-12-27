import { useState } from 'react';
import { User } from 'lucide-react';
import type { DriverSeasonProfile } from '@/types';
import { cn } from '@/utils/cn';
import { formatDriverFullName, formatDriverNumberLabel, formatDriverShortCode } from '@/utils/format';

export interface DriverAvatarProps {
  profile: DriverSeasonProfile;
  accent: 'red' | 'silver';
}

export function DriverAvatar({ profile, accent }: DriverAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const fullName = formatDriverFullName(profile);
  const code = formatDriverShortCode(profile);
  const numberLabel = formatDriverNumberLabel(profile);
  const showImage = Boolean(profile.driver.photoUrl) && !imgFailed;

  return (
    <div
      className={cn(
        'relative flex h-20 w-20 flex-none flex-col items-center justify-center overflow-hidden rounded-sm border bg-f1-surface sm:h-24 sm:w-24',
        accent === 'red' ? 'border-f1-red/70' : 'border-f1-silver/50'
      )}
    >
      {showImage ? (
        <img
          src={profile.driver.photoUrl ?? undefined}
          alt={fullName}
          className="h-full w-full object-cover object-top"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div
          aria-label={`${fullName} portrait unavailable`}
          className="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-gradient-to-b from-f1-elevated to-f1-bg px-1"
        >
          <User
            aria-hidden="true"
            className={cn(
              'h-5 w-5',
              accent === 'red' ? 'text-f1-red' : 'text-f1-silver'
            )}
          />
          <span className="f1-heading text-2xl font-extrabold leading-none text-white">
            {numberLabel}
          </span>
          <span className="font-mono text-[10px] font-semibold tracking-widest text-f1-muted">
            {code}
          </span>
        </div>
      )}
    </div>
  );
}
