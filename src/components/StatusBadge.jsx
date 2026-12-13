import { Tag } from 'antd';
import { CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

/**
 * Accessible status indicator using Ant Design Tag and Lucide icons.
 */
export function StatusBadge({ state, label }) {
  const config = {
    healthy: { color: 'success', icon: <CheckCircle2 size={14} aria-hidden="true" /> },
    unhealthy: { color: 'error', icon: <AlertTriangle size={14} aria-hidden="true" /> },
    loading: { color: 'processing', icon: <Loader2 size={14} aria-hidden="true" /> },
  }[state] ?? { color: 'default', icon: null };

  return (
    <Tag
      color={config.color}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '2px 10px',
        fontWeight: 500,
      }}
    >
      {config.icon}
      <span>{label}</span>
    </Tag>
  );
}
