import { QUOTE_CARD_THEMES } from './useJournal.js';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTextLines(text, maxCharsPerLine = 46, maxLines = 9) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function buildQuoteCardShareText(quote) {
  const title = quote?.book?.title || 'Untitled Book';
  const authors = (quote?.book?.authors || []).map((a) => a.name).join(', ');
  const locator = [
    quote?.chapter ? `Ch. ${quote.chapter}` : null,
    quote?.page !== null && quote?.page !== undefined ? `p. ${quote.page}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  const parts = [`“${quote?.excerpt || ''}”`, `— ${title}${authors ? ` by ${authors}` : ''}${locator ? ` (${locator})` : ''}`];
  if (quote?.personalNote) {
    parts.push(`Reflection: ${quote.personalNote}`);
  }
  return parts.join('\n');
}

export function buildQuoteCardSvg(quote, themeKey) {
  const palette = QUOTE_CARD_THEMES[themeKey || quote?.cardTheme] || QUOTE_CARD_THEMES.cozy_plaster;
  const excerptLines = wrapTextLines(quote?.excerpt || '', 44, 8);
  const reflectionLines = quote?.personalNote
    ? wrapTextLines(`Reflection: ${quote.personalNote}`, 54, 2)
    : [];

  const title = quote?.book?.title || 'Untitled Book';
  const authors = (quote?.book?.authors || []).map((a) => a.name).join(', ');
  const locator = [
    quote?.chapter ? `Ch. ${quote.chapter}` : null,
    quote?.page !== null && quote?.page !== undefined ? `p. ${quote.page}` : null,
  ]
    .filter(Boolean)
    .join(' • ');

  const startY = 128;
  const lineHeight = 32;
  const excerptTspans = excerptLines
    .map(
      (line, idx) =>
        `<tspan x="72" y="${startY + idx * lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join('');

  const reflectionY = startY + excerptLines.length * lineHeight + 28;
  const reflectionTspans = reflectionLines
    .map(
      (line, idx) =>
        `<tspan x="72" y="${reflectionY + idx * 22}">${escapeXml(line)}</tspan>`,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
  <rect x="0" y="0" width="800" height="520" rx="24" fill="${palette.bg}" />
  <rect x="24" y="24" width="752" height="472" rx="18" fill="${palette.surface}" stroke="${palette.border}" stroke-width="2" />
  <circle cx="716" cy="84" r="34" fill="${palette.accent}" opacity="0.14" />
  <path d="M52 72 L52 48 L76 48" fill="none" stroke="${palette.accent}" stroke-width="3" stroke-linecap="round" />
  <text x="72" y="92" font-family="Georgia, 'Noto Serif Malayalam', serif" font-size="44" font-weight="bold" fill="${palette.accent}">“</text>
  <text font-family="Georgia, 'Noto Serif Malayalam', serif" font-size="22" fill="${palette.text}">${excerptTspans}</text>
  ${
    reflectionLines.length > 0
      ? `<text font-family="system-ui, 'Noto Sans Malayalam', sans-serif" font-size="14" font-style="italic" fill="${palette.muted}">${reflectionTspans}</text>`
      : ''
  }
  <line x1="72" y1="418" x2="728" y2="418" stroke="${palette.border}" stroke-width="1.5" opacity="0.6" />
  <text x="72" y="448" font-family="Georgia, 'Noto Serif Malayalam', serif" font-size="17" font-weight="bold" fill="${palette.text}">${escapeXml(title)}</text>
  <text x="72" y="472" font-family="system-ui, 'Noto Sans Malayalam', sans-serif" font-size="13" fill="${palette.muted}">${escapeXml([authors, locator].filter(Boolean).join(' • ') || 'Personal Reading Journal')}</text>
  <text x="728" y="472" text-anchor="end" font-family="Georgia, serif" font-size="13" font-weight="bold" fill="${palette.accent}">Readora</text>
</svg>`;
}
