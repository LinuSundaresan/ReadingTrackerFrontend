import { Alert, Button, Card, Popconfirm, Select, Space, Tag, Typography } from 'antd';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import { isNetworkError } from '../../services/offlineSync.js';
import { startAmbientSound, stopAmbientSound, updateAmbientMute } from './ambientAudio.js';
import { FinishSessionModal } from './SessionModals.jsx';
import {
  AMBIENT_OPTIONS,
  computeClientElapsedSeconds,
  formatClock,
  useActiveSessionQuery,
  useCancelSessionMutation,
  useFinishSessionMutation,
  useOfflineTimerActions,
  usePauseSessionMutation,
  useResumeSessionMutation,
  useStartSessionMutation,
} from './useReadingSessions.js';

export function ReadingTimerPanel({
  activeCycles = [],
  onOpenManualModal,
  onFeedback,
}) {
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();
  const activeSessionQuery = useActiveSessionQuery();
  const activeSession = activeSessionQuery.data?.data?.session || null;

  const startMutation = useStartSessionMutation();
  const pauseMutation = usePauseSessionMutation();
  const resumeMutation = useResumeSessionMutation();
  const finishMutation = useFinishSessionMutation();
  const cancelMutation = useCancelSessionMutation();
  const offlineTimer = useOfflineTimerActions();
  const finishLockRef = useRef(false);

  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [mode, setMode] = useState('stopwatch');
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);
  const [ambientSound, setAmbientSound] = useState('none');
  const [muteState, setMuteState] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [timerError, setTimerError] = useState('');

  const resolvedCycleId = selectedCycleId || activeCycles[0]?.id || '';

  // Cross-tab synchronization via BroadcastChannel & localStorage events
  useEffect(() => {
    let channel = null;
    if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function') {
      channel = new window.BroadcastChannel('readora_timer_sync');
      channel.onmessage = () => {
        queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      };
    }

    const onStorage = (event) => {
      if (event.key === 'readora_timer_sync') {
        queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [queryClient]);

  // Display tick only triggers re-calculation from UTC timestamps; elapsed math never accumulates ticks
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return undefined;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeSession]);

  // Stop ambient sound when unmounting or when session closes
  useEffect(() => {
    return () => stopAmbientSound();
  }, []);

  const displaySeconds = computeClientElapsedSeconds(activeSession, nowMs);
  const activeMuteScope = activeSession?.id || 'idle';
  const effectiveMuted =
    muteState?.scope === activeMuteScope
      ? muteState.muted
      : Boolean(activeSession?.isMuted);
  const effectiveSound = activeSession ? activeSession.ambientSound : ambientSound;

  const toggleSoundPlayback = (nextSound, nextMuted) => {
    if (nextSound && nextSound !== 'none' && (!activeSession || activeSession.status === 'active')) {
      startAmbientSound(nextSound, { muted: nextMuted });
    } else {
      stopAmbientSound();
    }
  };

  const handleStart = async () => {
    setTimerError('');
    if (!resolvedCycleId) {
      setTimerError('Start a reading cycle on a book first before launching the timer.');
      return;
    }

    const userTimezone =
      typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC';
    const selectedCycle = activeCycles.find((c) => c.id === resolvedCycleId) || null;
    const startPayload = {
      cycleId: resolvedCycleId,
      mode,
      pomodoroConfig: { focusMinutes: pomodoroMinutes, breakMinutes: 5 },
      ambientSound,
      isMuted: effectiveMuted,
      timezone: userTimezone,
    };

    if (!isOnline) {
      await offlineTimer.startOffline({ ...startPayload, cycle: selectedCycle });
      setNowMs(Date.now());
      toggleSoundPlayback(ambientSound, effectiveMuted);
      onFeedback?.({
        type: 'info',
        text: 'Started reading timer offline using local timestamps. Will reconcile on reconnect.',
      });
      return;
    }

    try {
      await startMutation.mutateAsync(startPayload);
      setNowMs(Date.now());
      toggleSoundPlayback(ambientSound, effectiveMuted);
    } catch (err) {
      if (isNetworkError(err)) {
        await offlineTimer.startOffline({ ...startPayload, cycle: selectedCycle });
        setNowMs(Date.now());
        toggleSoundPlayback(ambientSound, effectiveMuted);
        onFeedback?.({
          type: 'info',
          text: 'Connection lost — started reading timer offline using local timestamps.',
        });
        return;
      }
      setTimerError(err?.message || 'Unable to start reading timer.');
    }
  };

  const handlePause = async () => {
    setTimerError('');
    if (!isOnline || activeSession.offlineOnly) {
      await offlineTimer.pauseOffline(activeSession, { isMuted: effectiveMuted });
      stopAmbientSound();
      return;
    }
    try {
      await pauseMutation.mutateAsync({
        id: activeSession.id,
        expectedVersion: activeSession.version,
        isMuted: effectiveMuted,
      });
      stopAmbientSound();
    } catch (err) {
      if (isNetworkError(err)) {
        await offlineTimer.pauseOffline(activeSession, { isMuted: effectiveMuted });
        stopAmbientSound();
        return;
      }
      setTimerError(err?.message || 'Unable to pause timer.');
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
    }
  };

  const handleResume = async () => {
    setTimerError('');
    if (!isOnline || activeSession.offlineOnly) {
      const res = await offlineTimer.resumeOffline(activeSession, { isMuted: effectiveMuted });
      setNowMs(Date.now());
      const resumed = res?.data?.session;
      toggleSoundPlayback(resumed?.ambientSound || effectiveSound, resumed?.isMuted ?? effectiveMuted);
      return;
    }
    try {
      const res = await resumeMutation.mutateAsync({
        id: activeSession.id,
        expectedVersion: activeSession.version,
        isMuted: effectiveMuted,
      });
      setNowMs(Date.now());
      const resumed = res?.data?.session;
      toggleSoundPlayback(resumed?.ambientSound || effectiveSound, resumed?.isMuted ?? effectiveMuted);
    } catch (err) {
      if (isNetworkError(err)) {
        const res = await offlineTimer.resumeOffline(activeSession, { isMuted: effectiveMuted });
        setNowMs(Date.now());
        const resumed = res?.data?.session;
        toggleSoundPlayback(resumed?.ambientSound || effectiveSound, resumed?.isMuted ?? effectiveMuted);
        return;
      }
      setTimerError(err?.message || 'Unable to resume timer.');
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
    }
  };

  const handleCancel = async () => {
    setTimerError('');
    if (!isOnline || activeSession.offlineOnly) {
      await offlineTimer.cancelOffline();
      stopAmbientSound();
      onFeedback?.({ type: 'info', text: 'Offline reading timer discarded.' });
      return;
    }
    try {
      await cancelMutation.mutateAsync({
        id: activeSession.id,
        expectedVersion: activeSession.version,
      });
      stopAmbientSound();
      onFeedback?.({ type: 'info', text: 'Active reading timer cancelled.' });
    } catch (err) {
      if (isNetworkError(err)) {
        await offlineTimer.cancelOffline();
        stopAmbientSound();
        onFeedback?.({ type: 'info', text: 'Offline reading timer discarded.' });
        return;
      }
      setTimerError(err?.message || 'Unable to cancel timer.');
    }
  };

  const handleFinishSession = async (payload) => {
    if (finishLockRef.current) return;
    finishLockRef.current = true;
    try {
      const finishOffline = async () => {
        await offlineTimer.queueOfflineFinish(activeSession, payload);
        stopAmbientSound();
        setFinishModalOpen(false);
        onFeedback?.({
          type: 'info',
          text: 'Offline session saved with timestamps and queued for sync on reconnect.',
        });
      };

      if (!isOnline || activeSession.offlineOnly || activeSession.locallyModifiedOffline) {
        await finishOffline();
        return;
      }

      try {
        await finishMutation.mutateAsync(payload);
        stopAmbientSound();
        setFinishModalOpen(false);
        onFeedback?.({
          type: 'success',
          text: 'Reading session saved atomically with cycle progress and outbox event.',
        });
      } catch (err) {
        if (isNetworkError(err)) {
          await finishOffline();
          return;
        }
        throw err;
      }
    } finally {
      finishLockRef.current = false;
    }
  };

  const pomodoroTargetSec = (activeSession?.pomodoroConfig?.focusMinutes || pomodoroMinutes) * 60;
  const pomodoroRemaining = Math.max(0, pomodoroTargetSec - displaySeconds);

  return (
    <Card
      size="small"
      aria-label="Reading timer workspace"
      style={{ borderColor: 'var(--border-strong)' }}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <Space size="small">
            <Clock size={18} aria-hidden="true" />
            <Typography.Title level={4} style={{ margin: 0 }}>
              Reading Focus Timer
            </Typography.Title>
            {activeSession ? (
              <>
                <Tag color={activeSession.status === 'active' ? 'green' : 'gold'}>
                  {activeSession.status === 'active' ? 'Running' : 'Paused'} • v{activeSession.version}
                </Tag>
                {activeSession.offlineOnly || activeSession.locallyModifiedOffline ? (
                  <Tag color="blue">Offline Timestamp Mode</Tag>
                ) : null}
              </>
            ) : null}
          </Space>

          <Space wrap size="small">
            <Button
              size="small"
              icon={effectiveMuted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
              onClick={() => {
                const nextMuted = !effectiveMuted;
                setMuteState({ scope: activeMuteScope, muted: nextMuted });
                updateAmbientMute(nextMuted);
              }}
            >
              {effectiveMuted ? 'Unmute Ambient' : 'Mute Ambient'}
            </Button>
            <Button
              size="small"
              icon={<Plus size={14} aria-hidden="true" />}
              disabled={activeCycles.length === 0}
              onClick={onOpenManualModal}
            >
              Log Manual Session
            </Button>
          </Space>
        </div>

        {timerError ? <Alert type="error" showIcon title={timerError} /> : null}

        {activeSession ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div>
              <Typography.Text strong style={{ fontSize: 'var(--text-base)', display: 'block' }}>
                {activeSession.book?.title || 'Active Book'}
              </Typography.Text>
              <Typography.Title
                level={2}
                aria-label="Elapsed timer display"
                style={{ margin: '4px 0', fontVariantNumeric: 'tabular-nums' }}
              >
                {formatClock(displaySeconds)}
              </Typography.Title>
              <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                Mode: {activeSession.mode === 'pomodoro' ? `Pomodoro (${formatClock(pomodoroRemaining)} left)` : 'Stopwatch'}{' '}
                • TZ: {activeSession.timezone}
              </Typography.Text>
            </div>

            <Space wrap>
              {activeSession.status === 'active' ? (
                <Button
                  icon={<Pause size={15} aria-hidden="true" />}
                  loading={pauseMutation.isPending}
                  onClick={handlePause}
                >
                  Pause
                </Button>
              ) : (
                <Button
                  type="primary"
                  icon={<Play size={15} aria-hidden="true" />}
                  loading={resumeMutation.isPending}
                  onClick={handleResume}
                >
                  Resume
                </Button>
              )}

              <Button
                type="primary"
                icon={<CheckCircle2 size={15} aria-hidden="true" />}
                onClick={() => setFinishModalOpen(true)}
              >
                Finish Session
              </Button>

              <Popconfirm
                title="Discard this open timer without logging a session?"
                okText="Discard"
                cancelText="Keep"
                onConfirm={handleCancel}
              >
                <Button
                  danger
                  icon={<Square size={14} aria-hidden="true" />}
                  loading={cancelMutation.isPending}
                >
                  Cancel Timer
                </Button>
              </Popconfirm>
            </Space>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
              alignItems: 'end',
            }}
          >
            <div>
              <label
                htmlFor="timer-cycle-select"
                style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '4px' }}
              >
                Active Book / Cycle
              </label>
              <Select
                id="timer-cycle-select"
                aria-label="Select cycle for timer"
                placeholder={activeCycles.length ? 'Choose active cycle' : 'No active reading cycles'}
                value={resolvedCycleId || undefined}
                onChange={setSelectedCycleId}
                options={activeCycles.map((c) => ({
                  value: c.id,
                  label: `${c.book?.title || 'Book'} (Cycle #${c.cycleNumber})`,
                }))}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label
                htmlFor="timer-mode-select"
                style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '4px' }}
              >
                Timer Mode
              </label>
              <Select
                id="timer-mode-select"
                aria-label="Timer mode"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'stopwatch', label: 'Stopwatch (Free Reading)' },
                  { value: 'pomodoro', label: 'Pomodoro (25m / 5m)' },
                ]}
                style={{ width: '100%' }}
              />
            </div>

            {mode === 'pomodoro' ? (
              <div>
                <label
                  htmlFor="timer-pomo-minutes"
                  style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '4px' }}
                >
                  Focus Minutes
                </label>
                <Select
                  id="timer-pomo-minutes"
                  aria-label="Pomodoro focus minutes"
                  value={pomodoroMinutes}
                  onChange={setPomodoroMinutes}
                  options={[
                    { value: 15, label: '15 min' },
                    { value: 25, label: '25 min' },
                    { value: 45, label: '45 min' },
                  ]}
                  style={{ width: '100%' }}
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="timer-ambient-select"
                style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: '4px' }}
              >
                Ambient Audio
              </label>
              <Select
                id="timer-ambient-select"
                aria-label="Ambient soundscape"
                value={ambientSound}
                onChange={setAmbientSound}
                options={AMBIENT_OPTIONS}
                style={{ width: '100%' }}
              />
            </div>

            <Button
              type="primary"
              icon={<Play size={15} aria-hidden="true" />}
              disabled={!resolvedCycleId}
              loading={startMutation.isPending}
              onClick={handleStart}
            >
              Start Timer
            </Button>
          </div>
        )}
      </Space>

      <FinishSessionModal
        open={finishModalOpen}
        session={activeSession}
        onClose={() => setFinishModalOpen(false)}
        onSubmit={handleFinishSession}
        isPending={finishMutation.isPending}
      />
    </Card>
  );
}
