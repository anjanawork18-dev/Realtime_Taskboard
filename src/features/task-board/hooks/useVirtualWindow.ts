import { useLayoutEffect, useMemo, useRef, useState, type UIEvent } from 'react';

export interface VirtualItem<T> {
  item: T;
  index: number;
  top: number;
}

export function useVirtualWindow<T>(items: T[], rowHeight: number, overscan = 6) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const updateHeight = () => setViewportHeight(element.clientHeight);
    updateHeight();

    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(element);

    return () => resizeObserver.disconnect();
  }, []);

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  };

  const visibleItems = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
    const end = Math.min(items.length, start + visibleCount);

    return items.slice(start, end).map<VirtualItem<T>>((item, offset) => {
      const index = start + offset;
      return {
        item,
        index,
        top: index * rowHeight,
      };
    });
  }, [items, overscan, rowHeight, scrollTop, viewportHeight]);

  return {
    containerRef,
    onScroll,
    visibleItems,
    totalHeight: items.length * rowHeight,
  };
}
