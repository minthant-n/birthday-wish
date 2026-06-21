import { useState } from 'react';
import './Intro.scss';

export default function Intro({ onOpen }) {
  const [opening, setOpening] = useState(false);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    setTimeout(() => onOpen(), 1100);
  };

  return (
    <div className="page intro-page">
      <div className="intro-content">
        <h1 className="intro-title">A Letter</h1>
        <p className="intro-subtitle">For you ♥</p>

        <div
          className={`envelope-wrapper ${opening ? 'envelope-wrapper--opening' : ''}`}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handleOpen();
          }}
          aria-label="Open letter"
        >
          <div className="side-lily side-lily--left">✿</div>
          <div className="envelope">
            <div className="envelope-flap" />
            <div className="envelope-body">
              <div className="envelope-letter">
                <span className="envelope-letter-heart">♥</span>
                <span className="envelope-letter-text">For you</span>
              </div>
              <div className="envelope-heart">♥</div>
              <div className="envelope-lily">✿</div>
            </div>
          </div>
          <div className="side-lily side-lily--right">✿</div>
          <div className="envelope-shadow" />
        </div>

        <button className="open-btn" onClick={handleOpen} disabled={opening}>
          {opening ? 'Opening...' : 'Click here...'}
        </button>
      </div>
    </div>
  );
}
