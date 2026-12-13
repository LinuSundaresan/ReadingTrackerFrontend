import { Alert, Button, Modal, Space, Tag, Typography } from 'antd';
import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { buildQuoteCardShareText, buildQuoteCardSvg } from './quoteCardSvg.js';
import { QUOTE_CARD_THEMES } from './useJournal.js';

function QuoteCardBody({ quote }) {
  const [selectedTheme, setSelectedTheme] = useState(() => quote?.cardTheme || 'cozy_plaster');
  const [copied, setCopied] = useState(false);

  const palette = QUOTE_CARD_THEMES[selectedTheme] || QUOTE_CARD_THEMES.cozy_plaster;
  const authors = (quote?.book?.authors || []).map((a) => a.name).join(', ');
  const locator = [
    quote?.chapter ? `Ch. ${quote.chapter}` : null,
    quote?.page !== null && quote?.page !== undefined ? `p. ${quote.page}` : null,
  ]
    .filter(Boolean)
    .join(' • ');

  const handleCopyShareText = async () => {
    const shareText = buildQuoteCardShareText(quote);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadSvg = () => {
    const svgText = buildQuoteCardSvg(quote, selectedTheme);
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `readora-quote-${quote.id || 'card'}.svg`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      {quote?.visibility === 'private' ? (
        <Alert
          type="info"
          showIcon
          title="This quote is set to Private"
          description="You can still generate or download a personal quote card or copy its formatted attribution."
        />
      ) : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
          Card Style:
        </Typography.Text>
        {Object.values(QUOTE_CARD_THEMES).map((theme) => (
          <Button
            key={theme.key}
            size="small"
            type={selectedTheme === theme.key ? 'primary' : 'default'}
            onClick={() => setSelectedTheme(theme.key)}
          >
            {theme.label}
          </Button>
        ))}
      </div>

      {/* Pure React JSX preview of original Cozy Corner quote card (never raw HTML) */}
      <div
        aria-label="Generated quote card preview"
        style={{
          background: palette.bg,
          padding: '20px',
          borderRadius: '16px',
        }}
      >
        <div
          style={{
            background: palette.surface,
            border: `2px solid ${palette.border}`,
            borderRadius: '12px',
            padding: '24px 24px 18px',
            color: palette.text,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              fontFamily: 'Georgia, serif',
              fontSize: '36px',
              lineHeight: 0.7,
              fontWeight: 700,
              color: palette.accent,
            }}
          >
            “
          </span>

          <blockquote
            style={{
              margin: 0,
              fontFamily: "Georgia, 'Noto Serif Malayalam', serif",
              fontSize: '18px',
              lineHeight: 1.55,
              color: palette.text,
              whiteSpace: 'pre-wrap',
            }}
          >
            {quote?.excerpt}
          </blockquote>

          {quote?.personalNote ? (
            <div
              style={{
                fontSize: '13px',
                fontStyle: 'italic',
                color: palette.muted,
                borderLeft: `3px solid ${palette.border}`,
                paddingLeft: '10px',
                whiteSpace: 'pre-wrap',
              }}
            >
              Reflection: {quote.personalNote}
            </div>
          ) : null}

          <div
            style={{
              borderTop: `1px solid ${palette.border}`,
              paddingTop: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: palette.text }}>
                {quote?.book?.title || 'Untitled Book'}
              </div>
              <div style={{ fontSize: '12px', color: palette.muted }}>
                {[authors, locator].filter(Boolean).join(' • ') || 'Personal Reading Journal'}
              </div>
            </div>
            <Tag color={quote?.visibility === 'public' ? 'green' : 'default'}>
              Readora
            </Tag>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '8px' }}>
        <Button
          icon={copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          onClick={handleCopyShareText}
        >
          {copied ? 'Copied Attribution' : 'Copy Share Text'}
        </Button>
        <Button
          type="primary"
          icon={<Download size={14} aria-hidden="true" />}
          onClick={handleDownloadSvg}
        >
          Download Quote Card (SVG)
        </Button>
      </div>
    </Space>
  );
}

export function QuoteCardModal({ open, quote = null, onClose }) {
  return (
    <Modal
      open={open}
      title="Original Quote Card"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={660}
    >
      {open && quote ? <QuoteCardBody key={quote.id} quote={quote} /> : null}
    </Modal>
  );
}
