import { useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type MagneticDockItem = {
  id: string;
  label: string;
  icon?: ReactNode;
  isActive?: boolean;
  badge?: number;
  onSelect?: () => void;
};

export default function MagneticDock({ items }: { items: MagneticDockItem[] }) {
  const activeItem = items.find((item) => item.isActive);
  const [internalActiveId, setInternalActiveId] = useState(activeItem?.id ?? '');
  const activeId = activeItem ? activeItem.id : internalActiveId;
  const dockRef = useRef<HTMLDivElement>(null);

  function moveItem(event: React.PointerEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const bounds = button.getBoundingClientRect();
    const distance = Math.max(-7, Math.min(7, (event.clientX - (bounds.left + bounds.width / 2)) / 5));
    button.style.setProperty('--dock-x', `${distance}px`);
    button.style.setProperty('--dock-y', `${Math.max(-3, Math.min(3, (event.clientY - (bounds.top + bounds.height / 2)) / 5))}px`);
  }

  function resetItem(event: React.PointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.setProperty('--dock-x', '0px');
    event.currentTarget.style.setProperty('--dock-y', '0px');
  }

  return (
    <nav ref={dockRef} className="magnetic-dock" aria-label="Safidose navigation">
      {items.map((item) => (
        <button
          className={`magnetic-dock-item ${activeId === item.id ? 'active' : ''}`}
          key={item.id}
          type="button"
          aria-label={item.label}
          aria-current={activeId === item.id ? 'page' : undefined}
          onPointerMove={moveItem}
          onPointerLeave={resetItem}
          onClick={() => { setInternalActiveId(item.id); item.onSelect?.(); }}
        >
          <span className="magnetic-dock-label">{item.label}</span>
          {item.badge ? <span className="magnetic-dock-badge">{item.badge}</span> : null}
        </button>
      ))}
    </nav>
  );
}
