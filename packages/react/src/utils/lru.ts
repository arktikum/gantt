export class LRU<K, V> {
  private readonly _cache: Map<K, V> = new Map()
  private readonly _limit: number

  constructor(limit: number) {
    this._limit = limit
  }

  public get(key: K): V | undefined {
    const value = this._cache.get(key)
    if (value) {
      this.toTop(key, value)
    }
    return value
  }

  public getOrPutIfAbsent(key: K, computeIfAbsent: (key: K) => V): V {
    const value = this._cache.get(key)
    if (value) {
      return value
    }
    const newValue = computeIfAbsent(key)
    this.put(key, newValue)
    return newValue
  }

  public put(key: K, value: V): void {
    this.toTop(key, value)
    this.evict()
  }

  public delete(key: K): void {
    this._cache.delete(key)
  }

  public has(key: K): boolean {
    return this._cache.has(key)
  }

  private toTop(key: K, value: V): void {
    this._cache.delete(key)
    this._cache.set(key, value)
  }

  private evict(): void {
    if (this._cache.size <= this._limit) {
      return
    }

    const oldestKey = this._cache.keys().next().value
    if (oldestKey) {
      this.delete(oldestKey)
    }
  }
}
