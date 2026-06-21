import { useState, useRef } from 'react';
import { lilyBgImage, songUrl, coverImage } from '../config/content';
import './ThinkingOfYou.scss';

export default function ThinkingOfYou({ active, onBack }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="page thinking-page">
      <div className="thinking-content">
        <h2 className="song-title">Memory of You</h2>
        <p className="artist-name">A special song for you ♥</p>

        <div className="cd-player">
          <div className={`cd-disc ${isPlaying ? 'spinning' : ''}`} onClick={togglePlay}>
            <img src={coverImage} alt="Cover" className="cd-cover-art" />
            <div className="cd-ring"></div>
            <div className="cd-hole"></div>
            <div className="cd-shine"></div>
          </div>

          <div className="cd-controls">
            <button className={`play-btn ${isPlaying ? 'playing' : ''}`} onClick={togglePlay}>
              {isPlaying ? '⏸' : '▶'}
            </button>
          </div>

          <audio ref={audioRef} src={songUrl} loop />
        </div>

        <div className={`sentimental-text ${active ? 'active' : ''}`}>
          <p>Every time I hear this song,</p>
          <p>I miss you again and again ...</p>
          <p>This is last time I'm going to say this, you're always in my thoughts,</p>
          <p>Enjoy your special day! Myat Noe!</p>
        </div>

        <button className="back-btn" onClick={onBack}>
          Go Back to Wishes
        </button>
      </div>

      <div className="lily-background-static">
        <img src={lilyBgImage} alt="" className="lily-bg-img" />
      </div>
    </div>
  );
}
