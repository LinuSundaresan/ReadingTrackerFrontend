import { Alert, Button, Space, Typography } from 'antd';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import { useLibraryThemesQuery, useStoreDecorationsQuery } from '../store/useStore.js';
import {
  createOperationId,
  enqueueOperation,
  getLastOfflineAuthHint,
  listUserOperations,
  saveUserSnapshot,
} from '../../services/offlineDb.js';
import {
  isNetworkError,
  refreshSyncQueueState,
  resolveLayoutConflict,
} from '../../services/offlineSync.js';
import { LibraryCanvas } from './LibraryCanvas.jsx';
import { RoomAmbienceDecorPanel } from './RoomAmbienceDecorPanel.jsx';
import { RoomSelectorBar } from './RoomSelectorBar.jsx';
import { UnshelvedTray } from './UnshelvedTray.jsx';
import { VirtualEditorToolbar } from './VirtualEditorToolbar.jsx';
import {
  autoArrangePlacements,
  canAddToShelf,
  computeShelfLayout,
  findSnapTarget,
  getPlacementShelfRef,
  getShelfRef,
  movePlacementBetweenSlots,
  movePlacementByKeyboard,
  normalizeShelfSlots,
} from './layoutHelpers.js';
import {
  useCreateLibraryMutation,
  useLibrariesListQuery,
  useLibraryLayoutQuery,
  useSaveLibraryLayoutMutation,
  useUpdateLibraryMetaMutation,
  useVirtualLibraryQuery,
} from './useVirtualLibrary.js';

function createSnapshot(data) {
  return {
    bookcases: (data?.bookcases || []).map((bc) => ({ ...bc })),
    shelves: (data?.shelves || []).map((s) => ({ ...s })),
    placements: (data?.placements || []).map((p) => ({ ...p })),
    unshelvedBooks: (data?.unshelvedBooks || []).map((u) => ({ ...u })),
    decorations: (data?.library?.decorations || []).map((d) => ({ ...d })),
  };
}

function redistributeShelvesVertically(shelvesForBookcase, bookcase) {
  const count = shelvesForBookcase.length;
  const presets = {
    1: [380],
    2: [280, 520],
    3: [266, 476, 686],
    4: [230, 412, 594, 776],
  };
  const targets = presets[count] || presets[4];
  const needsTallBookcase = count >= 4;
  const nextBookcase = needsTallBookcase
    ? { ...bookcase, y: Math.min(bookcase.y, 10), height: Math.max(bookcase.height, 795) }
    : bookcase;

  const sorted = [...shelvesForBookcase].sort(
    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || a.baselineY - b.baselineY,
  );
  const updatedShelves = sorted.map((s, idx) => {
    const baselineY = targets[idx] ?? Math.min(776, 230 + idx * 182);
    return {
      ...s,
      baselineY,
      y: baselineY + 8,
      orderIndex: idx,
    };
  });

  return { nextBookcase, updatedShelves };
}

function serializeLayoutPayload(snapshot, decorations, expectedRevision) {
  return {
    expectedRevision,
    bookcases: snapshot.bookcases.map((bc, idx) => ({
      ...(bc.id ? { id: bc.id } : {}),
      ...(bc.clientKey ? { clientKey: bc.clientKey } : {}),
      title: bc.title || 'Bookcase',
      x: Math.round(bc.x),
      y: Math.round(bc.y),
      width: Math.round(bc.width),
      height: Math.round(bc.height),
      style: bc.style || 'arched_oak',
      orderIndex: idx,
    })),
    shelves: snapshot.shelves.map((s, idx) => ({
      ...(s.id ? { id: s.id } : {}),
      ...(s.clientKey ? { clientKey: s.clientKey } : {}),
      ...(s.bookcaseId ? { bookcaseId: s.bookcaseId } : {}),
      ...(s.bookcaseKey ? { bookcaseKey: s.bookcaseKey } : {}),
      label: s.label,
      x: Math.round(s.x),
      y: Math.round(s.y ?? s.baselineY + 8),
      width: Math.round(s.width),
      baselineY: Math.round(s.baselineY),
      maxCapacity: s.maxCapacity ?? 9,
      orderIndex: idx,
    })),
    placements: normalizeShelfSlots(snapshot.placements).map((p) => ({
      userBookId: p.userBookId,
      ...(p.virtualShelfId ? { virtualShelfId: p.virtualShelfId } : {}),
      ...(p.shelfKey ? { shelfKey: p.shelfKey } : {}),
      slotIndex: p.slotIndex,
      displayMode: p.displayMode || 'spine',
      tiltDegrees: p.displayMode === 'stack' ? 0 : Number(p.tiltDegrees ?? 0),
      ...(p.stackGroupId ? { stackGroupId: p.stackGroupId } : {}),
      zIndex: p.zIndex ?? p.slotIndex ?? 0,
    })),
    decorations,
  };
}

export function VirtualLibraryWorkspace({
  searchText = '',
  onSelectPlacementReadDrawer,
  onSwitchToList,
}) {
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [editHistory, setEditHistory] = useState(null);
  const [showAmbiencePanel, setShowAmbiencePanel] = useState(false);
  const [selectedUserBookId, setSelectedUserBookId] = useState('');
  const [conflictState, setConflictState] = useState(null);
  const [editorFeedback, setEditorFeedback] = useState(null);
  const isOnline = useOnlineStatus();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const syncOps = useSelector((state) => state.sync?.operations || []);

  const defaultRoomQuery = useVirtualLibraryQuery({
    q: searchText,
    enabled: !selectedRoomId,
  });
  const roomsQuery = useLibrariesListQuery({ enabled: true });
  const roomLayoutQuery = useLibraryLayoutQuery(selectedRoomId, {
    q: searchText,
    enabled: Boolean(selectedRoomId),
  });

  const createLibraryMutation = useCreateLibraryMutation();
  const updateLibraryMetaMutation = useUpdateLibraryMetaMutation();
  const saveLayoutMutation = useSaveLibraryLayoutMutation();
  const storeDecorationsQuery = useStoreDecorationsQuery();
  const libraryThemesQuery = useLibraryThemesQuery();
  const decorCatalogMap = Object.fromEntries(
    (storeDecorationsQuery.data?.data?.decorations || []).map((item) => [item.key, item]),
  );
  const themeCatalogMap = Object.fromEntries(
    (libraryThemesQuery.data?.data?.themes || []).map((item) => [item.key, item]),
  );

  const activeQuery = selectedRoomId ? roomLayoutQuery : defaultRoomQuery;

  if (activeQuery.isLoading) {
    return <LoadingState message="Preparing your Cozy Corner virtual bookcase..." />;
  }

  if (activeQuery.isError) {
    return (
      <ErrorState
        title="Unable to render virtual bookcase"
        description={activeQuery.error?.message}
        onRetry={() => activeQuery.refetch()}
      />
    );
  }

  const activeData = activeQuery.data?.data;
  if (!activeData?.library) {
    return (
      <EmptyState
        showCozyCorner={false}
        title="No virtual bookcase found"
        description="Add a book or create a virtual library room to get started."
      />
    );
  }

  const activeLibrary = activeData.library;
  const listedRooms = roomsQuery.data?.data?.libraries;
  const rooms = listedRooms && listedRooms.length > 0 ? listedRooms : [activeLibrary];
  const pendingOfflineConflictOp =
    syncOps.find(
      (op) =>
        op.type === 'layout_save' &&
        op.status === 'conflict' &&
        op.payload?.libraryId === activeLibrary.id,
    ) ||
    activeData.offlineConflict ||
    null;

  const isEditMode = Boolean(editHistory && editHistory.roomId === activeLibrary.id);
  const displayBookcases = isEditMode ? editHistory.present.bookcases : activeData.bookcases || [];
  const displayShelves = isEditMode ? editHistory.present.shelves : activeData.shelves || [];
  const displayPlacements = isEditMode
    ? editHistory.present.placements
    : activeData.placements || [];
  const displayUnshelved = isEditMode
    ? editHistory.present.unshelvedBooks
    : activeData.unshelvedBooks || [];
  const displayDecorations = isEditMode
    ? editHistory.present.decorations || []
    : activeLibrary.decorations || [];

  const isDirty = Boolean(
    isEditMode && (editHistory.past.length > 0 || editHistory.dirtyAfterSave),
  );
  const selectedPlacement = isEditMode
    ? displayPlacements.find((p) => p.userBookId === selectedUserBookId) || null
    : null;

  const commitDraft = (nextPresent) => {
    setEditorFeedback(null);
    setEditHistory((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        past: [...prev.past.slice(-24), prev.present],
        present: nextPresent,
        future: [],
        dirtyAfterSave: true,
      };
    });
  };

  const handleToggleEditMode = () => {
    if (isEditMode) {
      setEditHistory(null);
      setSelectedUserBookId('');
      setConflictState(null);
      setEditorFeedback(null);
      return;
    }
    setConflictState(null);
    setEditorFeedback(null);
    setSelectedUserBookId('');
    setEditHistory({
      roomId: activeLibrary.id,
      baseRevision: activeLibrary.revision ?? 1,
      past: [],
      present: createSnapshot(activeData),
      future: [],
      dirtyAfterSave: false,
    });
  };

  const handleSelectRoom = (roomId) => {
    setEditHistory(null);
    setSelectedUserBookId('');
    setConflictState(null);
    setEditorFeedback(null);
    setSelectedRoomId(roomId);
  };

  const handleCreateRoom = async (payload) => {
    const res = await createLibraryMutation.mutateAsync(payload);
    const createdRoom = res?.data?.library;
    if (createdRoom?.id) {
      setEditHistory(null);
      setSelectedUserBookId('');
      setConflictState(null);
      setEditorFeedback(null);
      setSelectedRoomId(createdRoom.id);
    }
  };

  const handleUpdateRoomMeta = async (payload) => {
    setEditorFeedback(null);
    const res = await updateLibraryMetaMutation.mutateAsync(payload);
    const updatedRev = res?.data?.library?.revision;
    if (isEditMode && typeof updatedRev === 'number') {
      setEditHistory((prev) => (prev ? { ...prev, baseRevision: updatedRev } : prev));
    }
  };

  const queueLayoutSaveOffline = async (payload, draftSnapshot) => {
    const userId =
      queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
      getLastOfflineAuthHint()?.id ||
      null;
    if (!userId) {
      throw new Error('Cannot queue offline changes without an active session.');
    }
    const existingOps = await listUserOperations(userId);
    const existingForRoom = existingOps.find(
      (op) =>
        op.type === 'layout_save' &&
        op.payload?.libraryId === activeLibrary.id &&
        op.status === 'pending',
    );
    const opId = existingForRoom?.opId || createOperationId('layout');

    await enqueueOperation({
      opId,
      idempotencyKey: opId,
      userId,
      type: 'layout_save',
      status: 'pending',
      payload: {
        libraryId: activeLibrary.id,
        layoutPayload: payload,
        draftSnapshot,
      },
      meta: {
        title: activeLibrary.name || 'Virtual Library Layout',
        libraryId: activeLibrary.id,
        expectedRevision: payload.expectedRevision,
      },
    });

    const nextCached = {
      data: {
        ...activeData,
        ...draftSnapshot,
        library: {
          ...activeLibrary,
          decorations: draftSnapshot.decorations || activeLibrary.decorations,
        },
        offlineDraftPending: true,
      },
    };
    await saveUserSnapshot(userId, `virtual_library:${activeLibrary.id}`, nextCached);
    if (activeLibrary.isDefault) {
      await saveUserSnapshot(userId, 'virtual_library:default', nextCached);
    }
    queryClient.setQueryData(['virtualLibrary', 'layout', activeLibrary.id, { q: searchText.trim() }], nextCached);
    if (activeLibrary.isDefault) {
      queryClient.setQueryData(['virtualLibrary', 'default', { q: searchText.trim() }], nextCached);
    }
    await refreshSyncQueueState(userId, dispatch);
  };

  const handleSaveDecorations = async (nextDecorations) => {
    setEditorFeedback(null);
    if (isEditMode && editHistory) {
      commitDraft({
        ...editHistory.present,
        decorations: nextDecorations,
      });
      return;
    }

    const baseSnapshot = createSnapshot(activeData);
    const payload = serializeLayoutPayload(
      baseSnapshot,
      nextDecorations,
      activeLibrary.revision ?? 1,
    );
    if (!isOnline) {
      await queueLayoutSaveOffline(payload, { ...baseSnapshot, decorations: nextDecorations });
      setEditorFeedback({
        type: 'info',
        text: 'Decoration saved offline. Will synchronize when back online.',
      });
      return;
    }
    try {
      await saveLayoutMutation.mutateAsync({
        id: activeLibrary.id,
        ...payload,
      });
    } catch (err) {
      if (isNetworkError(err)) {
        await queueLayoutSaveOffline(payload, { ...baseSnapshot, decorations: nextDecorations });
        setEditorFeedback({
          type: 'info',
          text: 'Connection lost — decoration saved offline and queued for sync.',
        });
        return;
      }
      setEditorFeedback({
        type: 'error',
        text: err?.message || 'Unable to save room decoration changes.',
      });
    }
  };

  const handleUndo = () => {
    setEditorFeedback(null);
    setEditHistory((prev) => {
      if (!prev || prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        ...prev,
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
        dirtyAfterSave: prev.past.length - 1 > 0 || prev.dirtyAfterSave,
      };
    });
  };

  const handleRedo = () => {
    setEditorFeedback(null);
    setEditHistory((prev) => {
      if (!prev || prev.future.length === 0) return prev;
      const [nextState, ...restFuture] = prev.future;
      return {
        ...prev,
        past: [...prev.past, prev.present],
        present: nextState,
        future: restFuture,
        dirtyAfterSave: true,
      };
    });
  };

  const handleDiscard = () => {
    setConflictState(null);
    setEditorFeedback(null);
    setSelectedUserBookId('');
    setEditHistory({
      roomId: activeLibrary.id,
      baseRevision: activeLibrary.revision ?? 1,
      past: [],
      present: createSnapshot(activeData),
      future: [],
      dirtyAfterSave: false,
    });
  };

  const handleSaveLayout = async (overrideRevision = null) => {
    if (!editHistory) return;
    const expectedRevision = overrideRevision ?? editHistory.baseRevision ?? activeLibrary.revision ?? 1;
    const draftDecorations = editHistory.present.decorations || activeLibrary.decorations || [];
    const payload = serializeLayoutPayload(
      editHistory.present,
      draftDecorations,
      expectedRevision,
    );

    setConflictState(null);
    setEditorFeedback(null);

    if (!isOnline) {
      await queueLayoutSaveOffline(payload, {
        ...editHistory.present,
        decorations: draftDecorations,
      });
      setEditHistory((prev) => (prev ? { ...prev, dirtyAfterSave: false, past: [] } : prev));
      setEditorFeedback({
        type: 'info',
        text: `Layout queued offline (base revision ${expectedRevision}). Will sync automatically on reconnect.`,
      });
      return;
    }

    try {
      const res = await saveLayoutMutation.mutateAsync({
        id: activeLibrary.id,
        ...payload,
      });
      const savedData = res?.data;
      if (savedData?.library) {
        setEditHistory({
          roomId: savedData.library.id,
          baseRevision: savedData.library.revision,
          past: [],
          present: createSnapshot(savedData),
          future: [],
          dirtyAfterSave: false,
        });
        setEditorFeedback({
          type: 'success',
          text: `Layout saved (revision ${savedData.library.revision}).`,
        });
      }
    } catch (err) {
      if (isNetworkError(err)) {
        await queueLayoutSaveOffline(payload, {
          ...editHistory.present,
          decorations: draftDecorations,
        });
        setEditHistory((prev) => (prev ? { ...prev, dirtyAfterSave: false, past: [] } : prev));
        setEditorFeedback({
          type: 'info',
          text: `Connection lost — layout saved offline (revision ${expectedRevision}) and queued for sync.`,
        });
        return;
      }
      if (err?.status === 409 || err?.code === 'REVISION_CONFLICT') {
        const serverRevision = err?.details?.[0]?.serverRevision ?? null;
        setConflictState({
          message:
            err.message ||
            'Another tab saved changes to this room. Reload Latest to discard conflicts or Retry Save to apply your draft.',
          serverRevision,
        });
      } else {
        setEditorFeedback({
          type: 'error',
          text: err?.message || 'Unable to save layout.',
        });
      }
    }
  };

  const handleReloadLatest = async () => {
    const refreshed = await activeQuery.refetch();
    const freshData = refreshed?.data?.data;
    setConflictState(null);
    setEditorFeedback({ type: 'info', text: 'Reloaded latest saved layout from server.' });
    setSelectedUserBookId('');
    if (freshData?.library) {
      setEditHistory({
        roomId: freshData.library.id,
        baseRevision: freshData.library.revision,
        past: [],
        present: createSnapshot(freshData),
        future: [],
        dirtyAfterSave: false,
      });
    }
  };

  const handleRetryOverwrite = async () => {
    let targetRev = conflictState?.serverRevision;
    if (!targetRev) {
      const refreshed = await activeQuery.refetch();
      targetRev = refreshed?.data?.data?.library?.revision;
    }
    await handleSaveLayout(targetRev);
  };

  const handleAddBookcase = () => {
    if (!editHistory || editHistory.present.bookcases.length >= 2) return;
    const { bookcases, shelves, placements } = editHistory.present;
    const firstBc = bookcases[0];
    const resizedFirstBc = { ...firstBc, x: 30, width: 555 };
    const newBcKey = `bc-${Date.now()}`;
    const secondBc = {
      clientKey: newBcKey,
      title: 'Side Bookcase',
      x: 615,
      y: firstBc.y,
      width: 555,
      height: firstBc.height,
      style: 'classic_oak',
      orderIndex: 1,
    };

    const newShelfKeyA = `shelf-${Date.now()}-1`;
    const newShelfKeyB = `shelf-${Date.now()}-2`;
    const starterShelves = [
      {
        clientKey: newShelfKeyA,
        bookcaseKey: newBcKey,
        label: 'Side Top Shelf',
        x: 640,
        y: 274,
        width: 505,
        baselineY: 266,
        maxCapacity: 8,
        orderIndex: shelves.length,
      },
      {
        clientKey: newShelfKeyB,
        bookcaseKey: newBcKey,
        label: 'Side Middle Shelf',
        x: 640,
        y: 484,
        width: 505,
        baselineY: 476,
        maxCapacity: 8,
        orderIndex: shelves.length + 1,
      },
    ];

    const resizedShelves = shelves.map((s) => ({
      ...s,
      x: 55,
      width: 505,
      maxCapacity: Math.min(s.maxCapacity ?? 9, 8),
    }));

    // Ensure no shelf overflows narrower width after splitting bookcases
    const adjustedPlacements = [];
    const overflowPlacements = [];
    for (const shelf of resizedShelves) {
      const shelfRef = getShelfRef(shelf);
      const onShelf = placements
        .filter((p) => getPlacementShelfRef(p) === shelfRef)
        .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
      const kept = [];
      for (const item of onShelf) {
        if (canAddToShelf(shelf, kept, item).ok) {
          kept.push(item);
        } else {
          overflowPlacements.push(item);
        }
      }
      adjustedPlacements.push(...kept);
    }

    for (const item of overflowPlacements) {
      const targetStarter = starterShelves.find((s) => {
        const sRef = getShelfRef(s);
        const onStarter = adjustedPlacements.filter((p) => getPlacementShelfRef(p) === sRef);
        return canAddToShelf(s, onStarter, item).ok;
      });
      if (targetStarter) {
        adjustedPlacements.push({
          ...item,
          virtualShelfId: null,
          shelfKey: targetStarter.clientKey,
          slotIndex: adjustedPlacements.length,
        });
      }
    }

    commitDraft({
      ...editHistory.present,
      bookcases: [resizedFirstBc, secondBc],
      shelves: [...resizedShelves, ...starterShelves],
      placements: normalizeShelfSlots(adjustedPlacements),
    });
  };

  const handleAddShelf = () => {
    if (!editHistory) return;
    const { bookcases, shelves } = editHistory.present;
    // Choose a bookcase that still has fewer than 4 shelves
    const targetBc = bookcases.find((bc) => {
      const bcRef = String(bc.id || bc.clientKey);
      const count = shelves.filter((s) => String(s.bookcaseId || s.bookcaseKey) === bcRef).length;
      return count < 4;
    });
    if (!targetBc) {
      setEditorFeedback({
        type: 'warning',
        text: 'Each bookcase fits up to 4 full-height shelves. Add a second bookcase to add more.',
      });
      return;
    }

    const targetBcRef = String(targetBc.id || targetBc.clientKey);
    const bcShelves = shelves.filter((s) => String(s.bookcaseId || s.bookcaseKey) === targetBcRef);
    const otherShelves = shelves.filter(
      (s) => String(s.bookcaseId || s.bookcaseKey) !== targetBcRef,
    );

    const newShelf = {
      clientKey: `shelf-${Date.now()}`,
      ...(targetBc.id ? { bookcaseId: targetBc.id } : {}),
      ...(targetBc.clientKey ? { bookcaseKey: targetBc.clientKey } : {}),
      label: `Shelf ${shelves.length + 1}`,
      x: targetBc.x + 25,
      y: 700,
      width: targetBc.width - 50,
      baselineY: 692,
      maxCapacity: targetBc.width < 600 ? 8 : 9,
      orderIndex: shelves.length,
    };

    const { nextBookcase, updatedShelves } = redistributeShelvesVertically(
      [...bcShelves, newShelf],
      targetBc,
    );

    commitDraft({
      ...editHistory.present,
      bookcases: bookcases.map((bc) =>
        String(bc.id || bc.clientKey) === targetBcRef ? nextBookcase : bc,
      ),
      shelves: [...otherShelves, ...updatedShelves],
    });
  };

  const handleRenameShelf = (shelfRef, nextLabel) => {
    if (!editHistory) return;
    commitDraft({
      ...editHistory.present,
      shelves: editHistory.present.shelves.map((s) =>
        getShelfRef(s) === shelfRef ? { ...s, label: nextLabel } : s,
      ),
    });
  };

  const handleRemoveShelf = (shelfRef) => {
    if (!editHistory || editHistory.present.shelves.length <= 1) return;
    const removedShelfIds = new Set([shelfRef]);
    const remainingShelves = editHistory.present.shelves.filter(
      (s) => !removedShelfIds.has(getShelfRef(s)),
    );
    const returnedEntries = [];
    const remainingPlacements = [];

    for (const p of editHistory.present.placements) {
      if (removedShelfIds.has(getPlacementShelfRef(p))) {
        returnedEntries.push({
          userBook: { id: p.userBookId, status: p.userBook?.status },
          book: p.book,
          edition: p.edition,
        });
      } else {
        remainingPlacements.push(p);
      }
    }

    commitDraft({
      ...editHistory.present,
      shelves: remainingShelves,
      placements: normalizeShelfSlots(remainingPlacements),
      unshelvedBooks: [...editHistory.present.unshelvedBooks, ...returnedEntries],
    });
    if (selectedPlacement && removedShelfIds.has(getPlacementShelfRef(selectedPlacement))) {
      setSelectedUserBookId('');
    }
  };

  const handleAutoArrange = (criteria) => {
    if (!editHistory) return;
    const arranged = autoArrangePlacements({
      shelves: editHistory.present.shelves,
      placements: editHistory.present.placements,
      criteria,
    });
    const keptIds = new Set(arranged.map((p) => p.userBookId));
    const newlyUnshelved = editHistory.present.placements
      .filter((p) => !keptIds.has(p.userBookId))
      .map((p) => ({
        userBook: { id: p.userBookId, status: p.userBook?.status },
        book: p.book,
        edition: p.edition,
      }));

    commitDraft({
      ...editHistory.present,
      placements: arranged,
      unshelvedBooks: [...editHistory.present.unshelvedBooks, ...newlyUnshelved],
    });
  };

  const handleChangeDisplayMode = (userBookId, nextMode) => {
    if (!editHistory) return;
    const target = editHistory.present.placements.find((p) => p.userBookId === userBookId);
    if (!target) return;
    const shelfRef = getPlacementShelfRef(target);
    const shelf = editHistory.present.shelves.find((s) => getShelfRef(s) === shelfRef);
    if (!shelf) return;

    const othersOnShelf = editHistory.present.placements.filter(
      (p) => getPlacementShelfRef(p) === shelfRef && p.userBookId !== userBookId,
    );

    let nextStackGroupId = null;
    if (nextMode === 'stack') {
      // Join an existing stack on the same shelf that has < 3 books if available
      const groupCounts = new Map();
      for (const item of othersOnShelf) {
        if (item.displayMode === 'stack' && item.stackGroupId) {
          groupCounts.set(item.stackGroupId, (groupCounts.get(item.stackGroupId) || 0) + 1);
        }
      }
      const joinable = [...groupCounts.entries()].find(([, count]) => count < 3);
      nextStackGroupId = joinable ? joinable[0] : `stack-${Date.now()}`;
    }

    const candidate = {
      ...target,
      displayMode: nextMode,
      tiltDegrees: nextMode === 'spine' ? target.tiltDegrees ?? 0 : 0,
      stackGroupId: nextStackGroupId,
    };

    const fit = canAddToShelf(shelf, othersOnShelf, candidate);
    if (!fit.ok) {
      setEditorFeedback({ type: 'warning', text: fit.reason });
      return;
    }

    commitDraft({
      ...editHistory.present,
      placements: editHistory.present.placements.map((p) =>
        p.userBookId === userBookId ? candidate : p,
      ),
    });
  };

  const handleChangeTilt = (userBookId, rawDeg) => {
    if (!editHistory) return;
    const deg = Math.max(-15, Math.min(15, Number(rawDeg || 0)));
    const target = editHistory.present.placements.find((p) => p.userBookId === userBookId);
    if (!target) return;
    const shelfRef = getPlacementShelfRef(target);
    const shelf = editHistory.present.shelves.find((s) => getShelfRef(s) === shelfRef);
    const updatedList = editHistory.present.placements.map((p) =>
      p.userBookId === userBookId ? { ...p, tiltDegrees: deg } : p,
    );
    const onShelf = updatedList.filter((p) => getPlacementShelfRef(p) === shelfRef);
    if (shelf && computeShelfLayout(shelf, onShelf).length < onShelf.length) {
      setEditorFeedback({
        type: 'warning',
        text: `Tilting exceeds available width on "${shelf.label}".`,
      });
      return;
    }
    commitDraft({
      ...editHistory.present,
      placements: updatedList,
    });
  };

  const handleKeyboardMove = (placement, direction) => {
    if (!editHistory) return;
    const res = movePlacementByKeyboard({
      placement,
      direction,
      shelves: editHistory.present.shelves,
      placements: editHistory.present.placements,
    });
    if (!res.ok) {
      setEditorFeedback({ type: 'warning', text: res.reason });
      return;
    }
    commitDraft({
      ...editHistory.present,
      placements: res.placements,
    });
  };

  const handleDropBook = (placement, dropCenterX, dropCenterY) => {
    if (!editHistory) return;
    const snap = findSnapTarget(
      dropCenterX,
      dropCenterY,
      editHistory.present.shelves,
      editHistory.present.placements,
      placement.userBookId,
    );
    if (!snap) {
      setEditorFeedback({
        type: 'warning',
        text: 'Drop over a shelf slot to move this book cleanly.',
      });
      return;
    }
    const res = movePlacementBetweenSlots({
      placements: editHistory.present.placements,
      userBookId: placement.userBookId,
      targetShelfRef: snap.shelfRef,
      targetSlotIndex: snap.slotIndex,
      shelves: editHistory.present.shelves,
    });
    if (!res.ok) {
      setEditorFeedback({ type: 'warning', text: res.reason });
      return;
    }
    commitDraft({
      ...editHistory.present,
      placements: res.placements,
    });
  };

  const handleRemovePlacement = (userBookId) => {
    if (!editHistory) return;
    const target = editHistory.present.placements.find((p) => p.userBookId === userBookId);
    if (!target) return;
    const remaining = normalizeShelfSlots(
      editHistory.present.placements.filter((p) => p.userBookId !== userBookId),
    );
    const trayEntry = {
      userBook: { id: target.userBookId, status: target.userBook?.status },
      book: target.book,
      edition: target.edition,
    };
    setSelectedUserBookId('');
    commitDraft({
      ...editHistory.present,
      placements: remaining,
      unshelvedBooks: [...editHistory.present.unshelvedBooks, trayEntry],
    });
  };

  const handlePlaceFromTray = (trayEntry, targetShelfRef) => {
    if (!editHistory) return;
    const shelf = editHistory.present.shelves.find((s) => getShelfRef(s) === targetShelfRef);
    if (!shelf) return;
    const onShelf = editHistory.present.placements.filter(
      (p) => getPlacementShelfRef(p) === targetShelfRef,
    );
    const candidate = {
      id: `pl-${trayEntry.userBook.id}`,
      userBookId: trayEntry.userBook.id,
      virtualShelfId: shelf.id || null,
      shelfKey: shelf.clientKey || shelf.id,
      slotIndex: onShelf.length,
      displayMode: 'spine',
      tiltDegrees: 0,
      zIndex: onShelf.length,
      isCurrentlyReading: trayEntry.userBook?.status === 'reading',
      userBook: trayEntry.userBook,
      book: trayEntry.book,
      edition: trayEntry.edition,
    };
    const fit = canAddToShelf(shelf, onShelf, candidate);
    if (!fit.ok) {
      setEditorFeedback({ type: 'warning', text: fit.reason });
      return;
    }
    commitDraft({
      ...editHistory.present,
      placements: normalizeShelfSlots([...editHistory.present.placements, candidate]),
      unshelvedBooks: editHistory.present.unshelvedBooks.filter(
        (u) => u.userBook.id !== trayEntry.userBook.id,
      ),
    });
  };

  return (
    <Space orientation="vertical" size="small" style={{ width: '100%' }}>
      <RoomSelectorBar
        rooms={rooms}
        activeLibrary={activeLibrary}
        isEditMode={isEditMode}
        showAmbiencePanel={showAmbiencePanel}
        onSelectRoom={handleSelectRoom}
        onToggleEditMode={handleToggleEditMode}
        onToggleAmbiencePanel={() => setShowAmbiencePanel((prev) => !prev)}
        onCreateRoom={handleCreateRoom}
        onUpdateRoomMeta={handleUpdateRoomMeta}
        isMutatingRoom={
          createLibraryMutation.isPending || updateLibraryMetaMutation.isPending
        }
      />

      {!isEditMode && editorFeedback ? (
        <Alert
          type={editorFeedback.type || 'info'}
          showIcon
          title={editorFeedback.text}
          closable
          onClose={() => setEditorFeedback(null)}
        />
      ) : null}

      {pendingOfflineConflictOp ? (
        <Alert
          type="error"
          showIcon
          title={`Offline Layout Conflict (Server v${pendingOfflineConflictOp.meta?.serverRevision ?? '?'})`}
          description={
            <Space orientation="vertical" size="small">
              <span>{pendingOfflineConflictOp.lastError}</span>
              <Space wrap size="small">
                <Button
                  size="small"
                  type="primary"
                  onClick={() => {
                    const userId =
                      queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
                      getLastOfflineAuthHint()?.id;
                    resolveLayoutConflict({
                      opId: pendingOfflineConflictOp.opId,
                      userId,
                      resolution: 'overwrite',
                      dispatch,
                      queryClient,
                    });
                  }}
                >
                  Apply My Offline Draft
                </Button>
                <Button
                  size="small"
                  onClick={() => {
                    const userId =
                      queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
                      getLastOfflineAuthHint()?.id;
                    resolveLayoutConflict({
                      opId: pendingOfflineConflictOp.opId,
                      userId,
                      resolution: 'discard',
                      dispatch,
                      queryClient,
                    });
                  }}
                >
                  Reload Server &amp; Discard Draft
                </Button>
              </Space>
            </Space>
          }
        />
      ) : null}

      {showAmbiencePanel ? (
        <RoomAmbienceDecorPanel
          library={activeLibrary}
          decorations={displayDecorations}
          onUpdateRoomMeta={handleUpdateRoomMeta}
          onSaveDecorations={handleSaveDecorations}
          isMutating={
            updateLibraryMetaMutation.isPending || saveLayoutMutation.isPending
          }
        />
      ) : null}

      {isEditMode ? (
        <VirtualEditorToolbar
          shelves={displayShelves}
          bookcases={displayBookcases}
          placements={displayPlacements}
          selectedPlacement={selectedPlacement}
          canUndo={editHistory.past.length > 0}
          canRedo={editHistory.future.length > 0}
          isDirty={isDirty}
          isSaving={saveLayoutMutation.isPending}
          conflictError={conflictState?.message || null}
          editorFeedback={editorFeedback}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={() => handleSaveLayout(null)}
          onDiscard={handleDiscard}
          onReloadLatest={handleReloadLatest}
          onRetryOverwrite={handleRetryOverwrite}
          onAddBookcase={handleAddBookcase}
          onAddShelf={handleAddShelf}
          onRenameShelf={handleRenameShelf}
          onRemoveShelf={handleRemoveShelf}
          onAutoArrange={handleAutoArrange}
          onSelectPlacedBook={(ubId) => {
            setSelectedUserBookId(ubId);
            setEditorFeedback(null);
          }}
          onChangeDisplayMode={handleChangeDisplayMode}
          onChangeTilt={handleChangeTilt}
          onKeyboardMove={handleKeyboardMove}
          onRemovePlacement={handleRemovePlacement}
        />
      ) : null}

      <LibraryCanvas
        library={activeLibrary}
        bookcases={displayBookcases}
        shelves={displayShelves}
        placements={displayPlacements}
        decorations={displayDecorations}
        decorCatalogMap={decorCatalogMap}
        themeCatalogMap={themeCatalogMap}
        isEditMode={isEditMode}
        selectedUserBookId={selectedUserBookId}
        onSelectBook={(placement) => {
          if (isEditMode) {
            setSelectedUserBookId(placement.userBookId);
            setEditorFeedback(null);
          } else {
            onSelectPlacementReadDrawer?.(placement);
          }
        }}
        onDropBook={handleDropBook}
      />

      {isEditMode || displayUnshelved.length > 0 ? (
        <UnshelvedTray
          unshelvedBooks={displayUnshelved}
          shelves={displayShelves}
          isEditMode={isEditMode}
          onPlaceBook={handlePlaceFromTray}
        />
      ) : null}

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
          {isEditMode
            ? 'Drag books between shelves, use keyboard arrows in the inspector above, or place books from your Unshelved Tray.'
            : 'Tap or click any book on the shelves to open reading progress and Start Reading.'}
        </Typography.Text>
        <Button size="small" type="link" onClick={onSwitchToList}>
          Switch to Accessible List for keyboard actions
        </Button>
      </div>
    </Space>
  );
}
