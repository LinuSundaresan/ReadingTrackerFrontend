import { Alert, Button, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { Camera, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useBookEditionsQuery, useBookSearchQuery } from '../discover/useCatalogue.js';
import { CONDITION_OPTIONS, OWNERSHIP_OPTIONS } from './usePhysicalLibrary.js';

const COMMON_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];

function toDateInputValue(isoValue) {
  if (!isoValue) return '';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function CopyFormBody({ editingItem = null, onClose, onSubmit, isPending = false }) {
  const isEditing = Boolean(editingItem);
  const [bookQuery, setBookQuery] = useState('');
  const [selectedBookId, setSelectedBookId] = useState(() => editingItem?.bookId || '');
  const [editionId, setEditionId] = useState(() => editingItem?.editionId || '');
  const [ownershipType, setOwnershipType] = useState(() => editingItem?.ownershipType || 'owned');
  const [copyLabel, setCopyLabel] = useState(() => editingItem?.copyLabel || '');
  const [condition, setCondition] = useState(() => editingItem?.condition || 'good');
  const [purchaseDate, setPurchaseDate] = useState(() =>
    editingItem ? toDateInputValue(editingItem.purchaseDate) : '',
  );
  const [purchasePrice, setPurchasePrice] = useState(() => editingItem?.purchasePrice ?? null);
  const [currency, setCurrency] = useState(() => editingItem?.currency || 'INR');
  const [seller, setSeller] = useState(() => editingItem?.seller || '');
  const [physicalLocation, setPhysicalLocation] = useState(
    () => editingItem?.physicalLocation || '',
  );
  const [barcode, setBarcode] = useState(() => editingItem?.barcode || '');
  const [barcodeEdited, setBarcodeEdited] = useState(() => Boolean(editingItem?.barcode));
  const [notes, setNotes] = useState(() => editingItem?.notes || '');
  const [scanStatus, setScanStatus] = useState('');
  const [formError, setFormError] = useState('');

  const trimmedQuery = bookQuery.trim();
  const searchQuery = useBookSearchQuery({
    q: trimmedQuery,
    source: 'local',
    limit: 8,
  });
  const localBooks = trimmedQuery ? searchQuery.data?.data?.localItems || [] : [];

  const editionsQuery = useBookEditionsQuery(selectedBookId);
  const editions = useMemo(
    () => editionsQuery.data?.data?.editions || [],
    [editionsQuery.data],
  );

  const selectedEdition =
    editions.find((e) => e.id === editionId) || (!isEditing ? editions[0] : null) || null;
  const resolvedEditionId = editionId || selectedEdition?.id || '';
  const resolvedBarcode = barcodeEdited ? barcode : barcode || selectedEdition?.isbn13 || '';

  const handleBarcodeImageScan = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (typeof window === 'undefined' || typeof window.BarcodeDetector !== 'function') {
      setScanStatus(
        'Native BarcodeDetector is unavailable in this browser. Enter the ISBN or barcode manually below.',
      );
      return;
    }

    try {
      const detector = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'code_128'],
      });
      const bitmap = await window.createImageBitmap(file);
      const codes = await detector.detect(bitmap);
      if (codes.length > 0 && codes[0].rawValue) {
        const scanned = codes[0].rawValue.trim();
        setBarcodeEdited(true);
        setBarcode(scanned);
        setBookQuery(scanned);
        setScanStatus(`Detected barcode ${scanned}. Catalogue lookup updated.`);
      } else {
        setScanStatus('No barcode could be detected in that image. Enter it manually below.');
      }
    } catch {
      setScanStatus('Barcode scan failed on this image. Please type the ISBN/barcode manually.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!isEditing && !resolvedEditionId) {
      setFormError('Search and select a book edition before adding a physical copy.');
      return;
    }
    if (purchasePrice !== null && purchasePrice !== undefined && !currency.trim()) {
      setFormError('Select or enter a 3-letter currency code when purchase price is set.');
      return;
    }

    const payload = {
      ...(isEditing ? {} : { editionId: resolvedEditionId }),
      ownershipType,
      copyLabel: copyLabel.trim() || null,
      condition,
      purchaseDate: purchaseDate ? new Date(`${purchaseDate}T00:00:00.000Z`).toISOString() : null,
      purchasePrice: purchasePrice === '' || purchasePrice === null ? null : Number(purchasePrice),
      currency:
        purchasePrice === '' || purchasePrice === null ? null : currency.trim().toUpperCase(),
      seller: seller.trim() || null,
      physicalLocation: physicalLocation.trim() || null,
      barcode: resolvedBarcode.trim() || null,
      notes: notes.trim() || null,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setFormError(err?.message || 'Unable to save this physical copy.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon message={formError} /> : null}

        {!isEditing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label htmlFor="copy-catalogue-search" style={{ fontWeight: 600 }}>
              Find Book &amp; Edition in Catalogue
            </label>
            <Input
              id="copy-catalogue-search"
              prefix={<Search size={14} aria-hidden="true" />}
              placeholder="Search by title, author, or ISBN-13..."
              value={bookQuery}
              onChange={(e) => setBookQuery(e.target.value)}
              allowClear
            />

            {trimmedQuery ? (
              <Select
                aria-label="Select catalogue book"
                placeholder={
                  searchQuery.isLoading
                    ? 'Searching catalogue...'
                    : localBooks.length
                      ? 'Choose a matching book'
                      : 'No matching books found'
                }
                value={selectedBookId || undefined}
                onChange={(val) => {
                  setSelectedBookId(val);
                  setEditionId('');
                }}
                options={localBooks.map((book) => ({
                  value: book.id,
                  label: `${book.title}${
                    book.authors?.length
                      ? ` — ${book.authors.map((a) => a.name).join(', ')}`
                      : ''
                  }`,
                }))}
                style={{ width: '100%' }}
              />
            ) : null}

            {selectedBookId ? (
              <div>
                <label
                  htmlFor="copy-edition-select"
                  style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
                >
                  Edition
                </label>
                <Select
                  id="copy-edition-select"
                  aria-label="Select edition"
                  value={resolvedEditionId || undefined}
                  onChange={(val) => setEditionId(val)}
                  placeholder={editionsQuery.isLoading ? 'Loading editions...' : 'Select edition'}
                  options={editions.map((ed) => ({
                    value: ed.id,
                    label: `${ed.format || 'edition'}${ed.isbn13 ? ` • ISBN ${ed.isbn13}` : ''}${
                      ed.publisher ? ` • ${ed.publisher}` : ''
                    }`,
                  }))}
                  style={{ width: '100%' }}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <Typography.Text type="secondary">
            Copy of <strong>{editingItem.book?.title || 'Catalogue Book'}</strong>
            {editingItem.edition?.isbn13 ? ` (ISBN ${editingItem.edition.isbn13})` : ''}
          </Typography.Text>
        )}

        {/* Barcode Scan + Manual Fallback */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="copy-barcode-input" style={{ fontWeight: 600 }}>
            Barcode / ISBN (Scan Image or Manual Fallback)
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Input
              id="copy-barcode-input"
              placeholder="Scan or enter barcode / ISBN manually"
              value={resolvedBarcode}
              onChange={(e) => {
                setBarcodeEdited(true);
                setBarcode(e.target.value);
              }}
              style={{ flex: 1, minWidth: '200px' }}
            />
            <Button
              icon={<Camera size={14} aria-hidden="true" />}
              onClick={() => document.getElementById('copy-barcode-file')?.click()}
            >
              Scan Barcode Image
            </Button>
            <input
              id="copy-barcode-file"
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={handleBarcodeImageScan}
            />
          </div>
          {scanStatus ? (
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {scanStatus}
            </Typography.Text>
          ) : null}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="copy-ownership-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Ownership
            </label>
            <Select
              id="copy-ownership-select"
              aria-label="Ownership type"
              value={ownershipType}
              onChange={setOwnershipType}
              options={OWNERSHIP_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="copy-condition-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Condition
            </label>
            <Select
              id="copy-condition-select"
              aria-label="Copy condition"
              value={condition}
              onChange={setCondition}
              options={CONDITION_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="copy-label-input"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Copy Label
            </label>
            <Input
              id="copy-label-input"
              placeholder="e.g., Signed Copy #1"
              value={copyLabel}
              onChange={(e) => setCopyLabel(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="copy-price-input"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Purchase Price
            </label>
            <InputNumber
              id="copy-price-input"
              min={0}
              precision={2}
              placeholder="0.00"
              value={purchasePrice}
              onChange={(val) => setPurchasePrice(val)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="copy-currency-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Currency
            </label>
            <Select
              id="copy-currency-select"
              aria-label="Currency"
              value={currency}
              onChange={setCurrency}
              options={COMMON_CURRENCIES.map((code) => ({ value: code, label: code }))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="copy-purchase-date"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Purchase Date
            </label>
            <Input
              id="copy-purchase-date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="copy-seller-input"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Seller / Store
            </label>
            <Input
              id="copy-seller-input"
              placeholder="e.g., DC Books Kochi"
              value={seller}
              onChange={(e) => setSeller(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="copy-location-input"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Physical Location
            </label>
            <Input
              id="copy-location-input"
              placeholder="e.g., Living Room Shelf B2"
              value={physicalLocation}
              onChange={(e) => setPhysicalLocation(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="copy-notes-input"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Copy Notes
          </label>
          <Input.TextArea
            id="copy-notes-input"
            rows={2}
            placeholder="Inscription, dust jacket status, or gift provenance..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            {isEditing ? 'Save Changes' : 'Add Copy'}
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function CopyFormModal({
  open,
  editingItem = null,
  onClose,
  onSubmit,
  isPending = false,
}) {
  return (
    <Modal
      open={open}
      title={editingItem ? 'Edit Physical Copy' : 'Add Physical Copy'}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={620}
    >
      {open ? (
        <CopyFormBody
          key={editingItem?.id || 'new-copy'}
          editingItem={editingItem}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
