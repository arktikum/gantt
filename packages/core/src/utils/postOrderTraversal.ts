import type { TaskId } from '@/types/index.ts'

export function postOrderTraversal(
  rootId: TaskId,
  shouldVisit: (taskId: TaskId, isVisited: boolean) => boolean,
  getChildren: (taskId: TaskId) => readonly TaskId[],
  callback: (taskId: TaskId) => void
): void {
  const visited = new Set<TaskId>([rootId])
  const stack = [{ taskId: rootId, children: getChildren(rootId), childIndex: 0 }]

  while (stack.length > 0) {
    const top = stack[stack.length - 1]!
    const { taskId, children, childIndex } = top

    if (childIndex < children.length) {
      const childId = children[childIndex]!

      if (shouldVisit(childId, visited.has(childId))) {
        stack.push({ taskId: childId, children: getChildren(childId), childIndex: 0 })
        visited.add(childId)
      }

      top.childIndex++
    } else {
      callback(taskId)
      stack.pop()
    }
  }
}
