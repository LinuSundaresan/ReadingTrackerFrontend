import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { apiRequest, resolveSocketUrl } from '../../services/apiClient.js';
import { getAccessToken } from '../../services/tokenMemory.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const clubKeys = {
  all: ['clubs'],
  list: (filters) => ['clubs', 'list', filters],
  detail: (id) => ['clubs', 'detail', id],
  members: (id) => ['clubs', 'members', id],
  invitations: ['clubs', 'invitations'],
  discussions: (id, filters) => ['clubs', 'discussions', id, filters],
  meetings: (id) => ['clubs', 'meetings', id],
  buddyReads: ['buddyReads'],
  rooms: ['rooms'],
  threads: ['messages', 'threads'],
  conversation: (userId) => ['messages', 'conversation', userId],
};

export function useClubsQuery({ scope = 'all', q = '', page = 1, limit = 20 } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.list({ scope, q, page, limit }), authStatus],
    enabled: authStatus !== 'checking',
    queryFn: () => {
      const params = new URLSearchParams({
        scope,
        page: String(page),
        limit: String(limit),
      });
      if (q) params.set('q', q);
      return apiRequest(`/clubs?${params.toString()}`);
    },
  });
}

export function useClubDetailQuery(clubId) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.detail(clubId), authStatus],
    enabled: Boolean(clubId) && authStatus !== 'checking',
    retry: false,
    queryFn: () => apiRequest(`/clubs/${clubId}`),
  });
}

export function useClubMembersQuery(clubId, { enabled = true } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.members(clubId), authStatus],
    enabled: Boolean(clubId) && enabled && authStatus !== 'checking',
    retry: false,
    queryFn: () => apiRequest(`/clubs/${clubId}/members`),
  });
}

export function useMyClubInvitationsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.invitations, authStatus],
    enabled: authStatus === 'authenticated',
    queryFn: () => apiRequest('/clubs/invitations'),
  });
}

export function useClubDiscussionsQuery(
  clubId,
  { maxChapter = 0, includeSpoilers = false, enabled = true } = {},
) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.discussions(clubId, { maxChapter, includeSpoilers }), authStatus],
    enabled: Boolean(clubId) && enabled && authStatus !== 'checking',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams({
        maxChapter: String(maxChapter),
        includeSpoilers: includeSpoilers ? 'true' : 'false',
      });
      return apiRequest(`/clubs/${clubId}/discussions?${params.toString()}`);
    },
  });
}

export function useClubMeetingsQuery(clubId, { enabled = true } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.meetings(clubId), authStatus],
    enabled: Boolean(clubId) && enabled && authStatus !== 'checking',
    retry: false,
    queryFn: () => apiRequest(`/clubs/${clubId}/meetings`),
  });
}

export function useCreateClubMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/clubs', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.all });
    },
  });
}

export function useJoinClubMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (clubId) =>
      apiRequest(`/clubs/${clubId}/members/join`, {
        method: 'POST',
      }),
    onSuccess: (_res, clubId) => {
      qc.invalidateQueries({ queryKey: clubKeys.all });
      qc.invalidateQueries({ queryKey: clubKeys.detail(clubId) });
      qc.invalidateQueries({ queryKey: clubKeys.members(clubId) });
    },
  });
}

export function useLeaveClubMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (clubId) =>
      apiRequest(`/clubs/${clubId}/members/leave`, {
        method: 'POST',
      }),
    onSuccess: (_res, clubId) => {
      qc.invalidateQueries({ queryKey: clubKeys.all });
      qc.invalidateQueries({ queryKey: clubKeys.detail(clubId) });
      qc.invalidateQueries({ queryKey: clubKeys.members(clubId) });
    },
  });
}

export function useUpdateClubMemberMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, userId, action, role }) =>
      apiRequest(`/clubs/${clubId}/members/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...(role ? { role } : {}) }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.all });
      qc.invalidateQueries({ queryKey: clubKeys.detail(vars.clubId) });
      qc.invalidateQueries({ queryKey: clubKeys.members(vars.clubId) });
    },
  });
}

export function useInviteClubMemberMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, inviteeId }) =>
      apiRequest(`/clubs/${clubId}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ inviteeId }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.members(vars.clubId) });
    },
  });
}

export function useRespondInvitationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ inviteId, decision }) =>
      apiRequest(`/clubs/invitations/${inviteId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.invitations });
      qc.invalidateQueries({ queryKey: clubKeys.all });
    },
  });
}

export function useUpdateClubScheduleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, readingSchedule }) =>
      apiRequest(`/clubs/${clubId}/schedule`, {
        method: 'PATCH',
        body: JSON.stringify({ readingSchedule }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.detail(vars.clubId) });
    },
  });
}

export function useCreateDiscussionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, ...payload }) =>
      apiRequest(`/clubs/${clubId}/discussions`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ['clubs', 'discussions', vars.clubId] });
    },
  });
}

export function useAddDiscussionReplyMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, discussionId, ...payload }) =>
      apiRequest(`/clubs/${clubId}/discussions/${discussionId}/replies`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ['clubs', 'discussions', vars.clubId] });
    },
  });
}

export function useModerateDiscussionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, discussionId, action }) =>
      apiRequest(`/clubs/${clubId}/discussions/${discussionId}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ['clubs', 'discussions', vars.clubId] });
    },
  });
}

export function useCreateMeetingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, ...payload }) =>
      apiRequest(`/clubs/${clubId}/meetings`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.meetings(vars.clubId) });
    },
  });
}

export function useCancelMeetingMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ clubId, meetingId }) =>
      apiRequest(`/clubs/${clubId}/meetings/${meetingId}`, {
        method: 'DELETE',
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.meetings(vars.clubId) });
    },
  });
}

// --- Buddy Reads ---
export function useBuddyReadsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.buddyReads, authStatus],
    enabled: authStatus === 'authenticated',
    queryFn: () => apiRequest('/buddy-reads'),
  });
}

export function useCreateBuddyReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/buddy-reads', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.buddyReads });
    },
  });
}

export function useUpdateBuddyPreferencesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ buddyReadId, ...updates }) =>
      apiRequest(`/buddy-reads/${buddyReadId}/preferences`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.buddyReads });
    },
  });
}

export function useAddBuddyNoteMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ buddyReadId, ...payload }) =>
      apiRequest(`/buddy-reads/${buddyReadId}/notes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.buddyReads });
    },
  });
}

// --- Silent Reading Rooms ---
export function useRoomsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.rooms, authStatus],
    enabled: authStatus === 'authenticated',
    queryFn: () => apiRequest('/rooms'),
  });
}

export function useCreateRoomMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/rooms', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.rooms });
    },
  });
}

export function useCloseRoomMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roomId) =>
      apiRequest(`/rooms/${roomId}/close`, {
        method: 'POST',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clubKeys.rooms });
    },
  });
}

export function useReadingRoomSocket(activeRoomId) {
  const socketRef = useRef(null);
  const statusRef = useRef('reading');
  const [socketData, setSocketData] = useState({
    roomId: null,
    connectionState: 'disconnected',
    roomState: null,
    roomError: '',
  });

  useEffect(() => {
    if (!activeRoomId) return undefined;
    const token = getAccessToken();
    if (!token) return undefined;

    const socket = io(resolveSocketUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });
    socketRef.current = socket;

    const patchData = (updater) => {
      setSocketData((prev) => ({
        roomId: activeRoomId,
        connectionState: prev.roomId === activeRoomId ? prev.connectionState : 'connecting',
        roomState: prev.roomId === activeRoomId ? prev.roomState : null,
        roomError: prev.roomId === activeRoomId ? prev.roomError : '',
        ...(typeof updater === 'function' ? updater(prev) : updater),
      }));
    };

    const emitJoin = () => {
      socket.emit('room:join', { roomId: activeRoomId, status: statusRef.current }, (res) => {
        if (res && !res.ok) {
          patchData({ roomError: res.message || 'Unable to join room.' });
        } else if (res?.state) {
          patchData({ roomState: res.state, roomError: '' });
        }
      });
    };

    socket.on('connect', () => {
      patchData({ connectionState: 'connected', roomError: '' });
      emitJoin();
    });

    socket.on('disconnect', () => {
      patchData({ connectionState: 'reconnecting' });
    });

    socket.io.on('reconnect_attempt', () => {
      const latest = getAccessToken();
      if (latest) socket.auth = { token: latest };
      patchData({ connectionState: 'reconnecting' });
    });

    socket.on('connect_error', (err) => {
      patchData({
        connectionState: 'disconnected',
        roomError: err?.message || 'Socket authentication failed.',
      });
    });

    socket.on('room:state', (state) => {
      if (state?.roomId === activeRoomId) {
        patchData({ roomState: state });
      }
    });

    socket.on('room:error', (err) => {
      patchData({ roomError: err?.message || 'Reading room error.' });
    });

    return () => {
      socket.emit('room:leave', { roomId: activeRoomId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [activeRoomId]);

  const updatePresence = useCallback(
    (nextStatus) => {
      statusRef.current = nextStatus;
      if (!activeRoomId || !socketRef.current) return;
      socketRef.current.emit('room:presence', { roomId: activeRoomId, status: nextStatus }, (res) => {
        if (res && !res.ok) {
          setSocketData((prev) => ({
            ...prev,
            roomId: activeRoomId,
            roomError: res.message || 'Unable to update room status.',
          }));
        }
      });
    },
    [activeRoomId],
  );

  const hasToken = Boolean(getAccessToken());
  const matchesRoom = Boolean(activeRoomId && socketData.roomId === activeRoomId);
  const connectionState = !activeRoomId || !hasToken
    ? 'disconnected'
    : matchesRoom
      ? socketData.connectionState
      : 'connecting';
  const roomState = matchesRoom ? socketData.roomState : null;
  const roomError = !activeRoomId
    ? ''
    : !hasToken
      ? 'Sign in required for reading room live sync.'
      : matchesRoom
        ? socketData.roomError
        : '';

  return {
    connectionState,
    roomState,
    roomError,
    updatePresence,
  };
}

// --- Direct Messaging ---
export function useMessageThreadsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.threads, authStatus],
    enabled: authStatus === 'authenticated',
    queryFn: () => apiRequest('/messages/threads'),
  });
}

export function useConversationQuery(peerUserId) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...clubKeys.conversation(peerUserId), authStatus],
    enabled: Boolean(peerUserId) && authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest(`/messages/with/${peerUserId}`),
  });
}

export function useSendMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ recipientId, body }) =>
      apiRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({ recipientId, body }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: clubKeys.threads });
      qc.invalidateQueries({ queryKey: clubKeys.conversation(vars.recipientId) });
    },
  });
}

export function useReportMessageMutation() {
  return useMutation({
    mutationFn: ({ messageId, reason, details }) =>
      apiRequest(`/messages/${messageId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason, details }),
      }),
  });
}
