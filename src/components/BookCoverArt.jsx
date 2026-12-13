import { useState } from 'react';

/**
 * Render an attributed book cover image or Readora's original Cozy Corner fallback cover.
 */
export function BookCoverArt({
  cover,
  title = 'Untitled',
  authorName = '',
  width = 96,
  height = 140,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(cover?.url) && !imageFailed;

  if (showImage) {
    return (
      <img
        src={cover.url}
        alt={`${title} cover`}
        loading="lazy"
        onError={() => setImageFailed(true)}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          objectFit: 'cover',
          borderRadius: '8px',
          border: '1px solid var(--color-border)',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`${title} fallback book cover`}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: '8px',
        background: 'linear-gradient(155deg, #2D5140 0%, #263D30 100%)',
        border: '2px solid var(--color-gold)',
        color: '#F6F3EB',
        padding: '10px 8px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        flexShrink: 0,
        boxShadow: 'inset 4px 0 0 rgba(216, 193, 138, 0.35)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '28px',
          height: '3px',
          background: '#D8C18A',
          borderRadius: '2px',
        }}
      />
      <div
        className="readora-serif"
        style={{
          fontSize: width >= 110 ? '13px' : '11px',
          lineHeight: 1.25,
          fontWeight: 700,
          color: '#F6F3EB',
          display: '-webkit-box',
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: '10px',
          color: '#D8C18A',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {authorName || 'Readora'}
      </div>
    </div>
  );
}
