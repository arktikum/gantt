import type { IEventEmitter, Unsubscribe } from '@/types/index.ts'

export class EventEmitter<TEventMap> implements IEventEmitter<TEventMap> {
  private listeners = new Map<keyof TEventMap, Set<(payload: unknown) => void>>()

  on<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }

    const handlers = this.listeners.get(event)!
    handlers.add(handler as (payload: unknown) => void)

    return () => this.off(event, handler)
  }

  once<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): Unsubscribe {
    const wrappedHandler = (payload: TEventMap[K]) => {
      this.off(event, wrappedHandler)
      handler(payload)
    }

    return this.on(event, wrappedHandler)
  }

  off<K extends keyof TEventMap>(event: K, handler: (payload: TEventMap[K]) => void): void {
    const handlers = this.listeners.get(event)
    if (handlers) {
      handlers.delete(handler as (payload: unknown) => void)
      if (handlers.size === 0) {
        this.listeners.delete(event)
      }
    }
  }

  emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void {
    const handlers = this.listeners.get(event)
    if (handlers) {
      // Create a copy to avoid issues if handlers modify subscriptions
      for (const handler of [...handlers]) {
        try {
          handler(payload)
        } catch (error) {
          // Log but don't break other handlers
          // eslint-disable-next-line no-console
          console.error(`Error in event handler for "${String(event)}":`, error)
        }
      }
    }
  }
}
