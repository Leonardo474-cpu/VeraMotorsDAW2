import { Badge } from '../common/Badge';

import {
  ORDER_LABELS,
  ORDER_BADGES,
} from '../../utils/orderWorkflow';

export function OrderStatusBadge({ status }) {
  return (
    <Badge
      variant={
        ORDER_BADGES[status] || 'badge-slate'
      }
    >
      {ORDER_LABELS[status] || status}
    </Badge>
  );
}
