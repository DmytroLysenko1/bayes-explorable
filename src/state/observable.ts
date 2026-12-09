export type Listener<T> = (value: T, previous: T) => void;

export class Observable<T> {
  private readonly listeners = new Set<Listener<T>>();

  constructor(private value: T) {}

  get(): T {
    return this.value;
  }

  set(next: T): void {
    if (Object.is(next, this.value)) {
      return;
    }
    const previous = this.value;
    this.value = next;
    this.listeners.forEach((listener) => listener(next, previous));
  }

  update(change: (current: T) => T): void {
    this.set(change(this.value));
  }

  subscribe(listener: Listener<T>): () => void {
    this.listeners.add(listener);
    listener(this.value, this.value);
    return () => this.listeners.delete(listener);
  }
}
