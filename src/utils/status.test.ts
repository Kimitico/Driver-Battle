import { describe, expect, it } from 'vitest';
import {
  classifyRaceStatus,
  isClassifiedFinish,
  isExcludedFromParticipation,
  parseLapTimeToMs,
} from '@/utils/status';

describe('classifyRaceStatus', () => {
  it('classifies standard finishes and lapped finishers', () => {
    expect(classifyRaceStatus('1', 'Finished')).toBe('finished');
    expect(classifyRaceStatus('14', '+1 Lap')).toBe('lapped');
    expect(classifyRaceStatus('16', 'Lapped')).toBe('lapped');
  });

  it('classifies late retirements with numeric positionText as classified', () => {
    expect(classifyRaceStatus('18', 'Engine')).toBe('classified');
    expect(isClassifiedFinish('classified')).toBe(true);
  });

  it('classifies non-classified retirements, DNS, DSQ, WD, and DNQ', () => {
    expect(classifyRaceStatus('R', 'Collision')).toBe('dnf');
    expect(classifyRaceStatus('R', 'Did not start')).toBe('dns');
    expect(classifyRaceStatus('D', 'Disqualified')).toBe('dsq');
    expect(classifyRaceStatus('W', 'Withdrew')).toBe('wd');
    expect(classifyRaceStatus('F', 'Did not qualify')).toBe('dnq');
    expect(classifyRaceStatus('N', 'Not classified')).toBe('dnf');
  });

  it('flags participation exclusions accurately', () => {
    expect(isExcludedFromParticipation('dns')).toBe(true);
    expect(isExcludedFromParticipation('wd')).toBe(true);
    expect(isExcludedFromParticipation('dnq')).toBe(true);
    expect(isExcludedFromParticipation('absent')).toBe(true);
    expect(isExcludedFromParticipation('dnf')).toBe(false);
    expect(isExcludedFromParticipation('finished')).toBe(false);
  });
});

describe('parseLapTimeToMs', () => {
  it('parses standard qualifying lap strings', () => {
    expect(parseLapTimeToMs('1:18.234')).toBe(78234);
    expect(parseLapTimeToMs('58.12')).toBe(58120);
  });

  it('returns null for missing or malformed strings', () => {
    expect(parseLapTimeToMs(null)).toBeNull();
    expect(parseLapTimeToMs('')).toBeNull();
    expect(parseLapTimeToMs('1:75.000')).toBeNull();
    expect(parseLapTimeToMs('DNF')).toBeNull();
  });
});
