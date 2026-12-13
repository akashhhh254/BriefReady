import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RequirementCard } from './RequirementCard.js';
import { makeAnalysis } from '../test/fixtures.js';

describe('RequirementCard', () => {
  it('shows verified evidence exactly as submitted and explains the classification', async () => {
    const requirement = makeAnalysis().requirements[0]!;
    render(<RequirementCard requirement={requirement} />);

    expect(screen.getByText(requirement.title)).toBeInTheDocument();
    expect(screen.getByText('Evidence verified')).toBeInTheDocument();
    expect(screen.getByText(requirement.evidence!, { exact: false })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /why this classification/i }));
    expect(screen.getByText(requirement.reason)).toBeInTheDocument();
  });

  it('never renders an evidence quotation for a missing requirement', () => {
    const requirement = makeAnalysis().requirements.find((item) => item.id === 'req-5')!;
    render(<RequirementCard requirement={requirement} />);

    expect(screen.getByText('Missing')).toBeInTheDocument();
    expect(screen.getByText('Not applicable')).toBeInTheDocument();
    expect(screen.queryByText(/exact evidence from your request/i)).not.toBeInTheDocument();
  });

  it('explains when evidence was rejected', async () => {
    const analysis = makeAnalysis();
    const requirement = {
      ...analysis.requirements[0]!,
      category: 'unclear' as const,
      evidence: null,
      evidenceStatus: 'unverified' as const,
      flags: ['evidence-rejected'],
    };
    render(<RequirementCard requirement={requirement} />);

    expect(screen.getByText('Evidence rejected')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /why this classification/i }));
    expect(screen.getByText(/could not be found in the original request/i)).toBeInTheDocument();
  });
});
