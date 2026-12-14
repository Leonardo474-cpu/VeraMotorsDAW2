import { Badge } from '../common/Badge';

import {
  COMPLAINT_LABELS,
  COMPLAINT_BADGES,
} from '../../utils/feedbackWorkflow';

export function ComplaintStatusBadge({ status }) {
  return (
    <Badge
      variant={
        COMPLAINT_BADGES[status] ||
        'badge-slate'
      }
    >
      {COMPLAINT_LABELS[status] || status}
    </Badge>
  );
}
