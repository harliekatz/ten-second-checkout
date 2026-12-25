import type { Icon } from '@phosphor-icons/react';

export type IconPoint = readonly [icon: Icon, title: string, text: string];

export const IconList = ({
  points,
  size,
  className,
}: {
  points: readonly IconPoint[];
  size: number;
  className?: string;
}) => (
  <ul className={className}>
    {points.map(([Icon, title, text]) => (
      <li key={title}>
        <Icon size={size} aria-hidden="true" />
        <div>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      </li>
    ))}
  </ul>
);
