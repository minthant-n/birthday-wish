import './LilyFlowers.scss';

const FLOWERS = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  delay: Math.random() * 6,
  size: 20 + Math.random() * 30,
  duration: 8 + Math.random() * 8,
}));

export default function LilyFlowers() {
  return (
    <div className="lily-flowers">
      {FLOWERS.map((f) => (
        <div
          key={f.id}
          className="lily"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
          }}
        >
          <svg viewBox="0 0 100 100" className="lily-svg">
            <path
              d="M50 95 Q35 70 50 50 Q65 70 50 95Z"
              fill="var(--blush)"
              opacity="0.5"
            />
            <path
              d="M50 50 Q25 40 30 25 Q45 30 50 50Z"
              fill="var(--gold)"
              opacity="0.2"
            />
            <path
              d="M50 50 Q75 40 70 25 Q55 30 50 50Z"
              fill="var(--gold)"
              opacity="0.2"
            />
            <circle cx="50" cy="52" r="4" fill="var(--gold)" opacity="0.4" />
          </svg>
        </div>
      ))}
    </div>
  );
}
