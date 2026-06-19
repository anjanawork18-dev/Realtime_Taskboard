import type { Priority, TaskStatus } from '../../domain';

export const generatedTaskVerbs = [
  'Audit',
  'Refine',
  'Document',
  'Ship',
  'Validate',
  'Prototype',
  'Migrate',
  'Measure',
  'Review',
  'Harden',
];

export const generatedTaskDomains = [
  'billing workflow',
  'notification center',
  'analytics event map',
  'accessibility pass',
  'permissions matrix',
  'data export',
  'mobile layout',
  'release checklist',
  'search ranking',
  'QA automation',
];

export const generatedTaskDescriptions = [
  'Coordinate implementation details and capture acceptance criteria.',
  'Reduce edge-case ambiguity before the next release train.',
  'Confirm behavior across desktop, tablet, and mobile flows.',
  'Pair with design and backend owners to remove blockers.',
  'Create a small validation plan and capture follow-up risks.',
];

export const generatedTaskAssignees = [
  'Aarav Sharma',
  'Ananya Iyer',
  'Priya Nair',
  'Rohan Mehta',
  'Kavya Rao',
  'Sameer Khan',
];

export const generatedTaskStatuses: TaskStatus[] = ['todo', 'in-progress', 'done'];
export const generatedTaskPriorities: Priority[] = ['low', 'medium', 'high'];
export const generatedTaskTags = ['frontend', 'backend', 'design', 'qa', 'api', 'urgent', 'release', 'security'];
