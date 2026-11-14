import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

type AnimatedContentProps = {
  children: ReactNode;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  duration?: number;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  blur?: number;
  rotate?: number;
  threshold?: number;
  delay?: number;
  stagger?: number;
  trigger?: 'mount' | 'scroll';
  once?: boolean;
  className?: string;
  style?: CSSProperties;
};

export default function AnimatedContent({
  children,
  distance = 100,
  direction = 'vertical',
  reverse = false,
  duration = 0.8,
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  blur = 0,
  rotate = 0,
  threshold = 0.1,
  delay = 0,
  stagger = 0.08,
  trigger = 'scroll',
  once = true,
  className = '',
  style,
}: AnimatedContentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(trigger === 'mount');

  useEffect(() => {
    if (trigger === 'mount') return;
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        if (once) observer.disconnect();
      } else if (!once) {
        setVisible(false);
      }
    }, { threshold });
    observer.observe(element);
    return () => observer.disconnect();
  }, [once, threshold, trigger]);

  const offset = direction === 'horizontal' ? (reverse ? -distance : distance) : 0;
  const verticalOffset = direction === 'vertical' ? (reverse ? -distance : distance) : 0;
  const initialStyle = {
    '--ac-x': `${offset}px`,
    '--ac-y': `${verticalOffset}px`,
    '--ac-opacity': animateOpacity ? initialOpacity : 1,
    '--ac-scale': scale,
    '--ac-blur': `${blur}px`,
    '--ac-rotate': `${rotate}deg`,
    '--ac-duration': `${duration}s`,
    '--ac-delay': `${delay}s`,
    '--ac-stagger': `${stagger}s`,
    ...style,
  } as CSSProperties;

  return <div ref={ref} className={`animated-content ${visible ? 'animated-content-visible' : ''} ${className}`} style={initialStyle}>{children}</div>;
}
