import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { App } from '../../src/app';
import { useAppStore } from '../../src/app/store';
import type { HourlyReading } from '../../src/domain/contracts';
import type { Clock } from '../../src/shared/ports';

const CITY_DELHI = 'Delhi';
const AQI_02_BADGE = 'AQI 300 (Poor)';
const AQI_12_BADGE = 'AQI 100 (Satisfactory)';
const AQI_21_BADGE = 'AQI 400 (Very Poor)';

const THREE_HOUR_READINGS: readonly HourlyReading[] = Array.from(
  { length: 24 },
  (_, hour) => {
    if (hour === 2) return { hour, pm25: 120, pm10: 120 };
    if (hour === 12) return { hour, pm25: 60, pm10: 60 };
    if (hour === 21) return { hour, pm25: 250, pm10: 250 };
    return { hour, pm25: 30, pm10: 30 };
  }
);

function localHourMs(hour: number): number {
  return new Date(2026, 10, 18, hour, 0, 0, 0).getTime();
}

function offsetHourMs(hour: number, offsetSeconds: number): number {
  return Date.UTC(2026, 10, 18, hour, 0, 0, 0) - offsetSeconds * 1000;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.documentElement.classList.remove('dark');
  useAppStore.setState({
    activeTab: 'airNow',
    language: 'en',
    theme: 'light',
    selectedCity: CITY_DELHI,
    hourlySeries: null,
    nowMs: undefined,
  });
});

describe('App store nowMs and fake-clock headline hour wiring', () => {
  it('defaults nowMs to undefined and updates via setNowMs', () => {
    expect(useAppStore.getState().nowMs).toBeUndefined();
    useAppStore.getState().setNowMs(1700000000000);
    expect(useAppStore.getState().nowMs).toBe(1700000000000);
    useAppStore.getState().setNowMs(undefined);
    expect(useAppStore.getState().nowMs).toBeUndefined();
  });

  it('tracks 02:00, 12:00, and 21:00 with utcOffsetSeconds via injected Clock', () => {
    const offsetSeconds = 19800;
    useAppStore.setState({
      hourlySeries: {
        city: CITY_DELHI,
        readings: THREE_HOUR_READINGS,
        utcOffsetSeconds: offsetSeconds,
        isSample: false,
      },
    });

    const hours: readonly (readonly [number, string])[] = [
      [2, AQI_02_BADGE],
      [12, AQI_12_BADGE],
      [21, AQI_21_BADGE],
    ];
    const [firstHour, firstBadge] = hours[0] ?? [2, AQI_02_BADGE];
    const { rerender } = render(
      <App clock={{ now: () => offsetHourMs(firstHour, offsetSeconds) }} />
    );
    expect(screen.getByText(firstBadge)).toBeDefined();

    for (const [hour, expectedBadge] of hours.slice(1)) {
      rerender(
        <App clock={{ now: () => offsetHourMs(hour, offsetSeconds) }} />
      );
      expect(screen.getByText(expectedBadge)).toBeDefined();
    }

    const minusFiveHours = -18000;
    useAppStore.setState({
      hourlySeries: {
        city: CITY_DELHI,
        readings: THREE_HOUR_READINGS,
        utcOffsetSeconds: minusFiveHours,
        isSample: false,
      },
    });
    const estClock: Clock = { now: () => Date.UTC(2026, 10, 18, 7, 0, 0, 0) };
    rerender(<App clock={estClock} />);
    expect(screen.getByText(AQI_02_BADGE)).toBeDefined();
  });

  it('tracks 02:00, 12:00, and 21:00 without utcOffsetSeconds via local hour', () => {
    useAppStore.setState({
      hourlySeries: {
        city: CITY_DELHI,
        readings: THREE_HOUR_READINGS,
        isSample: false,
      },
    });

    const { rerender } = render(<App clock={{ now: () => localHourMs(2) }} />);
    expect(screen.getByText(AQI_02_BADGE)).toBeDefined();

    rerender(<App clock={{ now: () => localHourMs(12) }} />);
    expect(screen.getByText(AQI_12_BADGE)).toBeDefined();

    rerender(<App clock={{ now: () => localHourMs(21) }} />);
    expect(screen.getByText(AQI_21_BADGE)).toBeDefined();
  });
});

describe('App clock interval lifecycle', () => {
  it('ticks nowMs every 60_000 ms and clears the interval on clock change or unmount', () => {
    vi.useFakeTimers();
    const setIntervalSpy = vi.spyOn(window, 'setInterval');
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    const offsetSeconds = 19800;
    let currentMs = offsetHourMs(12, offsetSeconds);
    const fakeClock: Clock = { now: () => currentMs };

    useAppStore.setState({
      hourlySeries: {
        city: CITY_DELHI,
        readings: THREE_HOUR_READINGS,
        utcOffsetSeconds: offsetSeconds,
        isSample: false,
      },
    });

    const { rerender, unmount } = render(<App clock={fakeClock} />);
    expect(useAppStore.getState().nowMs).toBe(currentMs);
    expect(screen.getByText(AQI_12_BADGE)).toBeDefined();
    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 60_000);
    expect(vi.getTimerCount()).toBe(1);

    currentMs = offsetHourMs(21, offsetSeconds);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(useAppStore.getState().nowMs).toBe(currentMs);
    expect(screen.getByText(AQI_21_BADGE)).toBeDefined();

    const nextClock: Clock = { now: () => offsetHourMs(2, offsetSeconds) };
    rerender(<App clock={nextClock} />);
    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(1);
    expect(screen.getByText(AQI_02_BADGE)).toBeDefined();

    unmount();
    expect(clearIntervalSpy).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);

    const msAtUnmount = offsetHourMs(2, offsetSeconds);
    currentMs = offsetHourMs(12, offsetSeconds);
    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(useAppStore.getState().nowMs).toBe(msAtUnmount);
  });
});
