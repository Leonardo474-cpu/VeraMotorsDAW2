import { Star } from 'lucide-react';

export function RatingStars({
  value,
  size = 17,
}) {
  return (
    <span
      role="img"
      aria-label={`${value} de 5 estrellas`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        whiteSpace: 'nowrap',
      }}
    >
      {Array.from(
        { length: 5 },
        (_, index) => (
          <Star
            key={index}
            size={size}
            color={
              index < value
                ? '#eab308'
                : '#cbd5e1'
            }
            fill={
              index < value
                ? '#eab308'
                : 'none'
            }
            aria-hidden="true"
          />
        ),
      )}
    </span>
  );
}
