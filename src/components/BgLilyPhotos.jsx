import { useState } from 'react';
import { lilyBgImage } from '../config/content';
import './BgLilyPhotos.scss';

const items = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  img: lilyBgImage,
  left: Math.random() * 100,
  delay: Math.random() * -20,
  size: 80 + Math.random() * 140,
  duration: 18 + Math.random() * 20,
  opacity: 0.12 + Math.random() * 0.15,
}));

export default function BgLilyPhotos() {
  const [loaded, setLoaded] = useState({});

  return (
    <div className="bg-lily-photos">
      {items.map((item) => (
        <img
          key={item.id}
          src={item.img}
          alt=""
          className={`bg-lily-img ${loaded[item.id] ? 'loaded' : ''}`}
          style={{
            left: `${item.left}%`,
            width: item.size,
            height: item.size,
            animationDelay: `${item.delay}s`,
            animationDuration: `${item.duration}s`,
            '--target-opacity': item.opacity,
          }}
          onLoad={() => setLoaded((p) => ({ ...p, [item.id]: true }))}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      ))}
    </div>
  );
}
