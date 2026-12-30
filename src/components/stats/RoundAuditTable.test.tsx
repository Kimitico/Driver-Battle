import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { compareDrivers } from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';
import { RoundAuditTable } from './RoundAuditTable';

describe('RoundAuditTable', () => {
  it('switches between Race and Qualifying tabs, filters outcomes, and uses driver codes in reasons', () => {
    const ds = makeDataset({
      weekends: [
        makeWeekend({
          round: 1,
          raceName: 'Opening Grand Prix',
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 2 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 1 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 1, positionText: '1', finishPosition: 1, positionOrder: 1, points: 25 }),
            makeRace({ driverId: 'beta', round: 1, positionText: '2', finishPosition: 2, positionOrder: 2, points: 18 }),
          ],
        }),
        makeWeekend({
          round: 2,
          raceName: 'Penalty Grand Prix',
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 2, classificationPosition: 10, isDisqualified: true }),
            makeQualifying({ driverId: 'beta', round: 2, classificationPosition: 12, isDisqualified: true }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 2, status: 'dsq', positionText: 'D', finishPosition: null, positionOrder: 19, points: 0 }),
            makeRace({ driverId: 'beta', round: 2, status: 'dsq', positionText: 'D', finishPosition: null, positionOrder: 20, points: 0 }),
          ],
        }),
      ],
    });

    const comparison = compareDrivers(ds, 'alpha', 'beta');
    render(<RoundAuditTable comparison={comparison} />);

    // Race tab active by default; explanations use ALP/BET rather than Driver A/Driver B
    expect(screen.getByText('Opening Grand Prix')).toBeInTheDocument();
    expect(screen.getByText(/ALP classified ahead/i)).toBeInTheDocument();
    expect(screen.queryByText(/\bDriver A\b/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\bDriver B\b/)).not.toBeInTheDocument();

    // Filter to excluded only
    fireEvent.click(screen.getByRole('button', { name: /Excluded \(1\)/i }));
    expect(screen.queryByText('Opening Grand Prix')).not.toBeInTheDocument();
    expect(screen.getByText('Penalty Grand Prix')).toBeInTheDocument();

    // Switch to Qualifying tab (resets filter to All)
    fireEvent.click(screen.getByRole('tab', { name: /Qualifying H2H/i }));
    expect(screen.getByText('Opening Grand Prix')).toBeInTheDocument();
    expect(screen.getByText(/BET qualified ahead/i)).toBeInTheDocument();
    expect(screen.getByText(/Both drivers disqualified from qualifying/i)).toBeInTheDocument();
  });
});
