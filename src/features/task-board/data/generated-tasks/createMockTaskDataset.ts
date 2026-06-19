import type { Task } from '../../domain';
import {
  generatedTaskAssignees,
  generatedTaskDescriptions,
  generatedTaskDomains,
  generatedTaskPriorities,
  generatedTaskStatuses,
  generatedTaskTags,
  generatedTaskVerbs,
} from './generatedTaskVocabulary';
import { REVIEW_TASK_COUNT } from './taskDatasetSizes';
import { curatedTaskSeeds, type TaskSeed } from './curatedTaskSeeds';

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
    const verb = generatedTaskVerbs[index % generatedTaskVerbs.length];
    const domain = generatedTaskDomains[(index * 7) % generatedTaskDomains.length];
    const status = generatedTaskStatuses[index % generatedTaskStatuses.length];
    const priority = generatedTaskPriorities[(index * 5) % generatedTaskPriorities.length];
    const assignee = generatedTaskAssignees[(index * 3) % generatedTaskAssignees.length];
    const firstTag = generatedTaskTags[index % generatedTaskTags.length];
    const secondTag = generatedTaskTags[(index + 4) % generatedTaskTags.length];

    tasks.push({
      id: `performance-${index + 1}`,
      title: `${verb} ${domain} #${index + 1}`,
      description: generatedTaskDescriptions[index % generatedTaskDescriptions.length],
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
