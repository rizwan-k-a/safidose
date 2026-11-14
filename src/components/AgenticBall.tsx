import type { CSSProperties } from 'react';

type AgenticBallProps = {
  hue?: number;
  swirl?: number;
  complexity?: number;
};

export default function AgenticBall({ hue = 200, swirl = 0.35, complexity = 5 }: AgenticBallProps) {
  return (
    <div
      className="agentic-ball"
      style={{ '--agentic-hue': hue, '--agentic-swirl': `${Math.max(.2, swirl)}s`, '--agentic-complexity': complexity } as CSSProperties}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </div>
  );
}
