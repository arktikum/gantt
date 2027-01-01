/** The change isn't possible with the current tasks. The message is for the user, and other errors are bugs. */
export class GanttError extends Error {
  override readonly name = 'GanttError'
}
