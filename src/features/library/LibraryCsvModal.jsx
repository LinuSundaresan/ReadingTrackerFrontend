import { Alert, Button, Input, Modal, Space, Tag, Typography } from 'antd';
import { Download, Upload } from 'lucide-react';
import { useState } from 'react';
import { downloadLibraryExport, useImportBooksMutation } from './useLibrary.js';

export function LibraryCsvModal({ open, onClose }) {
  const [csvContent, setCsvContent] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [exportError, setExportError] = useState(null);
  const importMutation = useImportBooksMutation();

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvContent(String(reader.result || ''));
      setPreviewData(null);
    };
    reader.readAsText(file);
  };

  const handlePreview = async () => {
    try {
      const response = await importMutation.mutateAsync({
        csvContent,
        mode: 'preview',
      });
      setPreviewData(response.data);
    } catch {
      // Surfacing via importMutation.error
    }
  };

  const handleCommit = async () => {
    try {
      const response = await importMutation.mutateAsync({
        csvContent,
        mode: 'commit',
      });
      setPreviewData(response.data);
    } catch {
      // Surfacing via importMutation.error
    }
  };

  const handleExport = async (format) => {
    setExportError(null);
    try {
      await downloadLibraryExport(format);
    } catch (error) {
      setExportError(error?.message || 'Export failed.');
    }
  };

  return (
    <Modal
      open={open}
      title="Import & Export Library (CSV / JSON)"
      onCancel={onClose}
      footer={null}
      width={680}
      destroyOnHidden
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <div>
          <Typography.Title level={5} style={{ marginBottom: '6px' }}>
            Export your library
          </Typography.Title>
          <Space wrap>
            <Button
              icon={<Download size={14} aria-hidden="true" />}
              onClick={() => handleExport('csv')}
            >
              Export CSV
            </Button>
            <Button
              icon={<Download size={14} aria-hidden="true" />}
              onClick={() => handleExport('json')}
            >
              Export JSON
            </Button>
          </Space>
          {exportError && (
            <Alert type="error" showIcon title={exportError} style={{ marginTop: '8px' }} />
          )}
        </div>

        <div>
          <Typography.Title level={5} style={{ marginBottom: '6px' }}>
            Import Goodreads / Readora CSV
          </Typography.Title>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '8px' }}>
            Supports Title, Author, ISBN/ISBN13, Exclusive Shelf, and Bookshelves columns.
            Preview first to inspect duplicates and row errors.
          </Typography.Text>

          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Upload CSV file"
            onChange={handleFileChange}
            style={{ marginBottom: '10px', display: 'block' }}
          />

          <Input.TextArea
            rows={5}
            value={csvContent}
            onChange={(e) => {
              setCsvContent(e.target.value);
              setPreviewData(null);
            }}
            placeholder={'Title,Author,ISBN13,Exclusive Shelf,Bookshelves\nThe Hobbit,J.R.R. Tolkien,9780547928227,read,favorites;fantasy'}
            aria-label="CSV content"
          />
        </div>

        <Space wrap>
          <Button
            onClick={handlePreview}
            disabled={!csvContent.trim()}
            loading={importMutation.isPending}
          >
            Preview Import
          </Button>
          <Button
            type="primary"
            icon={<Upload size={14} aria-hidden="true" />}
            onClick={handleCommit}
            disabled={!csvContent.trim() || !previewData || previewData.mode === 'commit'}
            loading={importMutation.isPending}
          >
            Confirm Import
          </Button>
        </Space>

        {importMutation.isError && (
          <Alert
            type="error"
            showIcon
            title="Import failed"
            description={importMutation.error?.message}
          />
        )}

        {previewData && (
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            <Alert
              type={previewData.summary.errorCount > 0 ? 'warning' : 'success'}
              showIcon
              title={
                previewData.mode === 'preview'
                  ? `Preview: ${previewData.summary.toCreateCount} new, ${previewData.summary.alreadyInLibraryCount} existing, ${previewData.summary.errorCount} row errors`
                  : `Imported: ${previewData.summary.createdInLibraryCount} added, ${previewData.summary.updatedOrExistingCount} updated, ${previewData.summary.errorCount} row errors`
              }
            />

            {previewData.errors?.length > 0 && (
              <ul aria-label="CSV row errors" style={{ margin: 0, paddingLeft: '18px' }}>
                {previewData.errors.map((err, idx) => (
                  <li key={`${err.rowNumber}-${idx}`}>
                    Row {err.rowNumber}: {err.message}
                  </li>
                ))}
              </ul>
            )}

            {previewData.rows?.length > 0 && (
              <ul aria-label="CSV preview rows" style={{ margin: 0, paddingLeft: '18px' }}>
                {previewData.rows.slice(0, 10).map((row) => (
                  <li key={row.rowNumber}>
                    <strong>{row.title}</strong> ({row.authors.join(', ')}) —{' '}
                    <Tag>{row.status}</Tag>
                    <Tag color={row.action === 'create' ? 'green' : 'blue'}>{row.action}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </Space>
        )}
      </Space>
    </Modal>
  );
}
