import "./JourneyProgress.scss";

interface JourneyProgressProps {
  total: number;
  current: number;
  label: string;
}

export default function JourneyProgress({
  total,
  current,
  label,
}: JourneyProgressProps) {
  return (
    <div className="journey-progress" aria-label={label}>
      <div className="journey-progress__dots">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={[
              "journey-progress__dot",
              i < current ? "journey-progress__dot--done" : "",
              i === current ? "journey-progress__dot--active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        ))}
      </div>
      {label && <span className="journey-progress__label">{label}</span>}
    </div>
  );
}
