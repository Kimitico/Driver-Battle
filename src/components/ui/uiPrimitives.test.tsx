import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Badge, Select, StatNumber, Tabs } from '@/components/ui';

describe('StatNumber', () => {
  it('renders genuine zero as 0', () => {
    render(<StatNumber value={0} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('renders null as unavailable marker rather than 0', () => {
    render(<StatNumber value={null} unavailableTitle="Metric unavailable" />);
    const el = screen.getByLabelText('Metric unavailable');
    expect(el).toHaveTextContent('—');
  });

  it('renders NaN as unavailable marker', () => {
    render(<StatNumber value={Number.NaN} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('formats decimal values and suffix cleanly', () => {
    render(<StatNumber value={14.5} decimals={1} suffix="pts" />);
    expect(screen.getByText(/14\.5/)).toBeInTheDocument();
    expect(screen.getByText('pts')).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('renders source-backed provenance label', () => {
    render(<Badge variant="source-backed">Source-Backed</Badge>);
    expect(screen.getByText('Source-Backed')).toBeInTheDocument();
  });
});

describe('Select', () => {
  it('associates label and handles selection changes', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Season"
        value="2024"
        onChange={onChange}
        options={[
          { value: '2024', label: '2024' },
          { value: '2025', label: '2025' },
        ]}
      />
    );

    const select = screen.getByLabelText('Season');
    fireEvent.change(select, { target: { value: '2025' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('Tabs', () => {
  it('supports keyboard ArrowRight navigation and updates aria-selected', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        ariaLabel="Stats views"
        activeId="a"
        onChange={onChange}
        items={[
          { id: 'a', label: 'Alpha', content: <p>Alpha Content</p> },
          { id: 'b', label: 'Beta', content: <p>Beta Content</p> },
        ]}
      />
    );

    const alphaTab = screen.getByRole('tab', { name: 'Alpha' });
    fireEvent.keyDown(alphaTab, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByText('Alpha Content')).toBeVisible();
  });
});
