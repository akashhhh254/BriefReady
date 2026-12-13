import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.js';
import { api, ApiError } from './services/api.js';
import { makeRecord, makeResponse, mockConfig, seedSession, SAMPLE_INPUT } from './test/fixtures.js';

function setRoute(route: string): void {
  window.history.pushState({}, '', route);
}

/**
 * Resolve the /api/config request inside act() before interacting. Without this,
 * the late config state update lands after the test's last await and React logs
 * an act() warning (and can bleed into the next test under parallel load).
 */
async function awaitModeBadge(): Promise<void> {
  await screen.findAllByText('Local rules mode');
}

beforeEach(() => {
  vi.spyOn(api, 'getConfig').mockResolvedValue(mockConfig);
});

describe('BriefReady app', () => {
  it('renders the landing page with honest mode disclosure', async () => {
    setRoute('/');
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /turn a vague request into a brief you can actually trust/i }),
    ).toBeInTheDocument();
    expect((await screen.findAllByText('Local rules mode')).length).toBeGreaterThan(0);
    expect(screen.getByText(/no login\. no database/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /analyze a client request/i })[0]).toHaveAttribute(
      'href',
      '/app/new',
    );
  });

  it('analyzes the sample request and shows evidence-backed results', async () => {
    setRoute('/app/new?sample=1');
    vi.spyOn(api, 'analyze').mockResolvedValue(makeResponse());
    const user = userEvent.setup();
    render(<App />);
    await awaitModeBadge();

    const textarea = screen.getByLabelText(/client project request/i) as HTMLTextAreaElement;
    expect(textarea.value).toBe(SAMPLE_INPUT);

    await user.click(screen.getByRole('button', { name: /analyze request/i }));

    expect(
      await screen.findByRole(
        'heading',
        { name: 'E-commerce Website for a Clothing Business' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Local rules mode').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Evidence verified').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Budget').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /edit brief/i })).toBeInTheDocument();

    const stored = JSON.parse(window.sessionStorage.getItem('briefready:analyses:v1') ?? '[]') as unknown[];
    expect(stored).toHaveLength(1);
  });

  it('rejects an over-limit request in the browser without truncating it', async () => {
    setRoute('/app/new');
    render(<App />);
    await awaitModeBadge();

    const textarea = screen.getByLabelText(/client project request/i);
    fireEvent.change(textarea, { target: { value: 'a'.repeat(50_001) } });

    expect(screen.getByText(/characters over the limit/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /analyze request/i })).toBeDisabled();
  });

  it('opens the sample request from the empty dashboard', async () => {
    setRoute('/app');
    render(<App />);
    await awaitModeBadge();

    expect(await screen.findByText('No analyses in this session yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /use the sample request/i }));

    const textarea = (await screen.findByLabelText(/client project request/i)) as HTMLTextAreaElement;
    expect(textarea.value).toBe(SAMPLE_INPUT);
  });

  it('explains when an analysis is no longer in the session', async () => {
    setRoute('/app/results/missing-id');
    render(<App />);
    await awaitModeBadge();

    expect(
      await screen.findByText('This analysis is not in the current session'),
    ).toBeInTheDocument();
  });

  it('edits and autosaves the brief in sessionStorage', async () => {
    seedSession([makeRecord()]);
    setRoute('/app/brief/test-analysis-1');
    const user = userEvent.setup();
    render(<App />);
    await awaitModeBadge();

    const titleInput = (await screen.findByLabelText(/brief project title/i)) as HTMLInputElement;
    expect(titleInput.value).toBe('E-commerce Website for a Clothing Business');

    await user.clear(titleInput);
    await user.type(titleInput, 'Clothing Store Brief');

    await waitFor(
      () => {
        const stored = JSON.parse(
          window.sessionStorage.getItem('briefready:analyses:v1') ?? '[]',
        ) as Array<{ briefDraft?: { projectTitle?: string } }>;
        expect(stored[0]?.briefDraft?.projectTitle).toBe('Clothing Store Brief');
      },
      { timeout: 5000 },
    );
  });

  it('shows a safe error and stores nothing when the server cannot analyze', async () => {
    setRoute('/app/new?sample=1');
    vi.spyOn(api, 'analyze').mockRejectedValue(
      new ApiError('The configured AI provider is missing an API key.', {
        status: 503,
        code: 'AI_NOT_CONFIGURED',
      }),
    );
    const user = userEvent.setup();
    render(<App />);
    await awaitModeBadge();

    await user.click(screen.getByRole('button', { name: /analyze request/i }));

    expect(await screen.findByText('The configured AI provider is missing an API key.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /analyze request/i })).toBeEnabled();
    expect(JSON.parse(window.sessionStorage.getItem('briefready:analyses:v1') ?? '[]')).toHaveLength(0);
    expect(screen.queryByRole('heading', { name: /clothing business/i })).not.toBeInTheDocument();
  });

  it('copies and resets an individual brief section', async () => {
    seedSession([makeRecord()]);
    setRoute('/app/brief/test-analysis-1');
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<App />);
    await awaitModeBadge();

    await screen.findByLabelText(/brief project title/i);
    const objective = (await screen.findByLabelText('Project objectives item 1')) as HTMLTextAreaElement;
    const originalObjective = objective.value;

    await user.click(screen.getByRole('button', { name: 'Copy Project objectives section' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(originalObjective));

    await user.clear(objective);
    await user.type(objective, 'A completely rewritten objective.');
    expect(screen.getAllByText('Edited').length).toBeGreaterThan(0);

    await user.click(
      within(screen.getByLabelText('Project objectives item 1').closest('section') as HTMLElement).getByRole(
        'button',
        { name: /reset section/i },
      ),
    );
    expect(
      (screen.getByLabelText('Project objectives item 1') as HTMLTextAreaElement).value,
    ).toBe(originalObjective);
  });

  it('flushes the last brief edit when navigating away immediately', async () => {
    seedSession([makeRecord()]);
    setRoute('/app/brief/test-analysis-1');
    render(<App />);
    await awaitModeBadge();

    const objective = (await screen.findByLabelText('Project objectives item 1')) as HTMLTextAreaElement;
    fireEvent.change(objective, { target: { value: 'Objective that must survive navigation.' } });
    fireEvent.click(screen.getByRole('link', { name: /review evidence/i }));

    await screen.findByRole('heading', { name: 'E-commerce Website for a Clothing Business' });
    fireEvent.click(screen.getByRole('link', { name: /edit brief/i }));

    expect(
      ((await screen.findByLabelText('Project objectives item 1')) as HTMLTextAreaElement).value,
    ).toBe('Objective that must survive navigation.');
  });

  it('copies the analysis summary to the clipboard', async () => {
    seedSession([makeRecord()]);
    setRoute('/app/results/test-analysis-1');
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<App />);
    await awaitModeBadge();

    await screen.findByRole('heading', { name: 'E-commerce Website for a Clothing Business' });
    await user.click(screen.getByRole('button', { name: /copy summary/i }));

    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('E-commerce Website for a Clothing Business'),
    );
  });

  it('filters results by category and search', async () => {
    seedSession([makeRecord()]);
    setRoute('/app/results/test-analysis-1');
    const user = userEvent.setup();
    render(<App />);
    await awaitModeBadge();

    await screen.findByRole('heading', { name: 'E-commerce Website for a Clothing Business' });
    await user.click(screen.getByRole('button', { name: /^Unclear · 2$/ }));

    expect(screen.queryByRole('heading', { level: 3, name: 'Project type: E-commerce website' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Performance expectations ("fast")' }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search requirements/i), 'budget');
    expect(screen.getByText('No requirements match these filters')).toBeInTheDocument();
  });
});
