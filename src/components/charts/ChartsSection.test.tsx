import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { compareDrivers } from '@/domain';
import { makeDataset, makeQualifying, makeRace, makeWeekend } from '@/domain/testFixtures';

// Capture Recharts Line props so we verify connectNulls={false} and reversed YAxis directly
const capturedLines: Array<{ dataKey?: string; connectNulls?: boolean }> = [];
const capturedYAxes: Array<{ reversed?: boolean; domain?: unknown }> = [];

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="responsive-container" style={{ width: 640, height: 320 }}>
        {children}
      </div>
    ),
    LineChart: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="line-chart">{children}</div>
    ),
    Line: (props: { dataKey?: string; connectNulls?: boolean; name?: string }) => {
      capturedLines.push({ dataKey: props.dataKey, connectNulls: props.connectNulls });
      return <div data-testid={`line-${props.dataKey}`} data-connect-nulls={String(props.connectNulls)} />;
    },
    YAxis: (props: { reversed?: boolean; domain?: unknown }) => {
      capturedYAxes.push({ reversed: props.reversed, domain: props.domain });
      return <div data-testid="y-axis" data-reversed={String(Boolean(props.reversed))} />;
    },
    XAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: () => null,
    Legend: () => null,
  };
});

import ChartsSection from './ChartsSection';
import { ChartTooltip } from './ChartTooltip';

describe('ChartsSection', () => {
  it('mounts only the active chart tab, preserves gaps (connectNulls=false), and reverses position axis', () => {
    capturedLines.length = 0;
    capturedYAxes.length = 0;

    const ds = makeDataset({
      season: 2025,
      weekends: [
        makeWeekend({
          round: 1,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 1, classificationPosition: 1 }),
            makeQualifying({ driverId: 'beta', round: 1, classificationPosition: 3 }),
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 1, finishPosition: 1, positionOrder: 1, points: 25 }),
            makeRace({ driverId: 'beta', round: 1, finishPosition: 4, positionOrder: 4, points: 12 }),
          ],
        }),
        makeWeekend({
          round: 2,
          qualifying: [
            makeQualifying({ driverId: 'alpha', round: 2, classificationPosition: 2 }),
            // beta absent -> null gap
          ],
          race: [
            makeRace({ driverId: 'alpha', round: 2, finishPosition: 2, positionOrder: 2, points: 18 }),
            // beta absent -> null gap
          ],
        }),
      ],
    });

    const comparison = compareDrivers(ds, 'alpha', 'beta');
    render(<ChartsSection comparison={comparison} />);

    // Only Points Progression tab is mounted initially
    expect(screen.getByRole('figure', { name: /Points progression chart/i })).toBeInTheDocument();
    expect(screen.queryByRole('figure', { name: /position chart/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Cumulative points progression for 2025/i)).toBeInTheDocument();
    expect(screen.getByText(/1 round gap\(s\)/i)).toBeInTheDocument();
    expect(capturedLines.every((l) => l.connectNulls === false)).toBe(true);

    // Switch to Position Comparison tab -> Points chart unmounts, Race Position chart mounts
    capturedLines.length = 0;
    capturedYAxes.length = 0;
    fireEvent.click(screen.getByRole('tab', { name: 'Position Comparison' }));

    expect(screen.queryByRole('figure', { name: /Points progression chart/i })).not.toBeInTheDocument();
    expect(screen.getByRole('figure', { name: /Race Finish position chart/i })).toBeInTheDocument();
    expect(capturedYAxes.some((a) => a.reversed === true)).toBe(true);
    expect(capturedLines.every((l) => l.connectNulls === false)).toBe(true);

    // Switch Race -> Qualifying mode inside Position Comparison
    fireEvent.click(screen.getByRole('button', { name: 'Qualifying' }));
    expect(
      screen.getByRole('figure', { name: /Qualifying Classification position chart/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/reversed axis with P1 at the top/i)).toBeInTheDocument();
  });
});

describe('ChartTooltip', () => {
  it('renders Unavailable explicitly for null values instead of 0', () => {
    render(
      <ChartTooltip
        active
        payload={[
          {
            payload: {
              round: 11,
              raceName: 'Austrian Grand Prix',
              date: '2025-06-29',
              driverAPoints: null,
              driverBPoints: 42,
            } as never,
          },
        ]}
        codeA="SAI"
        codeB="ALB"
        keyA="driverAPoints"
        keyB="driverBPoints"
        formatValue={(v) => `${v} pts`}
      />
    );

    expect(screen.getByText('Austrian Grand Prix')).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.getByText('42 pts')).toBeInTheDocument();
  });
});
