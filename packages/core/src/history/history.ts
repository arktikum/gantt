export interface IHistoryAction {
  readonly kind: string
  undo(): void
  redo(): void
  merge?(next: IHistoryAction): IHistoryAction | undefined
}

export interface IHistory {
  back(): boolean
  forward(): boolean
}

export interface IWritableHistory extends IHistory {
  push(action: IHistoryAction): void
}

export function createHistory(): IWritableHistory {
  const undoStack: IHistoryAction[] = []
  const redoStack: IHistoryAction[] = []
  let isApplying = false

  const apply = (run: () => void) => {
    isApplying = true
    try {
      run()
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
    back() {
      const action = undoStack.pop()
      if (!action) return false
      redoStack.push(action)
      apply(action.undo)
      return true
    },
    forward() {
      const action = redoStack.pop()
      if (!action) return false
      undoStack.push(action)
      apply(action.redo)
      return true
    },
  }
}
