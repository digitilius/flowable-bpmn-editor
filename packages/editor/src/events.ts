import type { EditorEvent, EditorEventHandler } from './types.js';

export class TypedEventBus {
  private readonly listeners = new Map<EditorEvent, Set<EditorEventHandler>>();

  on(event: EditorEvent, handler: EditorEventHandler): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  off(event: EditorEvent, handler: EditorEventHandler): void {
    this.listeners.get(event)?.delete(handler);
  }

  emit(event: EditorEvent, payload?: unknown): void {
    for (const handler of this.listeners.get(event) ?? []) {
      handler(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}