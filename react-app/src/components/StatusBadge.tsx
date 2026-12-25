import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { en } from '../i18n/en'
import type { BudgetStatus } from '../types/domain'

interface StatusBadgeProps {
  status: BudgetStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'fits') {
    return (
      <span className="status-badge status-fits" aria-label={en.results.status.fits}>
        <CheckCircle2 size={16} strokeWidth={2.5} aria-hidden="true" />
        <span>{en.results.status.fits}</span>
      </span>
    )
  }

  if (status === 'tight') {
    return (
      <span className="status-badge status-tight" aria-label={en.results.status.tight}>
        <AlertTriangle size={16} strokeWidth={2.5} aria-hidden="true" />
        <span>{en.results.status.tight}</span>
      </span>
    )
  }

  return (
    <span className="status-badge status-over" aria-label={en.results.status.over}>
      <XCircle size={16} strokeWidth={2.5} aria-hidden="true" />
      <span>{en.results.status.over}</span>
    </span>
  )
}
