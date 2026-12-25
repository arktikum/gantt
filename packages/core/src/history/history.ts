export interface IHistoryAction<ControllerT = void> {
  readonly kind: string
  undo(controller: ControllerT): void
  redo(controller: ControllerT): void
  merge?(next: IHistoryAction<ControllerT>): IHistoryAction<ControllerT> | undefined
}

export interface IHistory<ControllerT = void> {
  back(controller: ControllerT): boolean
  forward(controller: ControllerT): boolean
}

export interface IWritableHistory<ControllerT = void> extends IHistory<ControllerT> {
  push(action: IHistoryAction<ControllerT>): void
}

export function createHistory<ControllerT = void>(): IWritableHistory<ControllerT> {
  const undoStack: IHistoryAction<ControllerT>[] = []
  const redoStack: IHistoryAction<ControllerT>[] = []
  let isApplying = false

  const apply = (controller: ControllerT, run: (controller: ControllerT) => void) => {
    isApplying = true
    try {
      run(controller)
    } finally {
      isApplying = false
    }
  }

  return {
    push(action) {
      if (isApplying) return

      const merged = undoStack.at(-1)?.merge?.(action)
      if (merged) {
        undoStack.pop()
      }
      undoStack.push(merged ?? action)
      redoStack.length = 0
    },
    back(controller: ControllerT) {
      const action = undoStack.pop()
      if (!action) return false
      redoStack.push(action)
      apply(controller, action.undo)
      return true
    },
    forward(controller: ControllerT) {
      const action = redoStack.pop()
      if (!action) return false
      undoStack.push(action)
      apply(controller, action.redo)
      return true
    },
  }
}
