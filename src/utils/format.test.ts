import { describe, expect, it } from 'vitest';
import type { DriverSeasonProfile } from '@/types';
import { formatDriverNumberLabel, formatRoundReason } from '@/utils/format';

function makeProfile(
  permanentNumber: number | null,
  seasonNumbers: number[]
): DriverSeasonProfile {
  return {
    driver: {
      id: 'test_driver',
      code: 'TST',
      firstName: 'Test',
      lastName: 'Driver',
      permanentNumber,
      nationality: 'British',
      photoUrl: null,
    },
    seasonNumbers,
    teams: [{ id: 'mclaren', name: 'McLaren' }],
    roundsEntered: 24,
  };
}

describe('formatDriverNumberLabel', () => {
  it('prefers historical season-specific numbers over permanent/current numbers', () => {
    // Lando Norris in 2025: #4 (even if current permanentNumber metadata is #1)
    expect(formatDriverNumberLabel(makeProfile(1, [4]))).toBe('#4');
    // Max Verstappen in 2025: #1 (even if current permanentNumber metadata is #3)
    expect(formatDriverNumberLabel(makeProfile(3, [1]))).toBe('#1');
  });

  it('formats multiple season numbers cleanly when a driver switched numbers mid-season', () => {
    expect(formatDriverNumberLabel(makeProfile(43, [43, 45]))).toBe('#43 / #45');
  });

  it('falls back to permanentNumber when seasonNumbers is empty and em-dash when both are absent', () => {
    expect(formatDriverNumberLabel(makeProfile(44, []))).toBe('#44');
    expect(formatDriverNumberLabel(makeProfile(null, []))).toBe('—');
  });
});

describe('formatRoundReason', () => {
  it('replaces generic Driver A / Driver B labels with driver codes', () => {
    expect(
      formatRoundReason('Driver A classified ahead (P1 vs P2, order 1 vs 2).', 'NOR', 'VER')
    ).toBe('NOR classified ahead (P1 vs P2, order 1 vs 2).');
    expect(
      formatRoundReason(
        'Driver B disqualified from qualifying; non-disqualified Driver A wins.',
        'SAI',
        'ALB'
      )
    ).toBe('ALB disqualified from qualifying; non-disqualified SAI wins.');
  });
});
