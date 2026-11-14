import { useEffect, useRef } from 'react';

type GradientBlindsProps = {
  gradientColors?: string[];
  angle?: number;
  blindCount?: number;
  blindMinWidth?: number;
  spotlightRadius?: number;
  shine?: number;
  relief?: number;
  glow?: number;
  sway?: number;
  hoverTilt?: number;
  speed?: number;
  mouseDampening?: number;
  idle?: 'drift' | 'none';
  intro?: boolean;
  lightMode?: boolean;
};

export default function GradientBlinds({
  gradientColors = ['#5eead4', '#0ea5e9', '#1e3a8a'],
  angle = 53,
  blindCount = 16,
  blindMinWidth = 60,
  spotlightRadius = 0.5,
  shine = 0.4,
  relief = 0.5,
  glow = 0.4,
  sway = 0.35,
  hoverTilt = 0.6,
  speed = 1.4,
  mouseDampening = 0.15,
  idle = 'drift',
  intro = true,
  lightMode = true,
}: GradientBlindsProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    let targetX = 0.5;
    let targetY = 0.5;
    let x = targetX;
    let y = targetY;
    const started = performance.now();

    const onPointerMove = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      targetX = (event.clientX - bounds.left) / bounds.width;
      targetY = (event.clientY - bounds.top) / bounds.height;
    };

    const tick = (time: number) => {
      const elapsed = (time - started) / 1000;
      x += (targetX - x) * mouseDampening;
      y += (targetY - y) * mouseDampening;
      const drift = idle === 'drift' ? Math.sin(elapsed * speed * 0.55) * sway * 0.02 : 0;
      element.style.setProperty('--blind-x', `${(x + drift) * 100}%`);
      element.style.setProperty('--blind-y', `${y * 100}%`);
      element.style.setProperty('--blind-tilt', `${(x - 0.5) * hoverTilt * 2}deg`);
      element.style.setProperty('--blind-tilt-y', `${(y - 0.5) * hoverTilt * -1.5}deg`);
      element.style.setProperty('--blind-shift-x', `${(x - 0.5) * 28}px`);
      element.style.setProperty('--blind-shift-y', `${(y - 0.5) * 18}px`);
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(frame);
    };
  }, [hoverTilt, idle, mouseDampening, speed, sway]);

  const colors = gradientColors.join(', ');
  const style = {
    '--blind-angle': `${angle}deg`,
    '--blind-count': blindCount,
    '--blind-min-width': `${blindMinWidth}px`,
    '--blind-colors': colors,
    '--blind-spotlight': spotlightRadius,
    '--blind-shine': shine,
    '--blind-relief': relief,
    '--blind-glow': glow,
    '--blind-intro': intro ? 1 : 0,
    '--blind-light': lightMode ? 1 : 0,
  } as React.CSSProperties;

  return <div ref={ref} className="gradient-blinds" style={style} aria-hidden="true" />;
}
