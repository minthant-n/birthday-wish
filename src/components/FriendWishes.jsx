import { useEffect, useRef, useState } from "react";
import { friendsWishes } from "../config/content";
import "./FriendWishes.scss";

function AvatarLily({ side }) {
  return (
    <svg className={`avatar-lily avatar-lily--${side}`} viewBox="0 0 40 40">
      <path
        d="M20 36 Q10 24 20 18 Q30 24 20 36Z"
        fill="var(--blush)"
        opacity="0.5"
      />
      <path
        d="M20 18 Q8 12 12 4 Q18 10 20 18Z"
        fill="var(--gold)"
        opacity="0.2"
      />
      <path
        d="M20 18 Q32 12 28 4 Q22 10 20 18Z"
        fill="var(--gold)"
        opacity="0.2"
      />
      <circle cx="20" cy="20" r="2.5" fill="var(--gold)" opacity="0.3" />
    </svg>
  );
}

function Avatar({ src, name }) {
  const [imgErr, setImgErr] = useState(false);
  const initials = name
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="avatar-wrapper">
      <AvatarLily side="tl" />
      <AvatarLily side="tr" />
      <AvatarLily side="bl" />
      <AvatarLily side="br" />
      <div className="avatar-circle">
        {src && !imgErr ? (
          <img src={src} alt={name} onError={() => setImgErr(true)} />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}
      </div>
    </div>
  );
}

export default function FriendWishes({ onDone }) {
  const [visible, setVisible] = useState(1);
  const sectionRef = useRef(null);
  const lastCardRef = useRef(null);
  const allShown = visible >= friendsWishes.length;
  const visibleWishes = friendsWishes.slice(0, visible);

  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  useEffect(() => {
    lastCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [visible]);

  const revealNext = () => {
    if (allShown) {
      onDone?.();
      return;
    }
    setVisible((v) => v + 1);
  };

  return (
    <div className="friend-wishes" ref={sectionRef}>
      <h2 className="wishes-heading">Friends' Wishes for You</h2>
      <p className="wishes-progress">
        {allShown
          ? `${friendsWishes.length} / ${friendsWishes.length} wishes ♥`
          : `${visible} / ${friendsWishes.length}`}
      </p>

      <div className="wishes-strip">
        {visibleWishes.map((w, i) => (
          <div
            key={`${w.name}-${i}`}
            ref={i === visibleWishes.length - 1 ? lastCardRef : null}
            className="wish-card"
          >
            <div className="wish-card-inner">
              <Avatar src={w.avatar} name={w.name} />
              <div className="wish-body">
                <span className="wish-name">{w.name}</span>
                <p className="wish-message">"{w.message}"</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {allShown && (
        <p className="wishes-footer">So many people love you ♥</p>
      )}

      <div className="wishes-actions">
        {!allShown && (
          <p className="wishes-tap-hint">Tap for the next wish ✿</p>
        )}
        <button type="button" className="wishes-next-btn" onClick={revealNext}>
          {allShown
            ? "Continue to surprise →"
            : `Next wish (${visible}/${friendsWishes.length}) →`}
        </button>
      </div>
    </div>
  );
}
