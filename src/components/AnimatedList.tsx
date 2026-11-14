import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type AnimatedListProps<T> = {
  items: T[];
  renderItem?: (item: T, index: number) => ReactNode;
  onItemSelect?: (item: T, index: number) => void;
  animation?: 'pop' | 'slide' | 'fade';
  theme?: 'light' | 'dark';
  width?: number;
  className?: string;
  maxHeight?: number;
  gap?: number;
  radius?: number;
  stagger?: number;
  fadeSize?: number;
  frame?: boolean;
  showGradients?: boolean;
  displayScrollbar?: boolean;
  selectOnHover?: boolean;
  enableArrowNavigation?: boolean;
  loop?: boolean;
  animateOnce?: boolean;
  initialSelectedIndex?: number;
};

export default function AnimatedList<T>({
  items,
  renderItem,
  onItemSelect,
  animation = 'pop',
  theme = 'light',
  width,
  className = '',
  maxHeight = 440,
  gap = 8,
  radius = 14,
  stagger = 0.05,
  fadeSize = 56,
  frame = false,
  showGradients = false,
  displayScrollbar = true,
  selectOnHover = false,
  enableArrowNavigation = false,
  loop = false,
  animateOnce = false,
  initialSelectedIndex = -1,
}: AnimatedListProps<T>) {
  const [selectedIndex, setSelectedIndex] = useState(initialSelectedIndex);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enableArrowNavigation) return;
    const list = listRef.current;
    if (!list) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const next = selectedIndex < 0 ? 0 : selectedIndex + direction;
      const bounded = loop ? (next + items.length) % items.length : Math.max(0, Math.min(items.length - 1, next));
      setSelectedIndex(bounded);
      onItemSelect?.(items[bounded], bounded);
    };
    list.addEventListener('keydown', onKeyDown);
    return () => list.removeEventListener('keydown', onKeyDown);
  }, [enableArrowNavigation, items, loop, onItemSelect, selectedIndex]);

  return (
    <div
      ref={listRef}
      className={`animated-list ${theme === 'dark' ? 'animated-list-dark' : ''} ${frame ? 'animated-list-frame' : ''} ${showGradients ? 'animated-list-gradients' : ''} ${displayScrollbar ? '' : 'animated-list-no-scrollbar'} ${className}`}
      style={{ maxHeight, width, gap, borderRadius: radius, '--list-stagger': `${stagger}s`, '--list-fade-size': `${fadeSize}px` } as React.CSSProperties}
      tabIndex={enableArrowNavigation ? 0 : undefined}
      role={onItemSelect ? 'listbox' : undefined}
    >
      {items.map((item, index) => (
        <div
          className={`animated-list-item animated-list-${animation} ${selectedIndex === index ? 'selected' : ''}`}
          style={{ '--list-index': animateOnce && selectedIndex >= 0 ? 0 : index } as React.CSSProperties}
          key={index}
          onMouseEnter={() => { if (selectOnHover) setSelectedIndex(index); }}
          onClick={() => { setSelectedIndex(index); onItemSelect?.(item, index); }}
          role={onItemSelect ? 'option' : undefined}
          aria-selected={onItemSelect ? selectedIndex === index : undefined}
        >
          {renderItem ? renderItem(item, index) : <div className="animated-list-default">{String(item)}</div>}
        </div>
      ))}
    </div>
  );
}
