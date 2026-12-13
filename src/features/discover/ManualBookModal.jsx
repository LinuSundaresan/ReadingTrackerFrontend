import {
  Alert,
  Button,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Switch,
} from 'antd';
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '../onboarding/preferencesOptions.js';
import { useCreateBookMutation } from './useCatalogue.js';
import { MOOD_OPTIONS } from './useDiscovery.js';

const FORMAT_OPTIONS = [
  { label: 'Paperback', value: 'paperback' },
  { label: 'Hardcover', value: 'hardcover' },
  { label: 'E-book', value: 'ebook' },
  { label: 'Audiobook', value: 'audiobook' },
  { label: 'Unknown', value: 'unknown' },
];

export function ManualBookModal({ open, onClose, onCreated }) {
  const [form] = Form.useForm();
  const createBookMutation = useCreateBookMutation();

  const handleFinish = async (values) => {
    const authors = String(values.authorsText || '')
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const payload = {
      title: values.title,
      subtitle: values.subtitle || null,
      authors,
      description: values.description || null,
      language: values.language || 'English',
      languages: values.language ? [values.language] : ['English'],
      genres: values.genres ?? [],
      moods: values.moods ?? [],
      ...(values.authorCountry
        ? {
            authorCountry: values.authorCountry,
            authorNationalityVerified: Boolean(values.authorNationalityVerified),
          }
        : {}),
      publishedYear: values.publishedYear ?? null,
      isbn: values.isbn || null,
      publisher: values.publisher || null,
      pageCount: values.pageCount ?? null,
      format: values.format || 'paperback',
      audioDurationSeconds: values.audioDurationSeconds ?? null,
      isRegionalSubmission: Boolean(values.isRegionalSubmission),
      ...(values.coverUrl
        ? {
            cover: {
              url: values.coverUrl,
              source: 'manual',
              license: 'user_provided',
              attribution: values.coverAttribution || 'User-provided cover metadata',
            },
          }
        : {}),
    };

    try {
      const response = await createBookMutation.mutateAsync(payload);
      form.resetFields();
      onCreated?.(response.data);
      onClose();
    } catch {
      // Error surfaced via createBookMutation.error
    }
  };

  return (
    <Modal
      open={open}
      title="Add Book or Regional Edition"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={620}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {createBookMutation.isError && (
          <Alert
            type="error"
            showIcon
            title={createBookMutation.error?.code || 'Could not create book'}
            description={createBookMutation.error?.message}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          initialValues={{
            language: 'Malayalam',
            format: 'paperback',
            isRegionalSubmission: true,
          }}
          requiredMark={false}
        >
          <Form.Item
            label="Title"
            name="title"
            rules={[{ required: true, message: 'Enter the book title.' }]}
          >
            <Input placeholder="e.g., Khasakkinte Itihasam" />
          </Form.Item>

          <Form.Item label="Subtitle" name="subtitle">
            <Input placeholder="Optional subtitle" />
          </Form.Item>

          <Form.Item
            label="Authors (comma-separated)"
            name="authorsText"
            rules={[{ required: true, message: 'Enter at least one author.' }]}
          >
            <Input placeholder="e.g., O. V. Vijayan" />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item
              label="Language"
              name="language"
              rules={[{ required: true, message: 'Select a language.' }]}
            >
              <Select showSearch options={LANGUAGE_OPTIONS} aria-label="Language" />
            </Form.Item>

            <Form.Item label="Format" name="format">
              <Select options={FORMAT_OPTIONS} aria-label="Format" />
            </Form.Item>
          </div>

          <Form.Item label="Genres" name="genres">
            <Select
              mode="tags"
              options={GENRE_OPTIONS}
              placeholder="Select or add genres"
              aria-label="Genres"
            />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Moods (optional)" name="moods">
              <Select
                mode="multiple"
                options={MOOD_OPTIONS}
                placeholder="Select moods"
                aria-label="Moods"
              />
            </Form.Item>
            <Form.Item label="Author Country (optional)" name="authorCountry">
              <Input placeholder="e.g., India" />
            </Form.Item>
            <Form.Item
              label="Verify Author Country"
              name="authorNationalityVerified"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="ISBN-10 or ISBN-13 (optional)" name="isbn">
              <Input placeholder="978-..." />
            </Form.Item>

            <Form.Item label="Publisher" name="publisher">
              <Input placeholder="e.g., DC Books" />
            </Form.Item>

            <Form.Item label="Page count" name="pageCount">
              <InputNumber min={1} max={50000} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item label="Audio duration (seconds)" name="audioDurationSeconds">
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <Form.Item label="Cover image URL (optional)" name="coverUrl">
            <Input placeholder="https://..." />
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} placeholder="Short summary or regional notes" />
          </Form.Item>

          <Form.Item
            label="Regional / Malayalam submission (queues for admin review)"
            name="isRegionalSubmission"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={createBookMutation.isPending}>
              Save to Catalogue
            </Button>
            <Button onClick={onClose}>Cancel</Button>
          </Space>
        </Form>
      </Space>
    </Modal>
  );
}
