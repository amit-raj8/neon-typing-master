export type SceneEventType = 'wordDestroyed' | 'combo10' | 'personalBest';

type Listener = (type: SceneEventType) => void;

const listeners = new Set<Listener>();

/**
 * Lightweight zero-re-render event bus connecting the typing engine
 * directly to the Neon Kashi reactive canvas.
 */
export function emitSceneEvent(type: SceneEventType): void {
  listeners.forEach((fn) => fn(type));
}

export function subscribeSceneEvents(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
