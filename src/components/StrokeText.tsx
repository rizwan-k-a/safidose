import type { CSSProperties } from 'react';

type StrokeTextProps = {
  text: string;
  className?: string;
  style?: CSSProperties;
};

export default function StrokeText({ text, className = '', style }: StrokeTextProps) {
  return <span className={`stroke-text ${className}`} style={style}>{text}</span>;
}
