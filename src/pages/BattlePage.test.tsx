import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { snapshotProvider, type F1DataProvider } from '@/data';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';
import { BattlePage } from '@/pages/BattlePage';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('BattlePage integration', () => {
  it('loads real 2025 comparison data by default and displays provenance', async () => {
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: 'Max Verstappen' })).toBeInTheDocument();
    expect(screen.getByText('423')).toBeInTheDocument();
    expect(screen.getByText('421')).toBeInTheDocument();
    expect(screen.getByText(/Jolpica F1 API/i)).toBeInTheDocument();
    expect(screen.getByText(/Unofficial, community-maintained/i)).toBeInTheDocument();
    expect(screen.getByText('DATA_ATTRIBUTION.md')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Qualifying H2H' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Race H2H' })).toBeInTheDocument();
  });

  it('switches seasons cleanly, updates stats, and syncs URL query parameters', async () => {
    render(<BattlePage provider={snapshotProvider} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    const seasonSelect = screen.getByLabelText('Season');
    fireEvent.change(seasonSelect, { target: { value: '2024' } });

    await waitFor(() => {
      expect(screen.getByText('437')).toBeInTheDocument();
    });
    expect(screen.getByText('374')).toBeInTheDocument();
    expect(window.location.search).toContain('season=2024');
  });

  it('changes Driver A and Driver B independently and swaps them', async () => {
    render(<BattlePage provider={snapshotProvider} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    const selectA = screen.getByLabelText('Driver A (Red)') as HTMLSelectElement;
    const selectB = screen.getByLabelText('Driver B (Silver)') as HTMLSelectElement;

    fireEvent.change(selectB, { target: { value: 'piastri' } });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Oscar Piastri' })).toBeInTheDocument();
    });
    expect(window.location.search).toContain('b=piastri');

    // Swap button flips Driver A and Driver B
    const swapBtn = screen.getByRole('button', { name: /Swap Driver A and Driver B/i });
    fireEvent.click(swapBtn);

    await waitFor(() => {
      expect(selectA.value).toBe('piastri');
      expect(selectB.value).toBe('norris');
    });
    expect(window.location.search).toContain('a=piastri');
    expect(window.location.search).toContain('b=norris');
  });

  it('disables selecting the same driver in both dropdowns', async () => {
    render(<BattlePage provider={snapshotProvider} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    const selectA = screen.getByLabelText('Driver A (Red)');
    const selectB = screen.getByLabelText('Driver B (Silver)');

    const norrisInB = within(selectB).getByRole('option', {
      name: /Lando Norris/i,
    }) as HTMLOptionElement;
    const verstappenInA = within(selectA).getByRole('option', {
      name: /Max Verstappen/i,
    }) as HTMLOptionElement;

    expect(norrisInB.disabled).toBe(true);
    expect(verstappenInA.disabled).toBe(true);
  });

  it('recovers gracefully from invalid season, unknown driver, and same-driver URL params', async () => {
    window.history.replaceState(null, '', '/?season=1999&a=not_real&b=not_real');
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent(/not_real/i);
    expect(screen.getByRole('heading', { name: 'Max Verstappen' })).toBeInTheDocument();

    // Also test same-driver valid URL params
    window.history.replaceState(null, '', '/?season=2024&a=leclerc&b=leclerc');
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      const notices = screen.getAllByRole('status');
      expect(notices.some((n) => /Same driver/i.test(n.textContent ?? ''))).toBe(true);
    });
  });

  it('shows loading state while dataset promise is pending', () => {
    const pendingProvider: F1DataProvider = {
      id: 'pending',
      name: 'Pending',
      getAvailableSeasons: () => new Promise(() => {}),
      getSeasonDataset: () => new Promise(() => {}),
    };

    render(<BattlePage provider={pendingProvider} />);
    expect(screen.getByLabelText('Loading season comparison')).toBeInTheDocument();
  });

  it('shows error state and retries when provider fails', async () => {
    const getSeasonDataset = vi
      .fn()
      .mockRejectedValueOnce(new Error('Snapshot load failed'))
      .mockImplementationOnce((year: number) => snapshotProvider.getSeasonDataset(year));

    const flakyProvider: F1DataProvider = {
      id: 'flaky',
      name: 'Flaky Provider',
      getAvailableSeasons: () => snapshotProvider.getAvailableSeasons(),
      getSeasonDataset,
    };

    render(<BattlePage provider={flakyProvider} />);

    await waitFor(() => {
      expect(screen.getByText('Unable to Load Comparison Data')).toBeInTheDocument();
    });
    expect(screen.getByText('Snapshot load failed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });
    expect(getSeasonDataset).toHaveBeenCalledTimes(2);
  });

  it('distinguishes genuinely unavailable null metrics (N/A) from genuine zero values', async () => {
    const partialDs = makeDataset({
      season: 2025,
      capabilities: {
        hasQualifying: true,
        hasFastestLaps: false, // makes fastestLaps genuinely null
        hasSprintPoints: false,
        hasStandings: false,
      },
      meta: {
        providerId: 'partial-test',
        providerName: 'Partial Test Fixture',
        season: 2025,
        verificationStatus: 'partial',
        fetchedAt: '2026-01-01T00:00:00.000Z',
        isUnofficialSource: true,
      },
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 10 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 11 }),
          ],
          race: [
            makeRace({
              driverId: 'alpha',
              round: 1,
              positionText: '12',
              finishPosition: 12,
              positionOrder: 12,
              points: 0,
              hasFastestLap: null,
            }),
            makeRace({
              driverId: 'beta',
              round: 1,
              positionText: '14',
              finishPosition: 14,
              positionOrder: 14,
              points: 0,
              hasFastestLap: null,
            }),
          ],
        }),
      ],
    });

    const partialProvider: F1DataProvider = {
      id: 'partial-test',
      name: 'Partial Test',
      getAvailableSeasons: async () => [
        {
          season: 2025,
          label: '2025 Season',
          verificationStatus: 'partial',
          roundCount: 1,
        },
      ],
      getSeasonDataset: async () => partialDs,
    };

    render(<BattlePage provider={partialProvider} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Core Season Statistics' })).toBeInTheDocument();
    });

    const statsSection = screen.getByLabelText('Season statistics comparison');
    expect(within(statsSection).getAllByText('N/A').length).toBeGreaterThanOrEqual(2);
    // Genuine zeros for points/wins/podiums/poles remain '0', never 'N/A'
    expect(within(statsSection).getAllByText('0').length).toBeGreaterThanOrEqual(8);
  });
});
