import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/components/ui';
import { snapshotProvider, type F1DataProvider } from '@/data';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';
import { pickDefaultPair } from '@/hooks/useDriverBattle';
import { BattlePage } from '@/pages/BattlePage';

beforeAll(async () => {
  await import('@/components/charts/ChartsSection');
}, 30_000);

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
    expect(screen.getAllByText('423').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('421').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Jolpica F1 API/i)).toBeInTheDocument();
    expect(screen.getByText(/Unofficial, community-maintained/i)).toBeInTheDocument();
    expect(screen.getByText('DATA_ATTRIBUTION.md')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Qualifying H2H' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Race H2H' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Round-by-Round Audit' })).toBeInTheDocument();
    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /Progression & Position Charts/i })).toBeInTheDocument();
      },
      { timeout: 10000 }
    );
  }, 15000);

  it('switches seasons cleanly, updates stats, and syncs URL query parameters', async () => {
    render(<BattlePage provider={snapshotProvider} />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    const seasonSelect = screen.getByLabelText('Season');
    fireEvent.change(seasonSelect, { target: { value: '2024' } });

    await waitFor(() => {
      expect(screen.getAllByText('437').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText('374').length).toBeGreaterThanOrEqual(1);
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
    // Both invalid-season and invalid-driver notices are preserved together
    const statusBanner = screen.getByRole('status');
    expect(statusBanner).toHaveTextContent(/1999/i);
    expect(statusBanner).toHaveTextContent(/not_real/i);
    expect(screen.getByRole('heading', { name: 'Max Verstappen' })).toBeInTheDocument();

    // Also test same-driver valid URL params
    window.history.replaceState(null, '', '/?season=2024&a=leclerc&b=leclerc');
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      const notices = screen.getAllByRole('status');
      expect(notices.some((n) => /Same driver/i.test(n.textContent ?? ''))).toBe(true);
    });
  });

  it('preserves valid Driver B when only Driver A is invalid (no false same-driver warning)', async () => {
    const ds2025 = await snapshotProvider.getSeasonDataset(2025);

    const invalidA = pickDefaultPair(ds2025, 'ricciardo', 'norris');
    expect(invalidA.driverBId).toBe('norris');
    expect(invalidA.driverAId).not.toBe('norris');
    expect(invalidA.notice).toMatch(/ricciardo/i);
    expect(invalidA.notice).not.toMatch(/same driver/i);

    const invalidB = pickDefaultPair(ds2025, 'max_verstappen', 'ricciardo');
    expect(invalidB.driverAId).toBe('max_verstappen');
    expect(invalidB.driverBId).not.toBe('max_verstappen');
    expect(invalidB.notice).toMatch(/ricciardo/i);
    expect(invalidB.notice).not.toMatch(/same driver/i);

    const bothInvalid = pickDefaultPair(ds2025, 'foo', 'bar');
    expect(bothInvalid.driverAId).toBeTruthy();
    expect(bothInvalid.driverBId).toBeTruthy();
    expect(bothInvalid.driverAId).not.toBe(bothInvalid.driverBId);

    const sameValid = pickDefaultPair(ds2025, 'leclerc', 'leclerc');
    expect(sameValid.driverAId).toBe('leclerc');
    expect(sameValid.driverBId).not.toBe('leclerc');
    expect(sameValid.notice).toMatch(/same driver/i);
  });

  it('displays explicit No Comparable Rounds state when drivers share zero H2H rounds', async () => {
    window.history.replaceState(null, '', '/?season=2024&a=ricciardo&b=lawson');
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Daniel Ricciardo' })).toBeInTheDocument();
    });

    expect(screen.getAllByText('No Comparable Rounds').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('No Shared Rounds').length).toBeGreaterThanOrEqual(1);
  });

  it('displays historical season car numbers on profile cards (2025 Norris #4, Verstappen #1)', async () => {
    render(<BattlePage provider={snapshotProvider} />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Lando Norris' })).toBeInTheDocument();
    });

    const norrisCard = screen.getByLabelText('Driver A: Lando Norris');
    const verstappenCard = screen.getByLabelText('Driver B: Max Verstappen');

    expect(within(norrisCard).getAllByText('#4')).toHaveLength(2);
    expect(within(verstappenCard).getAllByText('#1')).toHaveLength(2);
  });

  it('catches rendering errors in ErrorBoundary and recovers on Try Again', () => {
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) {
        throw new Error('Boom render failure');
      }
      return <div>Recovered Content</div>;
    }

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(screen.getByText('Recovered Content')).toBeInTheDocument();

    consoleSpy.mockRestore();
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
