import {
  Alert,
  Button,
  Card,
  Input,
  InputNumber,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { BookOpen, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMyBooksQuery } from '../library/useLibrary.js';
import {
  useAiStatusQuery,
  useGenerateAiDiscussionMutation,
  useGenerateAiReadingPlanMutation,
  useUpdateAiPreferencesMutation,
} from './useAiAndPremium.js';

export function AiAssistantPage() {
  useDocumentTitle('AI Reading Companion — Readora');

  const statusQuery = useAiStatusQuery();
  const myBooksQuery = useMyBooksQuery({ limit: 50 });
  const updatePrefsMutation = useUpdateAiPreferencesMutation();
  const planMutation = useGenerateAiReadingPlanMutation();
  const discussionMutation = useGenerateAiDiscussionMutation();

  const [targetDays, setTargetDays] = useState(14);
  const [targetMinutes, setTargetMinutes] = useState(25);
  const [planPrompt, setPlanPrompt] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [question, setQuestion] = useState('');
  const [spoilerCeiling, setSpoilerCeiling] = useState(0);
  const [planResult, setPlanResult] = useState(null);
  const [discussionResult, setDiscussionResult] = useState(null);
  const [feedback, setFeedback] = useState(null);

  if (statusQuery.isLoading) {
    return <LoadingState message="Loading AI companion preferences & status..." />;
  }

  if (statusQuery.isError) {
    return (
      <ErrorState
        title="Unable to load AI assistant status"
        description={statusQuery.error?.message}
        onRetry={() => statusQuery.refetch()}
      />
    );
  }

  const info = statusQuery.data?.data;
  const adapter = info?.adapter || {};
  const settings = info?.aiSettings || {};
  const quota = info?.quota || {};
  const isPremium = Boolean(info?.isPremium);
  const myBooks = myBooksQuery.data?.data?.items || [];
  const effectiveBookId = selectedBookId || myBooks[0]?.bookId || '';

  const canInvokeAi = Boolean(adapter.enabled && isPremium && settings.optInEnabled);

  const handleTogglePref = async (patch) => {
    setFeedback(null);
    try {
      await updatePrefsMutation.mutateAsync({ ...patch, acceptPrivacyNotice: true });
      setFeedback({ type: 'success', text: 'AI privacy preferences updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update preferences.' });
    }
  };

  const handlePlanSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await planMutation.mutateAsync({
        targetDays: Number(targetDays || 14),
        targetMinutesPerDay: Number(targetMinutes || 25),
        ...(effectiveBookId ? { focusBookId: effectiveBookId } : {}),
        ...(planPrompt.trim() ? { userNotesPrompt: planPrompt.trim() } : {}),
      });
      setPlanResult(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to generate AI reading plan.' });
    }
  };

  const handleDiscussionSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!effectiveBookId) {
      setFeedback({ type: 'warning', text: 'Add a book to your library first.' });
      return;
    }
    try {
      const res = await discussionMutation.mutateAsync({
        bookId: effectiveBookId,
        question: question.trim(),
        spoilerMaxPercent: Number(spoilerCeiling),
        includeMyNotes: true,
      });
      setDiscussionResult(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to generate AI discussion.' });
    }
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <Typography.Title level={2} style={{ marginBottom: '4px' }}>
            <Sparkles size={20} style={{ marginRight: '8px' }} aria-hidden="true" />
            Optional AI Reading Companion
          </Typography.Title>
          <Typography.Text type="secondary">
            Opt-in, spoiler-safe reading planner and cited discussions grounded only in your notes &amp;
            permitted metadata.
          </Typography.Text>
        </div>
        <Space wrap>
          <Tag color={isPremium ? 'gold' : 'default'}>
            {isPremium ? 'Studio Premium Active' : 'Free Tier'}
          </Tag>
          <Tag color={adapter.enabled ? 'green' : 'orange'}>
            {adapter.enabled ? `Provider: ${adapter.model}` : 'AI Safely Disabled (No Key)'}
          </Tag>
        </Space>
      </div>

      <Alert
        type="info"
        showIcon
        icon={<ShieldCheck size={16} aria-hidden="true" />}
        title="AI Privacy Notice & Grounding Guarantee"
        description={
          adapter.privacyNotice ||
          'AI is strictly opt-in. Only opted-in user notes and permitted book metadata are processed; no passwords or private loans are shared, spoilers stay blocked, and unverified facts are never invented.'
        }
      />

      {!adapter.enabled ? (
        <Alert
          type="warning"
          showIcon
          title="AI Assistant Safely Disabled"
          description="No AI provider API key is configured on the server. Free reading tracking, goals, stats, and community features remain completely active."
        />
      ) : null}

      {!isPremium ? (
        <Alert
          type="warning"
          showIcon
          icon={<Lock size={16} aria-hidden="true" />}
          title="Readora Studio Entitlement Required"
          description="AI reading planner and discussions require an active server-verified Premium entitlement. Core timer, shelves, stats, community, and achievements remain free forever."
          action={
            <Link to="/premium">
              <Button size="small" type="primary">
                View Readora Studio
              </Button>
            </Link>
          }
        />
      ) : null}

      {feedback ? <Alert type={feedback.type} showIcon title={feedback.text} /> : null}

      <Card size="small" title="Opt-In Controls & Daily Rate/Token Budget">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <Space>
              <Switch
                aria-label="Enable opt-in AI assistant"
                checked={Boolean(settings.optInEnabled)}
                loading={updatePrefsMutation.isPending}
                onChange={(checked) => handleTogglePref({ optInEnabled: checked })}
              />
              <span>Opt in to AI reading planner &amp; discussions</span>
            </Space>

            <Space>
              <Switch
                aria-label="Include my opted-in notes"
                checked={Boolean(settings.allowUserNotesContext)}
                loading={updatePrefsMutation.isPending}
                onChange={(checked) => handleTogglePref({ allowUserNotesContext: checked })}
              />
              <span>Include my non-spoiler notes as context</span>
            </Space>

            <Space>
              <Switch
                aria-label="Hide spoilers strictly"
                checked={Boolean(settings.hideSpoilers)}
                loading={updatePrefsMutation.isPending}
                onChange={(checked) => handleTogglePref({ hideSpoilers: checked })}
              />
              <span>Enforce strict spoiler shield</span>
            </Space>
          </div>

          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
            Daily Quota ({quota.dateUtc || 'UTC'}):{' '}
            <strong>
              {quota.requestsUsed ?? 0} / {quota.dailyRequestLimit ?? 15}
            </strong>{' '}
            requests •{' '}
            <strong>
              {quota.tokensUsed ?? 0} / {quota.dailyTokenBudget ?? 12000}
            </strong>{' '}
            tokens
          </Typography.Text>
        </Space>
      </Card>

      <Tabs
        items={[
          {
            key: 'planner',
            label: 'AI Reading Planner',
            children: (
              <Card size="small">
                <form onSubmit={handlePlanSubmit}>
                  <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <label htmlFor="ai-plan-days" style={{ display: 'block', fontWeight: 600 }}>
                          Target Days
                        </label>
                        <InputNumber
                          id="ai-plan-days"
                          min={1}
                          max={365}
                          value={targetDays}
                          onChange={(v) => setTargetDays(v ?? 14)}
                          style={{ width: '100%' }}
                        />
                      </div>
                      <div>
                        <label htmlFor="ai-plan-mins" style={{ display: 'block', fontWeight: 600 }}>
                          Minutes / Day
                        </label>
                        <InputNumber
                          id="ai-plan-mins"
                          min={5}
                          max={300}
                          value={targetMinutes}
                          onChange={(v) => setTargetMinutes(v ?? 25)}
                          style={{ width: '100%' }}
                        />
                      </div>
                      <div>
                        <label htmlFor="ai-plan-book" style={{ display: 'block', fontWeight: 600 }}>
                          Focus Book (Optional)
                        </label>
                        <Select
                          id="ai-plan-book"
                          aria-label="Focus book for AI"
                          value={effectiveBookId || undefined}
                          onChange={setSelectedBookId}
                          allowClear
                          style={{ width: '100%' }}
                          options={myBooks.map((ub) => ({
                            value: ub.bookId,
                            label: ub.book?.title || 'Book',
                          }))}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ai-plan-note" style={{ display: 'block', fontWeight: 600 }}>
                        Your Goal Focus (Optional)
                      </label>
                      <Input.TextArea
                        id="ai-plan-note"
                        rows={2}
                        maxLength={600}
                        placeholder="E.g., Keep weekends lighter while finishing my current cycle."
                        value={planPrompt}
                        onChange={(e) => setPlanPrompt(e.target.value)}
                      />
                    </div>

                    <Button
                      type="primary"
                      htmlType="submit"
                      disabled={!canInvokeAi}
                      loading={planMutation.isPending}
                    >
                      Generate Grounded Reading Plan
                    </Button>

                    {planResult ? (
                      <Card size="small" title="AI Reading Plan Output">
                        <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                            {planResult.planText}
                          </Typography.Paragraph>
                          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                            {planResult.groundingNotice}
                          </Typography.Text>
                          {planResult.citations?.length ? (
                            <Space wrap>
                              {planResult.citations.map((c) => (
                                <Tag key={`${c.type}:${c.id}`} icon={<BookOpen size={12} aria-hidden="true" />}>
                                  {c.label}
                                </Tag>
                              ))}
                            </Space>
                          ) : null}
                        </Space>
                      </Card>
                    ) : null}
                  </Space>
                </form>
              </Card>
            ),
          },
          {
            key: 'discussion',
            label: 'Spoiler-Safe Book Discussions',
            children: (
              <Card size="small">
                <form onSubmit={handleDiscussionSubmit}>
                  <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <label htmlFor="ai-disc-book" style={{ display: 'block', fontWeight: 600 }}>
                          Book from Library
                        </label>
                        <Select
                          id="ai-disc-book"
                          aria-label="Discussion book"
                          value={effectiveBookId || undefined}
                          onChange={setSelectedBookId}
                          style={{ width: '100%' }}
                          options={myBooks.map((ub) => ({
                            value: ub.bookId,
                            label: ub.book?.title || 'Book',
                          }))}
                        />
                      </div>
                      <div>
                        <label htmlFor="ai-spoiler-pct" style={{ display: 'block', fontWeight: 600 }}>
                          Spoiler Ceiling (%)
                        </label>
                        <InputNumber
                          id="ai-spoiler-pct"
                          min={0}
                          max={100}
                          value={spoilerCeiling}
                          onChange={(v) => setSpoilerCeiling(v ?? 0)}
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ai-disc-question" style={{ display: 'block', fontWeight: 600 }}>
                        Discussion Question
                      </label>
                      <Input.TextArea
                        id="ai-disc-question"
                        rows={3}
                        maxLength={600}
                        placeholder="Ask about themes or reflect on your saved non-spoiler notes..."
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                      />
                    </div>

                    <Button
                      type="primary"
                      htmlType="submit"
                      disabled={!canInvokeAi || !question.trim()}
                      loading={discussionMutation.isPending}
                    >
                      Ask Grounded Discussion Companion
                    </Button>

                    {discussionResult ? (
                      <Card size="small" title="Discussion Response">
                        <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                          <Space wrap>
                            {discussionResult.spoilerShieldApplied ? (
                              <Tag color="green">Spoiler Shield Active</Tag>
                            ) : null}
                            <Tag>{discussionResult.tokensUsed} tokens</Tag>
                          </Space>
                          <Typography.Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                            {discussionResult.answer}
                          </Typography.Paragraph>
                          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                            {discussionResult.groundingNotice}
                          </Typography.Text>
                          {discussionResult.citations?.length ? (
                            <Space wrap>
                              {discussionResult.citations.map((c) => (
                                <Tag key={`${c.type}:${c.id}`}>{c.label}</Tag>
                              ))}
                            </Space>
                          ) : null}
                        </Space>
                      </Card>
                    ) : null}
                  </Space>
                </form>
              </Card>
            ),
          },
        ]}
      />
    </Space>
  );
}
