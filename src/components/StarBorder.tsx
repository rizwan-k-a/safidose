import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

type StarBorderProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  color?: string;
  trailColor?: string;
  duration?: number;
  radius?: number;
};

export default function StarBorder({
  children,
  color = '#8de8ff',
  trailColor = '#1594c8',
  duration = 4,
  radius = 12,
  className = '',
  ...props
}: StarBorderProps) {
  return (
    <button
      className={`star-border ${className}`}
      style={{ '--star-color': color, '--star-trail': trailColor, '--star-duration': `${duration}s`, '--star-radius': `${radius}px` } as CSSProperties}
      {...props}
    >
      <span className="star-border-content">{children}</span>
    </button>
  );
}
