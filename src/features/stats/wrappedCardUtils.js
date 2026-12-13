function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildWrappedCardSvg(wrapped) {
  const totals = wrapped?.totals || {};
  const highlights = wrapped?.highlights || {};
  const title = `Readora ${wrapped?.year || ''} Reading Wrapped`;
  const topBook = highlights.topBook?.title || 'No top book recorded';
  const topAuthor = highlights.topAuthor?.name || 'No top author recorded';
  const topGenre = highlights.topGenre?.name || 'Mixed genres';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
  <rect width="800" height="480" rx="24" fill="#F6F3EB"/>
  <rect x="24" y="24" width="752" height="432" rx="18" fill="#2D5140"/>
  <rect x="44" y="44" width="712" height="392" rx="12" fill="none" stroke="#D8C18A" stroke-width="2"/>
  <text x="64" y="96" font-family="Georgia, serif" font-size="30" font-weight="700" fill="#F6F3EB">${escapeXml(title)}</text>
  <text x="64" y="128" font-family="system-ui, sans-serif" font-size="16" fill="#BBC2B8">Reader: ${escapeXml(wrapped?.readerLabel || 'Reader')} (${escapeXml(wrapped?.periodStart || '')} to ${escapeXml(wrapped?.periodEnd || '')})</text>
  <text x="64" y="192" font-family="Georgia, serif" font-size="22" fill="#D8C18A">Books Completed: ${escapeXml(totals.booksCompleted ?? 0)}   •   Active Minutes: ${escapeXml(totals.activeMinutes ?? 0)} min</text>
  <text x="64" y="232" font-family="system-ui, sans-serif" font-size="18" fill="#F6F3EB">Pages Read: ${escapeXml(totals.totalPages ?? 0)} pp   •   Longest Streak: ${escapeXml(totals.longestStreak ?? 0)} days</text>
  <text x="64" y="286" font-family="system-ui, sans-serif" font-size="17" fill="#BBC2B8">Top Book: ${escapeXml(topBook)}</text>
  <text x="64" y="320" font-family="system-ui, sans-serif" font-size="17" fill="#BBC2B8">Top Author: ${escapeXml(topAuthor)}   •   Top Genre: ${escapeXml(topGenre)}</text>
  <text x="64" y="400" font-family="system-ui, sans-serif" font-size="13" fill="#D8C18A">Public-safe summary — private notes, shelves, prices, and loans excluded.</text>
</svg>`;
}

export function buildWrappedShareText(wrapped) {
  if (!wrapped) return '';
  const t = wrapped.totals || {};
  const h = wrapped.highlights || {};
  const lines = [
    `My ${wrapped.year} Readora Reading Wrapped (${wrapped.periodStart} to ${wrapped.periodEnd})`,
    `- Books completed: ${t.booksCompleted}`,
    `- Active reading: ${t.activeMinutes} min (Audio separate: ${t.audioMinutes} min)`,
    `- Pages read: ${t.totalPages} pp`,
    `- Longest streak: ${t.longestStreak} days`,
  ];
  if (h.topBook) lines.push(`- Most-read title: ${h.topBook.title}`);
  if (h.topAuthor) lines.push(`- Top author: ${h.topAuthor.name}`);
  if (h.topGenre) lines.push(`- Top genre: ${h.topGenre.name}`);
  if (h.topLanguage) lines.push(`- Top language: ${h.topLanguage.name}`);
  return lines.join('\n');
}
