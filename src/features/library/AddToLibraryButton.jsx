import { Alert, Button, Select, Space } from 'antd';
import { BookmarkPlus, Check } from 'lucide-react';
import { useState } from 'react';
import { STATUS_OPTIONS, useAddMyBookMutation } from './useLibrary.js';

/**
 * Reusable action control to add a catalogued book into personal reading statuses.
 */
export function AddToLibraryButton({
  bookId,
  selectedEditionId = null,
  isInLibrary = false,
  size = 'small',
}) {
  const [selectedStatus, setSelectedStatus] = useState('want_to_read');
  const [addedStatus, setAddedStatus] = useState(null);
  const addBookMutation = useAddMyBookMutation();
  const resolvedInLibrary = Boolean(addedStatus || isInLibrary);

  const handleAdd = async () => {
    try {
      await addBookMutation.mutateAsync({
        bookId,
        selectedEditionId,
        status: selectedStatus,
      });
      setAddedStatus(selectedStatus);
    } catch {
      // Surfacing via addBookMutation.error
    }
  };

  return (
    <Space orientation="vertical" size="small">
      <Space wrap size="small">
        <Select
          size={size}
          value={selectedStatus}
          onChange={(val) => setSelectedStatus(val)}
          options={STATUS_OPTIONS}
          aria-label="Choose reading status"
          style={{ minWidth: '146px' }}
        />
        <Button
          size={size}
          type={resolvedInLibrary ? 'default' : 'primary'}
          icon={
            resolvedInLibrary ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <BookmarkPlus size={14} aria-hidden="true" />
            )
          }
          onClick={handleAdd}
          loading={addBookMutation.isPending}
        >
          {resolvedInLibrary ? 'In Library' : 'Add to Library'}
        </Button>
      </Space>

      {addBookMutation.isError && (
        <Alert
          type="error"
          showIcon
          title={addBookMutation.error?.message || 'Could not add book to library'}
        />
      )}
    </Space>
  );
}
