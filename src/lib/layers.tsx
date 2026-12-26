import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

/** Simple layer manager: whatever was tapped last jumps to the front. */
const LayerCtx = createContext<{ order: Record<string, number>; bump: (id: string) => void }>({
  order: {},
  bump: () => {},
});

export function LayerProvider({ children }: { children: ReactNode }) {
  const counter = useRef(10);
  const [order, setOrder] = useState<Record<string, number>>({});
  const bump = useCallback((id: string) => {
    counter.current += 1;
    const v = counter.current;
    setOrder((o) => (o[id] === v ? o : { ...o, [id]: v }));
  }, []);
  return <LayerCtx.Provider value={{ order, bump }}>{children}</LayerCtx.Provider>;
}

/** Returns a computed zIndex for the layer id + a bump() to bring it to front. */
export function useLayer(id: string, base: number) {
  const { order, bump } = useContext(LayerCtx);
  return { zIndex: base + (order[id] || 0), bump: () => bump(id) };
}
