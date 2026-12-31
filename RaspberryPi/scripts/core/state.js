/**
 * Minimal reactive presentation state container.
 */
export function createStore(totalSlides) {
  const state = {
    currentIndex: 0,
    totalSlides,
    direction: 'forward',
    isTransitioning: false,
    overviewOpen: false,
    notesOpen: false,
    autoplay: false,
    hasInteracted: false
  };

  const listeners = new Set();

  return {
    get: () => state,
    update(patch) {
      Object.assign(state, patch);
      listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
}
