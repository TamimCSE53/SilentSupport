import { BadgeCheck, Clock } from 'lucide-react';

export default function VerifiedBadge({ verified = false, pending = false, compact = false }) {
  if (verified) {
    return (
      <span
        title="Admin-Verified Doctor"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: compact ? '2px 8px' : '4px 10px',
          borderRadius: '999px',
          fontSize: compact ? '0.72rem' : '0.78rem',
          fontWeight: 700,
          color: 'var(--badge-text)',
          background: 'var(--badge-bg)',
          border: '1px solid var(--badge-border)',
          whiteSpace: 'nowrap',
        }}
      >
        <BadgeCheck size={compact ? 13 : 15} />
        Verified Doctor
      </span>
    );
  }

  if (pending) {
    return (
      <span
        title="Awaiting Admin Verification"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: compact ? '2px 8px' : '4px 10px',
          borderRadius: '999px',
          fontSize: compact ? '0.72rem' : '0.78rem',
          fontWeight: 700,
          color: 'var(--warning)',
          background: 'rgba(212, 122, 85, 0.14)',
          border: '1px solid rgba(212, 122, 85, 0.38)',
          whiteSpace: 'nowrap',
        }}
      >
        <Clock size={compact ? 12 : 14} />
        Pending Verification
      </span>
    );
  }

  return null;
}
