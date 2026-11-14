import { useEffect, useRef } from 'react';

export default function CloudShader() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handlePointerMove = (event: PointerEvent) => {
      element.style.setProperty('--cloud-x', `${event.clientX}px`);
      element.style.setProperty('--cloud-y', `${event.clientY}px`);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  return <div ref={ref} className="cloud-shader" aria-hidden="true" />;
}
