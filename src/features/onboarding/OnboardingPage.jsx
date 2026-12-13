import {
  Alert,
  Button,
  Card,
  Form,
  InputNumber,
  Radio,
  Select,
  Space,
  Switch,
  Typography,
} from 'antd';
import { Check, SkipForward } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CozyCornerBackdrop } from '../../components/CozyCornerBackdrop.jsx';
import { ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import {
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  getDetectedTimeZone,
  getTimeZoneOptions,
} from './preferencesOptions.js';
import {
  usePreferencesQuery,
  useSkipOnboardingMutation,
  useUpdatePreferencesMutation,
} from './usePreferences.js';

export function OnboardingPage() {
  useDocumentTitle('Onboarding');
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const prefsQuery = usePreferencesQuery();
  const updateMutation = useUpdatePreferencesMutation();
  const skipMutation = useSkipOnboardingMutation();

  const savedPrefs = prefsQuery.data?.data?.preferences;

  useEffect(() => {
    if (!savedPrefs) return;
    form.setFieldsValue({
      languages: savedPrefs.languages ?? [],
      genres: savedPrefs.genres ?? [],
      timezone:
        savedPrefs.timezone && savedPrefs.timezone !== 'UTC'
          ? savedPrefs.timezone
          : getDetectedTimeZone(),
      dailyMinutesGoal: savedPrefs.dailyMinutesGoal ?? 20,
      yearlyBooksGoal: savedPrefs.yearlyBooksGoal ?? 12,
      profileVisibility: savedPrefs.privacy?.profileVisibility ?? 'private',
      showReadingActivity: Boolean(savedPrefs.privacy?.showReadingActivity),
      theme: savedPrefs.appearance?.theme ?? 'light',
      reducedMotion: savedPrefs.appearance?.reducedMotion ?? 'system',
    });
  }, [form, savedPrefs]);

  if (prefsQuery.isLoading) {
    return <LoadingState message="Loading your preferences..." />;
  }

  if (prefsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load onboarding settings"
        description={prefsQuery.error?.message}
        onRetry={() => prefsQuery.refetch()}
      />
    );
  }

  const handleFinish = async (values) => {
    try {
      await updateMutation.mutateAsync({
        languages: values.languages ?? [],
        genres: values.genres ?? [],
        timezone: values.timezone,
        dailyMinutesGoal: Number(values.dailyMinutesGoal),
        yearlyBooksGoal: Number(values.yearlyBooksGoal),
        privacy: {
          profileVisibility: values.profileVisibility,
          showReadingActivity: Boolean(values.showReadingActivity),
        },
        appearance: {
          theme: values.theme,
          reducedMotion: values.reducedMotion,
        },
        completeOnboarding: true,
      });
      navigate('/', { replace: true });
    } catch {
      // Handled via updateMutation.error
    }
  };

  const handleSkip = async () => {
    try {
      await skipMutation.mutateAsync();
      navigate('/', { replace: true });
    } catch {
      // Handled via skipMutation.error
    }
  };

  const tzOptions = getTimeZoneOptions(savedPrefs?.timezone);

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ flex: '1 1 260px' }}>
            <Typography.Title level={2} style={{ marginBottom: '6px' }}>
              Set up your Cozy Corner
            </Typography.Title>
            <Typography.Text type="secondary">
              Personalize your languages, genres, reading goals, privacy, and theme. You can skip
              now or edit anytime in Profile.
            </Typography.Text>
          </div>
          <CozyCornerBackdrop compact />
        </div>
      </Card>

      {(updateMutation.isError || skipMutation.isError) && (
        <Alert
          type="error"
          showIcon
          title="Could not save preferences"
          description={updateMutation.error?.message || skipMutation.error?.message}
        />
      )}

      <Card>
        <Form form={form} layout="vertical" onFinish={handleFinish} requiredMark={false}>
          <Form.Item label="Reading languages" name="languages">
            <Select
              mode="tags"
              options={LANGUAGE_OPTIONS}
              placeholder="Select or type languages (e.g., English, Malayalam)"
              aria-label="Reading languages"
            />
          </Form.Item>

          <Form.Item label="Favorite genres" name="genres">
            <Select
              mode="tags"
              options={GENRE_OPTIONS}
              placeholder="Select or type favorite genres"
              aria-label="Favorite genres"
            />
          </Form.Item>

          <Form.Item
            label="Time zone"
            name="timezone"
            rules={[{ required: true, message: 'Select your time zone.' }]}
          >
            <Select
              showSearch
              options={tzOptions}
              placeholder="Select IANA time zone"
              aria-label="Time zone"
            />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}
          >
            <Form.Item
              label="Daily reading goal (minutes)"
              name="dailyMinutesGoal"
              rules={[{ required: true, message: 'Enter daily minutes goal.' }]}
            >
              <InputNumber min={5} max={600} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              label="Yearly book goal"
              name="yearlyBooksGoal"
              rules={[{ required: true, message: 'Enter yearly book goal.' }]}
            >
              <InputNumber min={1} max={500} style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <Form.Item label="Default profile visibility" name="profileVisibility">
            <Radio.Group>
              <Radio value="private">Private</Radio>
              <Radio value="followers">Followers</Radio>
              <Radio value="public">Public</Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            label="Share reading activity updates"
            name="showReadingActivity"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item label="Color theme" name="theme">
            <Radio.Group>
              <Radio value="light">Cozy Ivory (Light)</Radio>
              <Radio value="dark">Evening Study (Dark)</Radio>
              <Radio value="system">System</Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item label="Motion preference" name="reducedMotion">
            <Radio.Group>
              <Radio value="system">System</Radio>
              <Radio value="reduce">Reduced motion</Radio>
              <Radio value="no-preference">Full motion</Radio>
            </Radio.Group>
          </Form.Item>

          <Space wrap>
            <Button
              type="primary"
              htmlType="submit"
              icon={<Check size={16} aria-hidden="true" />}
              loading={updateMutation.isPending}
            >
              Save &amp; Finish
            </Button>
            <Button
              type="default"
              icon={<SkipForward size={16} aria-hidden="true" />}
              onClick={handleSkip}
              loading={skipMutation.isPending}
            >
              Skip for now
            </Button>
          </Space>
        </Form>
      </Card>
    </Space>
  );
}
