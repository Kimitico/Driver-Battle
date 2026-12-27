import { Badge, Card } from '@/components/ui';
import { DriverAvatar } from '@/components/driver/DriverAvatar';
import type { DriverSeasonProfile } from '@/types';
import { cn } from '@/utils/cn';
import {
  formatDriverFullName,
  formatDriverNumberLabel,
  formatDriverShortCode,
  formatDriverTeams,
} from '@/utils/format';

export interface DriverProfileCardProps {
  profile: DriverSeasonProfile;
  side: 'left' | 'right';
}

export function DriverProfileCard({ profile, side }: DriverProfileCardProps) {
  const isLeft = side === 'left';
  const accent = isLeft ? 'red' : 'silver';
  const fullName = formatDriverFullName(profile);
  const code = formatDriverShortCode(profile);
  const permanentNumber = formatDriverNumberLabel(profile);
  const teams = formatDriverTeams(profile);
  const nationality = profile.driver.nationality ?? 'Unavailable';
  const seasonNum = profile.seasonNumbers.join(' / ');
  const showSeasonNumNote =
    profile.seasonNumbers.length > 0 &&
    (profile.driver.permanentNumber === null ||
      !profile.seasonNumbers.every((n) => n === profile.driver.permanentNumber));

  return (
    <Card
      accent={isLeft ? 'left-red' : 'right-silver'}
      className="h-full"
      aria-label={`${isLeft ? 'Driver A' : 'Driver B'}: ${fullName}`}
    >
      <div
        className={cn(
          'flex items-start gap-4',
          !isLeft && 'sm:flex-row-reverse sm:text-right'
        )}
      >
        <DriverAvatar profile={profile} accent={accent} />

        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'flex flex-wrap items-center gap-2',
              !isLeft && 'sm:justify-end'
            )}
          >
            <Badge variant={isLeft ? 'accent' : 'silver'}>
              {isLeft ? 'Driver A' : 'Driver B'} · {code}
            </Badge>
            <span className="font-mono text-xs font-semibold text-f1-muted">
              {permanentNumber}
            </span>
          </div>

          <h2 className="f1-heading mt-2 truncate text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {fullName}
          </h2>

          <p className="mt-1 text-sm font-medium text-f1-silver">{teams}</p>

          <dl
            className={cn(
              'mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-f1-border pt-3 text-xs',
              !isLeft && 'sm:justify-end'
            )}
          >
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Nationality
              </dt>
              <dd className="mt-0.5 font-medium text-white">{nationality}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                Rounds Entered
              </dt>
              <dd className="tabular-nums-strict mt-0.5 font-medium text-white">
                {profile.roundsEntered}
              </dd>
            </div>
            {showSeasonNumNote && (
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-f1-subtle">
                  Season Car #
                </dt>
                <dd className="tabular-nums-strict mt-0.5 font-medium text-white">
                  #{seasonNum}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </Card>
  );
}
