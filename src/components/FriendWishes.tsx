"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { FriendWish } from "../lib/types";
import type { VibeCopy } from "../lib/vibes";
import "./FriendWishes.scss";

type AvatarLilySide = "tl" | "tr" | "bl" | "br";

function AvatarLily({ side }: { side: AvatarLilySide }) {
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

function Avatar({ src, name }: { src?: string; name: string }) {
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

interface FriendWishesProps {
  friendsWishes: FriendWish[];
  copy: VibeCopy;
  visible: number;
  onNext: () => void;
}

export default function FriendWishes({
  friendsWishes,
  copy,
  visible,
  onNext,
}: FriendWishesProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const lastCardRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const shown = Math.min(Math.max(visible, 1), friendsWishes.length);
  const allShown = shown >= friendsWishes.length;
  const visibleWishes = friendsWishes.slice(0, shown);

  useEffect(() => {
    sectionRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [reduceMotion]);

  useEffect(() => {
    lastCardRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
    });
  }, [shown, reduceMotion]);

  return (
    <div className="friend-wishes" ref={sectionRef}>
      <h2 className="wishes-heading">{copy.friendsHeading}</h2>
      <p className="wishes-progress">
        {allShown
          ? copy.wishesCount
              .replace("{shown}", String(friendsWishes.length))
              .replace("{total}", String(friendsWishes.length))
          : `${shown} / ${friendsWishes.length}`}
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
                <p className="wish-message">&quot;{w.message}&quot;</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {allShown && <p className="wishes-footer">{copy.friendsFooter}</p>}

      <div className="wishes-actions">
        {!allShown && <p className="wishes-tap-hint">{copy.tapForNextWish}</p>}
        <button type="button" className="wishes-next-btn" onClick={onNext}>
          {allShown
            ? copy.continueToSurprise
            : copy.nextWish
                .replace("{shown}", String(shown))
                .replace("{total}", String(friendsWishes.length))}
        </button>
      </div>
    </div>
  );
}
