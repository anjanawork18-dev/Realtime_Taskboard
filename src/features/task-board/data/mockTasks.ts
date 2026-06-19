import type { Priority, Task, TaskStatus } from '../state/taskLogic';

export const REVIEW_TASK_COUNT = 30;
export const PERFORMANCE_TASK_COUNT = 1200;

type TaskSeed = Omit<Task, 'createdAt' | 'updatedAt' | 'version'> & {
  createdAt: string;
};

const curatedTaskSeeds: TaskSeed[] = [
  {
    id: '1',
    title: 'Implement authentication',
    description: 'Add JWT-based auth with refresh token handling.',
    status: 'todo',
    priority: 'high',
    assignee: 'John Doe',
    tags: ['backend', 'security'],
    createdAt: '2024-11-20T10:00:00Z',
  },
  {
    id: '2',
    title: 'Design new landing page',
    description: 'Create mockups for the homepage redesign.',
    status: 'in-progress',
    priority: 'medium',
    assignee: 'Jane Smith',
    tags: ['design', 'frontend'],
    createdAt: '2024-11-19T14:30:00Z',
  },
  {
    id: '3',
    title: 'Fix payment gateway bug',
    description: 'Resolve checkout failures for saved cards.',
    status: 'todo',
    priority: 'high',
    assignee: 'John Doe',
    tags: ['backend', 'urgent'],
    createdAt: '2024-11-21T09:15:00Z',
  },
  {
    id: '4',
    title: 'Build notification settings',
    description: 'Let users configure email and in-app alerts.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Priya Nair',
    tags: ['frontend', 'settings'],
    createdAt: '2024-11-22T08:20:00Z',
  },
  {
    id: '5',
    title: 'Create invoice export',
    description: 'Export monthly invoices as CSV and PDF.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Miguel Santos',
    tags: ['backend', 'billing'],
    createdAt: '2024-11-18T11:10:00Z',
  },
  {
    id: '6',
    title: 'Add empty state illustrations',
    description: 'Improve empty project and empty board screens.',
    status: 'done',
    priority: 'low',
    assignee: 'Ava Chen',
    tags: ['design', 'ux'],
    createdAt: '2024-11-17T16:45:00Z',
  },
  {
    id: '7',
    title: 'Write onboarding checklist',
    description: 'Create first-run tasks for new workspace admins.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Sam Lee',
    tags: ['docs', 'growth'],
    createdAt: '2024-11-23T09:00:00Z',
  },
  {
    id: '8',
    title: 'Optimize dashboard charts',
    description: 'Reduce render cost for large analytics datasets.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Priya Nair',
    tags: ['performance', 'frontend'],
    createdAt: '2024-11-16T13:35:00Z',
  },
  {
    id: '9',
    title: 'Review accessibility labels',
    description: 'Audit buttons, inputs, and modal labels.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Jane Smith',
    tags: ['accessibility', 'qa'],
    createdAt: '2024-11-24T10:25:00Z',
  },
  {
    id: '10',
    title: 'Set up audit logging',
    description: 'Track admin changes to billing and permissions.',
    status: 'done',
    priority: 'high',
    assignee: 'Miguel Santos',
    tags: ['backend', 'security'],
    createdAt: '2024-11-15T12:10:00Z',
  },
  {
    id: '11',
    title: 'Improve mobile task cards',
    description: 'Tune spacing and tap targets on small screens.',
    status: 'todo',
    priority: 'low',
    assignee: 'Ava Chen',
    tags: ['mobile', 'frontend'],
    createdAt: '2024-11-25T08:40:00Z',
  },
  {
    id: '12',
    title: 'Add team invitation flow',
    description: 'Invite members by email and assign workspace roles.',
    status: 'in-progress',
    priority: 'medium',
    assignee: 'John Doe',
    tags: ['frontend', 'permissions'],
    createdAt: '2024-11-14T09:55:00Z',
  },
  {
    id: '13',
    title: 'Document API rate limits',
    description: 'Publish usage limits and retry guidance.',
    status: 'done',
    priority: 'low',
    assignee: 'Sam Lee',
    tags: ['docs', 'api'],
    createdAt: '2024-11-13T15:15:00Z',
  },
  {
    id: '14',
    title: 'Fix avatar upload errors',
    description: 'Handle oversized images and unsupported formats.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Priya Nair',
    tags: ['frontend', 'profile'],
    createdAt: '2024-11-26T10:05:00Z',
  },
  {
    id: '15',
    title: 'Add regression tests for filters',
    description: 'Cover assignee, priority, and search combinations.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Sam Lee',
    tags: ['tests', 'qa'],
    createdAt: '2024-11-12T14:20:00Z',
  },
  {
    id: '16',
    title: 'Create release notes modal',
    description: 'Show recent product updates after deployment.',
    status: 'todo',
    priority: 'low',
    assignee: 'Jane Smith',
    tags: ['frontend', 'release'],
    createdAt: '2024-11-27T11:35:00Z',
  },
  {
    id: '17',
    title: 'Refactor permission checks',
    description: 'Centralize role checks for workspace actions.',
    status: 'done',
    priority: 'medium',
    assignee: 'Miguel Santos',
    tags: ['backend', 'permissions'],
    createdAt: '2024-11-11T09:45:00Z',
  },
  {
    id: '18',
    title: 'Prototype command palette',
    description: 'Open tasks, filters, and settings from keyboard search.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Ava Chen',
    tags: ['ux', 'keyboard'],
    createdAt: '2024-11-28T13:05:00Z',
  },
  {
    id: '19',
    title: 'Improve error toast copy',
    description: 'Make validation and network messages more actionable.',
    status: 'in-progress',
    priority: 'low',
    assignee: 'Sam Lee',
    tags: ['copy', 'ux'],
    createdAt: '2024-11-10T16:10:00Z',
  },
  {
    id: '20',
    title: 'Add billing retry job',
    description: 'Retry failed subscription renewals with backoff.',
    status: 'todo',
    priority: 'high',
    assignee: 'Miguel Santos',
    tags: ['billing', 'backend'],
    createdAt: '2024-11-29T08:50:00Z',
  },
  {
    id: '21',
    title: 'Polish dark mode colors',
    description: 'Check text contrast for filters and form controls.',
    status: 'done',
    priority: 'medium',
    assignee: 'Ava Chen',
    tags: ['design', 'accessibility'],
    createdAt: '2024-11-09T10:30:00Z',
  },
  {
    id: '22',
    title: 'Add webhook delivery logs',
    description: 'Show delivery status, response code, and retry count.',
    status: 'todo',
    priority: 'medium',
    assignee: 'John Doe',
    tags: ['api', 'backend'],
    createdAt: '2024-11-30T12:00:00Z',
  },
  {
    id: '23',
    title: 'Create QA smoke checklist',
    description: 'Define pre-release checks for the task board.',
    status: 'in-progress',
    priority: 'medium',
    assignee: 'Sam Lee',
    tags: ['qa', 'release'],
    createdAt: '2024-11-08T09:20:00Z',
  },
  {
    id: '24',
    title: 'Cache user preferences',
    description: 'Persist theme and preferred filters locally.',
    status: 'done',
    priority: 'low',
    assignee: 'Priya Nair',
    tags: ['frontend', 'storage'],
    createdAt: '2024-11-07T15:40:00Z',
  },
  {
    id: '25',
    title: 'Add workspace switcher',
    description: 'Let users move between multiple workspaces quickly.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Jane Smith',
    tags: ['frontend', 'navigation'],
    createdAt: '2024-12-01T10:10:00Z',
  },
  {
    id: '26',
    title: 'Harden session timeout',
    description: 'Warn users before automatic sign-out.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'John Doe',
    tags: ['security', 'auth'],
    createdAt: '2024-11-06T11:25:00Z',
  },
  {
    id: '27',
    title: 'Review data retention copy',
    description: 'Clarify retention periods in account settings.',
    status: 'todo',
    priority: 'low',
    assignee: 'Sam Lee',
    tags: ['copy', 'compliance'],
    createdAt: '2024-12-02T14:00:00Z',
  },
  {
    id: '28',
    title: 'Improve drag preview styling',
    description: 'Make dragged cards easier to track across columns.',
    status: 'done',
    priority: 'low',
    assignee: 'Ava Chen',
    tags: ['ux', 'frontend'],
    createdAt: '2024-11-05T08:15:00Z',
  },
  {
    id: '29',
    title: 'Add project archive action',
    description: 'Allow admins to archive completed projects safely.',
    status: 'todo',
    priority: 'medium',
    assignee: 'Miguel Santos',
    tags: ['backend', 'admin'],
    createdAt: '2024-12-03T09:30:00Z',
  },
  {
    id: '30',
    title: 'Validate password reset flow',
    description: 'Test token expiry, resend, and invalid-link states.',
    status: 'in-progress',
    priority: 'high',
    assignee: 'Jane Smith',
    tags: ['qa', 'auth'],
    createdAt: '2024-11-04T13:50:00Z',
  },
];

const verbs = [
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

const domains = [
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

const descriptions = [
  'Coordinate implementation details and capture acceptance criteria.',
  'Reduce edge-case ambiguity before the next release train.',
  'Confirm behavior across desktop, tablet, and mobile flows.',
  'Pair with design and backend owners to remove blockers.',
  'Create a small validation plan and capture follow-up risks.',
];

const assignees = ['John Doe', 'Jane Smith', 'Priya Nair', 'Miguel Santos', 'Ava Chen', 'Sam Lee'];
const statuses: TaskStatus[] = ['todo', 'in-progress', 'done'];
const priorities: Priority[] = ['low', 'medium', 'high'];
const tags = ['frontend', 'backend', 'design', 'qa', 'api', 'urgent', 'release', 'security'];

function withRuntimeFields(seed: TaskSeed): Task {
  return {
    ...seed,
    updatedAt: seed.createdAt,
    version: 1,
  };
}

export function createMockTasks(total = REVIEW_TASK_COUNT): Task[] {
  const tasks = curatedTaskSeeds.slice(0, Math.min(total, curatedTaskSeeds.length)).map(withRuntimeFields);

  for (let index = curatedTaskSeeds.length; index < total; index += 1) {
    const dayOffset = index % 70;
    const createdAt = new Date(Date.UTC(2024, 10, 1 + dayOffset, 9 + (index % 8), index % 60));
    const verb = verbs[index % verbs.length];
    const domain = domains[(index * 7) % domains.length];
    const status = statuses[index % statuses.length];
    const priority = priorities[(index * 5) % priorities.length];
    const assignee = assignees[(index * 3) % assignees.length];
    const firstTag = tags[index % tags.length];
    const secondTag = tags[(index + 4) % tags.length];

    tasks.push({
      id: `performance-${index + 1}`,
      title: `${verb} ${domain} #${index + 1}`,
      description: descriptions[index % descriptions.length],
      status,
      priority,
      assignee,
      tags: firstTag === secondTag ? [firstTag] : [firstTag, secondTag],
      createdAt: createdAt.toISOString(),
      updatedAt: createdAt.toISOString(),
      version: 1,
    });
  }

  return tasks;
}
