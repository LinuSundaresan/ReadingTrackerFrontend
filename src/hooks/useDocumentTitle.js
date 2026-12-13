import { useEffect } from 'react';

/**
 * Keep the document title synchronized with the active route.
 * @param {string} title
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Readora` : 'Readora — Reading Tracker';
  }, [title]);
}
