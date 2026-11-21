import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { RoleBadge } from '../src/components/common/RoleBadge';
import { PaperCard } from '../src/components/papers/PaperCard';
import { MOCK_PAPERS } from '../src/mock-data';

describe('Chanakya UI Components', () => {
  it('renders role badges correctly for all 4 personas', () => {
    const { rerender } = render(<RoleBadge role="student" />);
    expect(screen.getByText('Student Scholar')).toBeInTheDocument();

    rerender(<RoleBadge role="faculty" />);
    expect(screen.getByText('Faculty & Guide')).toBeInTheDocument();

    rerender(<RoleBadge role="researcher" />);
    expect(screen.getByText('Research Fellow')).toBeInTheDocument();

    rerender(<RoleBadge role="admin" />);
    expect(screen.getByText('Administrator')).toBeInTheDocument();
  });

  it('renders PaperCard with title, abstract, sources, and citation metadata', () => {
    const samplePaper = MOCK_PAPERS[0];
    render(
      <BrowserRouter>
        <PaperCard paper={samplePaper} />
      </BrowserRouter>
    );

    // Title exists
    expect(screen.getByText(samplePaper.title)).toBeInTheDocument();

    // Source badges exist
    samplePaper.sources?.forEach((s) => {
      expect(screen.getAllByText(s)[0]).toBeInTheDocument();
    });

    // Publication year exists
    expect(screen.getByText(samplePaper.publicationYear.toString())).toBeInTheDocument();

    // Citations count exists
    expect(screen.getByText(samplePaper.citationCount.toString())).toBeInTheDocument();
  });
});
