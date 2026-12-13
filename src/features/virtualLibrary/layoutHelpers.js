export const COZY_BOOK_PALETTES = [
  { name: 'forest', bg: '#2D5140', accent: '#D8C18A', text: '#F6F3EB' },
  { name: 'oak', bg: '#7A4C2E', accent: '#E8D5A7', text: '#FCF9F2' },
  { name: 'sage', bg: '#3B5C4B', accent: '#D8C18A', text: '#F6F3EB' },
  { name: 'walnut', bg: '#5B4636', accent: '#D8C18A', text: '#F6F3EB' },
  { name: 'slate', bg: '#2B4141', accent: '#BBC2B8', text: '#F6F3EB' },
  { name: 'ochre', bg: '#8C6239', accent: '#F6F3EB', text: '#FCF9F2' },
];

export function getBookColorPalette(seedString = '') {
  let hash = 0;
  for (let i = 0; i < seedString.length; i += 1) {
    hash = (hash * 31 + seedString.charCodeAt(i)) >>> 0;
  }
  return COZY_BOOK_PALETTES[hash % COZY_BOOK_PALETTES.length];
}

export function getSlotDimensions(displayMode = 'spine', tiltDegrees = 0) {
  if (displayMode === 'cover') return { width: 100, height: 148 };
  if (displayMode === 'stack') return { width: 136, height: 42 };
  const baseWidth = 48;
  const baseHeight = 152;
  if (tiltDegrees) {
    const rad = (Math.abs(Number(tiltDegrees)) * Math.PI) / 180;
    return {
      width: baseWidth + Math.ceil(Math.sin(rad) * baseHeight * 0.45),
      height: baseHeight,
    };
  }
  return { width: baseWidth, height: baseHeight };
}

/**
 * Compute logical `(x, y, width, height)` for each placement resting on `shelf.baselineY`.
 * Reserves horizontal stack footprint and stacks consecutive/grouped horizontal items vertically.
 */
export function computeShelfLayout(shelf, placements = []) {
  const paddingX = 24;
  const gapX = 12;
  let cursorX = shelf.x + paddingX;
  const maxRight = shelf.x + shelf.width - paddingX;
  const sorted = [...placements].sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const positioned = [];
  const stackPositions = new Map();

  for (const placement of sorted) {
    if (placement.displayMode === 'stack') {
      const groupId = placement.stackGroupId || `stack-${shelf.id}-${placement.slotIndex}`;
      let stackInfo = stackPositions.get(groupId);
      const dims = getSlotDimensions('stack', 0);

      if (!stackInfo) {
        if (cursorX + dims.width > maxRight) break;
        stackInfo = { x: cursorX, count: 0 };
        stackPositions.set(groupId, stackInfo);
        cursorX += dims.width + gapX;
      }

      const level = stackInfo.count;
      stackInfo.count += 1;
      positioned.push({
        placement,
        x: stackInfo.x,
        y: shelf.baselineY - dims.height * (level + 1),
        width: dims.width,
        height: dims.height,
      });
    } else {
      const dims = getSlotDimensions(placement.displayMode, placement.tiltDegrees);
      if (cursorX + dims.width > maxRight) break;
      positioned.push({
        placement,
        x: cursorX,
        y: shelf.baselineY - dims.height,
        width: dims.width,
        height: dims.height,
      });
      cursorX += dims.width + gapX;
    }
  }

  return positioned;
}

export function getShelfRef(shelf) {
  return String(shelf.id || shelf.clientKey);
}

export function getPlacementShelfRef(placement) {
  return String(placement.virtualShelfId || placement.shelfKey);
}

export function normalizeShelfSlots(placements = []) {
  const byShelf = new Map();
  for (const p of placements) {
    const ref = getPlacementShelfRef(p);
    if (!byShelf.has(ref)) byShelf.set(ref, []);
    byShelf.get(ref).push(p);
  }

  const normalized = [];
  for (const list of byShelf.values()) {
    list.sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
    list.forEach((p, idx) => {
      normalized.push({
        ...p,
        slotIndex: idx,
        zIndex: idx,
      });
    });
  }
  return normalized;
}

export function canAddToShelf(shelf, placementsOnShelf, candidatePlacement) {
  if (placementsOnShelf.length >= (shelf.maxCapacity ?? 10)) {
    return { ok: false, reason: `"${shelf.label}" is at full capacity (${shelf.maxCapacity}).` };
  }
  const testList = [...placementsOnShelf, candidatePlacement];
  const laidOut = computeShelfLayout(shelf, testList);
  if (laidOut.length < testList.length) {
    return { ok: false, reason: `Not enough horizontal space left on "${shelf.label}".` };
  }
  return { ok: true };
}

/**
 * Snap a dropped Konva coordinate `(dropX, dropY)` to the nearest shelf and slot index.
 */
export function findSnapTarget(dropX, dropY, shelves = [], placements = [], draggedUserBookId = '') {
  if (!shelves.length) return null;

  let bestShelf = null;
  let bestDist = Infinity;

  for (const shelf of shelves) {
    const withinX = dropX >= shelf.x - 40 && dropX <= shelf.x + shelf.width + 40;
    if (!withinX) continue;
    const shelfCenterY = shelf.baselineY - 76;
    const dist = Math.abs(dropY - shelfCenterY);
    if (dist < bestDist && dist <= 130) {
      bestDist = dist;
      bestShelf = shelf;
    }
  }

  if (!bestShelf) return null;
  const targetShelfRef = getShelfRef(bestShelf);
  const shelfItems = placements
    .filter(
      (p) => getPlacementShelfRef(p) === targetShelfRef && p.userBookId !== draggedUserBookId,
    )
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));

  const positioned = computeShelfLayout(bestShelf, shelfItems);
  let targetSlotIndex = shelfItems.length;
  for (let i = 0; i < positioned.length; i += 1) {
    const midX = positioned[i].x + positioned[i].width / 2;
    if (dropX < midX) {
      targetSlotIndex = i;
      break;
    }
  }

  return {
    shelf: bestShelf,
    shelfRef: targetShelfRef,
    slotIndex: targetSlotIndex,
  };
}

export function movePlacementBetweenSlots({
  placements = [],
  userBookId,
  targetShelfRef,
  targetSlotIndex,
  shelves = [],
}) {
  const moving = placements.find((p) => p.userBookId === userBookId);
  const targetShelf = shelves.find((s) => getShelfRef(s) === targetShelfRef);
  if (!moving || !targetShelf) return { ok: false, placements, reason: 'Invalid target shelf.' };

  const remaining = placements.filter((p) => p.userBookId !== userBookId);
  const itemsOnTarget = remaining
    .filter((p) => getPlacementShelfRef(p) === targetShelfRef)
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));

  const fit = canAddToShelf(targetShelf, itemsOnTarget, moving);
  if (!fit.ok) return { ok: false, placements, reason: fit.reason };

  const clampedIdx = Math.max(0, Math.min(targetSlotIndex, itemsOnTarget.length));
  const updatedMoving = {
    ...moving,
    virtualShelfId: targetShelf.id || null,
    shelfKey: targetShelf.clientKey || targetShelf.id,
    slotIndex: clampedIdx,
  };

  const mergedTarget = [
    ...itemsOnTarget.slice(0, clampedIdx),
    updatedMoving,
    ...itemsOnTarget.slice(clampedIdx),
  ].map((p, idx) => ({ ...p, slotIndex: idx, zIndex: idx }));

  const others = remaining.filter((p) => getPlacementShelfRef(p) !== targetShelfRef);
  return {
    ok: true,
    placements: normalizeShelfSlots([...others, ...mergedTarget]),
  };
}

export function movePlacementByKeyboard({ placement, direction, shelves = [], placements = [] }) {
  const currentShelfRef = getPlacementShelfRef(placement);
  const orderedShelves = [...shelves].sort(
    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || a.baselineY - b.baselineY,
  );
  const shelfPos = orderedShelves.findIndex((s) => getShelfRef(s) === currentShelfRef);
  if (shelfPos === -1) return { ok: false, placements, reason: 'Shelf not found.' };

  const onSameShelf = placements
    .filter((p) => getPlacementShelfRef(p) === currentShelfRef)
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const currentIdx = onSameShelf.findIndex((p) => p.userBookId === placement.userBookId);

  if (direction === 'left') {
    if (currentIdx <= 0) return { ok: false, placements, reason: 'Already at the start of the shelf.' };
    return movePlacementBetweenSlots({
      placements,
      userBookId: placement.userBookId,
      targetShelfRef: currentShelfRef,
      targetSlotIndex: currentIdx - 1,
      shelves,
    });
  }

  if (direction === 'right') {
    if (currentIdx >= onSameShelf.length - 1) {
      return { ok: false, placements, reason: 'Already at the end of the shelf.' };
    }
    return movePlacementBetweenSlots({
      placements,
      userBookId: placement.userBookId,
      targetShelfRef: currentShelfRef,
      targetSlotIndex: currentIdx + 1,
      shelves,
    });
  }

  if (direction === 'shelf_up' || direction === 'shelf_down') {
    const nextShelfIdx = direction === 'shelf_up' ? shelfPos - 1 : shelfPos + 1;
    if (nextShelfIdx < 0 || nextShelfIdx >= orderedShelves.length) {
      return { ok: false, placements, reason: 'No adjacent shelf in that direction.' };
    }
    const targetShelf = orderedShelves[nextShelfIdx];
    const targetRef = getShelfRef(targetShelf);
    const itemsOnTarget = placements.filter((p) => getPlacementShelfRef(p) === targetRef);
    return movePlacementBetweenSlots({
      placements,
      userBookId: placement.userBookId,
      targetShelfRef: targetRef,
      targetSlotIndex: itemsOnTarget.length,
      shelves,
    });
  }

  return { ok: false, placements, reason: 'Unsupported move direction.' };
}

export function autoArrangePlacements({ shelves = [], placements = [], criteria = 'title' }) {
  const orderedShelves = [...shelves].sort(
    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || a.baselineY - b.baselineY,
  );
  if (!orderedShelves.length) return placements;

  const sorted = [...placements].sort((a, b) => {
    if (criteria === 'author') {
      const aAuth = a.book?.authors?.[0]?.name || 'zzz';
      const bAuth = b.book?.authors?.[0]?.name || 'zzz';
      return aAuth.localeCompare(bAuth);
    }
    if (criteria === 'genre') {
      const aGenre = a.book?.genres?.[0] || 'zzz';
      const bGenre = b.book?.genres?.[0] || 'zzz';
      return aGenre.localeCompare(bGenre);
    }
    if (criteria === 'colour') {
      const aPal = getBookColorPalette(a.book?.id || a.userBookId).name;
      const bPal = getBookColorPalette(b.book?.id || b.userBookId).name;
      return aPal.localeCompare(bPal);
    }
    return (a.book?.title || '').localeCompare(b.book?.title || '');
  });

  const next = [];
  const shelfBuckets = orderedShelves.map((s) => ({
    shelf: s,
    ref: getShelfRef(s),
    items: [],
  }));

  for (const item of sorted) {
    const bucket = shelfBuckets.find((b) => canAddToShelf(b.shelf, b.items, item).ok);
    if (!bucket) break;
    const slotIndex = bucket.items.length;
    const updated = {
      ...item,
      virtualShelfId: bucket.shelf.id || null,
      shelfKey: bucket.shelf.clientKey || bucket.shelf.id,
      slotIndex,
      zIndex: slotIndex,
    };
    bucket.items.push(updated);
    next.push(updated);
  }

  return next;
}
