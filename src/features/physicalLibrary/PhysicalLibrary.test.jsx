import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { PhysicalLibraryPage } from './PhysicalLibraryPage.jsx';

function renderPhysicalLibrary(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <PhysicalLibraryPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 06 Physical Library & Lending UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders independent physical copies, currency-grouped spend, overdue loans, and private contact reveal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/library/items')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                items: [
                  {
                    id: 'copy-1',
                    editionId: 'ed-1',
                    bookId: 'book-1',
                    ownershipType: 'owned',
                    copyLabel: 'Signed Copy',
                    condition: 'like_new',
                    purchasePrice: 450,
                    currency: 'INR',
                    seller: 'DC Books',
                    physicalLocation: 'Shelf A1',
                    barcode: '9788126400010',
                    book: {
                      id: 'book-1',
                      title: 'Khasakkinte Itihasam',
                      authors: [{ id: 'a1', name: 'O. V. Vijayan' }],
                    },
                    edition: { id: 'ed-1', cover: { url: null, isFallback: true } },
                    activeLoan: {
                      id: 'loan-1',
                      borrowerAlias: 'Ananya',
                      hasPrivateContact: true,
                      isActive: true,
                      isOverdue: true,
                    },
                  },
                  {
                    id: 'copy-2',
                    editionId: 'ed-1',
                    bookId: 'book-1',
                    ownershipType: 'owned',
                    copyLabel: 'Travel Copy',
                    condition: 'good',
                    purchasePrice: 12,
                    currency: 'USD',
                    physicalLocation: 'Backpack',
                    book: {
                      id: 'book-1',
                      title: 'Khasakkinte Itihasam',
                      authors: [{ id: 'a1', name: 'O. V. Vijayan' }],
                    },
                    edition: { id: 'ed-1', cover: { url: null, isFallback: true } },
                    activeLoan: null,
                  },
                ],
                summary: {
                  counts: {
                    totalCopies: 2,
                    owned: 2,
                    borrowed: 0,
                    wishlist: 0,
                    activeLoans: 1,
                    overdueLoans: 1,
                  },
                  spendByCurrency: [
                    { currency: 'INR', totalSpend: 450, itemCount: 1 },
                    { currency: 'USD', totalSpend: 12, itemCount: 1 },
                  ],
                },
              },
              meta: { pagination: { page: 1, limit: 12, total: 2, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/library/loans/loan-1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                loan: {
                  id: 'loan-1',
                  borrowerAlias: 'Ananya',
                  borrowerContact: 'ananya@example.com',
                  hasPrivateContact: true,
                  isActive: true,
                  isOverdue: true,
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/library/loans')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                loans: [
                  {
                    id: 'loan-1',
                    libraryItemId: 'copy-1',
                    borrowerAlias: 'Ananya',
                    hasPrivateContact: true,
                    loanedAt: '2026-10-01T00:00:00.000Z',
                    dueDate: '2026-10-10T00:00:00.000Z',
                    isActive: true,
                    isOverdue: true,
                    libraryItem: {
                      id: 'copy-1',
                      copyLabel: 'Signed Copy',
                      book: { id: 'book-1', title: 'Khasakkinte Itihasam' },
                    },
                  },
                ],
              },
              meta: { pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    renderPhysicalLibrary();

    expect(await screen.findByText('Signed Copy')).toBeInTheDocument();
    expect(screen.getByText('Travel Copy')).toBeInTheDocument();
    const summaryRegion = screen.getByLabelText('Physical collection summary');
    expect(within(summaryRegion).getByText(/INR 450\.00/)).toBeInTheDocument();
    expect(within(summaryRegion).getByText(/USD 12\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Overdue: Ananya/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check Out' })).toBeInTheDocument();

    // Open Add Physical Copy modal and verify manual barcode fallback input is present
    fireEvent.click(screen.getByRole('button', { name: 'Add Physical Copy' }));
    expect(await screen.findByLabelText(/Barcode \/ ISBN/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Switch to Loans Ledger tab and reveal private contact on owner detail lookup
    fireEvent.click(screen.getByRole('button', { name: /Loans Ledger/i }));
    const viewContactBtn = await screen.findByRole('button', { name: 'View Contact' });
    fireEvent.click(viewContactBtn);

    await waitFor(() => {
      expect(screen.getByText('ananya@example.com')).toBeInTheDocument();
    });
  });
});
