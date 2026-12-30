import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { compareDrivers } from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';
import { VerdictSummaryPanel } from './VerdictSummaryPanel';

describe('VerdictSummaryPanel', () => {
  it('renders 7-category verdict score, driver codes, and explicit overlap disclaimer', () => {
    const ds = makeDataset({
      season: 2025,
      capabilities: {
        hasQualifying: true,
        hasFastestLaps: false, // makes fastestLaps unavailable
        hasSprintPoints: false,
        hasStandings: false,
      },
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 1 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 2 }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              positionText: '1',
              finishPosition: 1,
              positionOrder: 1,
              points: 25,
              hasFastestLap: null,
            }),
            makeRace({
              driverId: 'beta',
              round: 1,
              positionText: '2',
              finishPosition: 2,
              positionOrder: 2,
              points: 18,
              hasFastestLap: null,
            }),
          ],
        }),
      ],
    });

    const comparison = compareDrivers(ds, 'alpha', 'beta');
    render(<VerdictSummaryPanel comparison={comparison} />);

    expect(screen.getByRole('heading', { name: /Test Alpha Leads/i })).toBeInTheDocument();
    expect(screen.getByText('6/7 Comparable')).toBeInTheDocument();
    expect(screen.getByText('1 Unavailable')).toBeInTheDocument();
    expect(screen.getByText(/ALP 5 – 0 BET/)).toBeInTheDocument();
    expect(screen.getByText(/7 categories/i)).toBeInTheDocument();
    expect(screen.getByText(/may overlap/i)).toBeInTheDocument();

    const list = screen.getByRole('list', { name: /Seven-category verdict breakdown/i });
    expect(within(list).getAllByRole('listitem')).toHaveLength(7);
    expect(
      screen.getByRole('img', {
        name: /Verdict breakdown across 7 categories: ALP won 5, BET won 0, 1 tied, 1 unavailable/i,
      })
    ).toBeInTheDocument();
  });

  it('renders All Square when both drivers tie across comparable categories', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 1 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 2 }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              positionText: '2',
              finishPosition: 2,
              positionOrder: 2,
              points: 18,
              hasFastestLap: false,
            }),
            makeRace({
              driverId: 'beta',
              round: 1,
              positionText: '1',
              finishPosition: 1,
              positionOrder: 1,
              points: 25,
              hasFastestLap: false,
            }),
          ],
        }),
        makeWeekend({
          round: 2,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 2, classificationPosition: 2 }),
            makeQualifying({ driverId: 'beta', round: 2, classificationPosition: 1 }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 2,
              positionText: '1',
              finishPosition: 1,
              positionOrder: 1,
              points: 25,
              hasFastestLap: false,
            }),
            makeRace({
              driverId: 'beta',
              round: 2,
              positionText: '2',
              finishPosition: 2,
              positionOrder: 2,
              points: 18,
              hasFastestLap: false,
            }),
          ],
        }),
      ],
    });

    const comparison = compareDrivers(ds, 'alpha', 'beta');
    render(<VerdictSummaryPanel comparison={comparison} />);

    expect(screen.getByRole('heading', { name: 'All Square' })).toBeInTheDocument();
    expect(screen.getByText(/ALP 0 – 0 BET/)).toBeInTheDocument();
  });
});
