import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RouteErrorBoundary } from './RouteErrorBoundary.jsx';

function BrokenChild() {
  throw new Error('Failed to load route module');
}

describe('RouteErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a recoverable ErrorState instead of a blank screen when a route throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onRetry = vi.fn();

    render(
      <MemoryRouter initialEntries={['/store']}>
        <RouteErrorBoundary onRetry={onRetry}>
          <BrokenChild />
        </RouteErrorBoundary>
      </MemoryRouter>,
    );

    expect(screen.getByText('Unable to load this page')).toBeInTheDocument();
    expect(screen.getByText('Failed to load route module')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
