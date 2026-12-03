/** Frame-rate state shared by the dial physics (writer) and its visuals (Rive or SVG readers). No React state. */
export interface DialFrame {
  angle: number;
  emph: number[];
  dragging: boolean;
}
export type DialEvent = "click";
type Listener = (frame: DialFrame, event?: DialEvent) => void;

export function createDialStore(initial: DialFrame) {
  let frame = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => frame,
    set(next: DialFrame, event?: DialEvent) {
      frame = next;
      listeners.forEach((l) => l(frame, event));
    },
    subscribe(l: Listener) {
      listeners.add(l);
      l(frame);
      return () => void listeners.delete(l);
    },
  };
}
export type DialStore = ReturnType<typeof createDialStore>;
