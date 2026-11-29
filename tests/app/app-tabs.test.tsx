import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/app';
import { useAppStore, type NavigationTab } from '../../src/app/store';

const TABS: readonly NavigationTab[] = [
  'airNow',
  'household',
  'plan',
  'actions',
  'compare',
  'assistant',
  'community',
];

afterEach(() => {
  cleanup();
  useAppStore.setState({ activeTab: 'airNow', language: 'en' });
});

describe('App lazy tab loading', () => {
  it.each(TABS)('loads the %s panel and clears the loader', async (tab) => {
    useAppStore.setState({ activeTab: tab, language: 'en' });
    render(<App />);
    await waitFor(
      () => {
        expect(screen.queryByText('Loading view...')).toBeNull();
        expect(screen.getByRole('main').querySelector('h2')).not.toBeNull();
      },
      { timeout: 5000 }
    );
  });
});
