import { Badge } from '../common/Badge';

import {
  BUDGET_LABELS,
  BUDGET_BADGES,
} from '../../utils/budgetWorkflow';

export function BudgetStatusBadge({ status }) {
  return (
    <Badge
      variant={
        BUDGET_BADGES[status] || 'badge-slate'
      }
    >
      {BUDGET_LABELS[status] || status}
    </Badge>
  );
}
