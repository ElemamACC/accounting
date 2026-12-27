export interface ClosingTask {
  id: string;
  completed: boolean;
}

export interface ClosingStatus {
  complete: boolean;
  incompleteTaskIds: string[];
}

export function evaluateClosingChecklist(
  tasks: ClosingTask[]
): ClosingStatus {
  if (
    tasks.length === 0 ||
    tasks.some((task) => !task.id) ||
    new Set(tasks.map((task) => task.id)).size !== tasks.length
  ) {
    throw new RangeError('Closing tasks must have unique non-empty identifiers.');
  }
  const incompleteTaskIds = tasks
    .filter((task) => !task.completed)
    .map((task) => task.id);
  return {
    complete: incompleteTaskIds.length === 0,
    incompleteTaskIds
  };
}
