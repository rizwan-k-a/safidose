import type { CSSProperties } from 'react';

type AgenticBallProps = {
  hue?: number;
  swirl?: number;
  complexity?: number;
  size?: number;
  className?: string;
  style?: CSSProperties;
};

export default function AgenticBall({
  hue = 200,
  swirl = 0.35,
  complexity = 5,
  size,
  className = '',
  style,
}: AgenticBallProps) {
  const sizeStyles: CSSProperties = size
    ? {
        width: `${size}px`,
        height: `${size}px`,
        minWidth: `${size}px`,
        minHeight: `${size}px`,
      }
    : {};

  return (
    <div
      className={`agentic-ball ${className}`}
      style={
        {
          '--agentic-hue': hue,
          '--agentic-swirl': `${Math.max(0.2, swirl)}s`,
          '--agentic-complexity': complexity,
          ...sizeStyles,
          ...style,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </div>
  );
}
