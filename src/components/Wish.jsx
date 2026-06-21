import { useEffect, useState, useRef, useCallback } from "react";
import confetti from "canvas-confetti";
import FriendWishes from "./FriendWishes";
import BloomingFlower from "./BloomingFlower";
import JourneyProgress from "./JourneyProgress";
import {
  photoData,
  messageParagraphs,
  friendsWishes,
  audioSrc,
  videoSrc,
} from "../config/content";
import "./Wish.scss";

function LilyDrop({ delay = 0, size = 28 }) {
  return (
    <svg
      className="lily-drop"
      viewBox="0 0 40 40"
      style={{ width: size, height: size, animationDelay: `${delay}s` }}
    >
      <path
        d="M20 36 Q10 24 20 16 Q30 24 20 36Z"
        fill="var(--blush)"
        opacity="0.45"
      />
      <path
        d="M20 16 Q8 10 12 4 Q18 9 20 16Z"
        fill="var(--gold)"
        opacity="0.18"
      />
      <path
        d="M20 16 Q32 10 28 4 Q22 9 20 16Z"
        fill="var(--gold)"
        opacity="0.18"
      />
      <circle cx="20" cy="19" r="2.5" fill="var(--gold)" opacity="0.3" />
    </svg>
  );
}

function burstConfetti(originX = 0.5, originY = 0.5) {
  confetti({
    particleCount: 40,
    spread: 70,
    origin: { x: originX, y: originY },
    colors: ["#e8a4b8", "#c9a96e", "#8b4a5a", "#d4a0b0", "#fdf6ee"],
  });
}

export default function Wish({ active, onThinking }) {
  const [revealedPhotos, setRevealedPhotos] = useState(0);
  const [messageStarted, setMessageStarted] = useState(false);
  const [messagePara, setMessagePara] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [paraTypingDone, setParaTypingDone] = useState(false);
  const [showWishes, setShowWishes] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [showBloom, setShowBloom] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [musicHintVisible, setMusicHintVisible] = useState(true);
  const [started, setStarted] = useState(false);
  const audioRef = useRef(null);
  const videoRef = useRef(null);
  const typeIntervalRef = useRef(null);

  const allPhotosShown = revealedPhotos >= photoData.length;
  const allMessageDone = messagePara >= messageParagraphs.length;

  useEffect(() => {
    if (!active || started) return;
    setStarted(true);
    burstConfetti(0.2, 0.55);
    burstConfetti(0.8, 0.55);
  }, [active, started]);

  useEffect(() => {
    if (!messageStarted || messagePara >= messageParagraphs.length) return;

    const text = messageParagraphs[messagePara];
    let i = 0;
    setDisplayedText("");
    setParaTypingDone(false);

    typeIntervalRef.current = setInterval(() => {
      i++;
      setDisplayedText(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(typeIntervalRef.current);
        setParaTypingDone(true);
      }
    }, 35);

    return () => clearInterval(typeIntervalRef.current);
  }, [messageStarted, messagePara]);

  const handleRevealPhoto = useCallback(
    (index, event) => {
      if (index !== revealedPhotos) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      burstConfetti(x, y);
      setRevealedPhotos((n) => n + 1);
    },
    [revealedPhotos],
  );

  const handleNextParagraph = useCallback(() => {
    if (!paraTypingDone) return;
    if (messagePara + 1 >= messageParagraphs.length) {
      setShowWishes(true);
      return;
    }
    setMessagePara((p) => p + 1);
  }, [messagePara, paraTypingDone]);

  const handleWishesDone = useCallback(() => {
    setTimeout(() => setShowVideo(true), 400);
  }, []);

  const toggleAudio = useCallback(() => {
    if (!audioRef.current) return;
    setMusicHintVisible(false);
    if (audioPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setAudioPlaying(!audioPlaying);
  }, [audioPlaying]);

  const progressLabel = !allPhotosShown
    ? `${revealedPhotos + 1} / ${photoData.length} memories`
    : !messageStarted
      ? "Memories complete ♥"
      : !allMessageDone && !showWishes
        ? `Letter ${messagePara + 1} / ${messageParagraphs.length}`
        : showWishes && !showVideo
          ? "Friends' wishes ♥"
          : showVideo
            ? "Almost there..."
            : "";

  const progressTotal = !allPhotosShown
    ? photoData.length
    : !messageStarted
      ? 1
      : !allMessageDone && !showWishes
        ? messageParagraphs.length
        : showWishes && !showVideo
          ? friendsWishes.length
          : 3;

  const progressCurrent = !allPhotosShown
    ? revealedPhotos
    : !messageStarted
      ? 0
      : !allMessageDone
        ? messagePara
        : showVideo
          ? 2
          : showWishes
            ? 1
            : 0;

  return (
    <div className={`page wish-page${showWishes ? " wish-page--wishes" : ""}`}>
      {audioSrc && <audio ref={audioRef} loop src={audioSrc} />}

      {audioSrc && (
        <>
          <button
            className="audio-toggle"
            onClick={toggleAudio}
            aria-label="Toggle music"
          >
            {audioPlaying ? "🔊" : "🔇"}
          </button>

          {musicHintVisible && !audioPlaying && (
            <button className="music-hint" onClick={toggleAudio} type="button">
              Tap for music ♪
            </button>
          )}
        </>
      )}

      <JourneyProgress
        total={progressTotal}
        current={progressCurrent}
        label={progressLabel}
      />

      <div className="waterfall">
        {photoData.map((p, i) => {
          const isRevealed = i < revealedPhotos;
          const isNext = i === revealedPhotos && !allPhotosShown;

          return (
            <div key={i} className="waterfall-slot">
              {isRevealed && (
                <div
                  className={`waterfall-item waterfall-item--${p.side} wf-visible`}
                >
                  <div className="wf-img-wrapper">
                    <img src={p.src} alt={`Memory ${i + 1}`} />
                  </div>
                  <span className="wf-label">♥ {p.label}</span>
                  {i < photoData.length - 1 && (
                    <LilyDrop delay={i * 0.4} size={26 + i * 4} />
                  )}
                </div>
              )}

              {isNext && (
                <button
                  type="button"
                  className={`tap-reveal tap-reveal--${p.side}`}
                  onClick={(e) => handleRevealPhoto(i, e)}
                >
                  <span className="tap-reveal__icon">✿</span>
                  <span className="tap-reveal__text">{p.tapHint}</span>
                  <span className="tap-reveal__hint">Tap to open</span>
                </button>
              )}
            </div>
          );
        })}

        {allPhotosShown && <LilyDrop delay={1.2} size={32} />}
      </div>

      {allPhotosShown && !messageStarted && (
        <button
          type="button"
          className="read-letter-btn"
          onClick={() => setMessageStarted(true)}
        >
          Read the letter ♥
        </button>
      )}

      {messageStarted && !showWishes && !allMessageDone && (
        <div className="message-modal-wrapper">
          <div className="message-box">
            <p className="typewriter-text">
              {displayedText}
              {!paraTypingDone && <span className="cursor">|</span>}
            </p>
          </div>

          {paraTypingDone && (
            <button
              type="button"
              className="next-para-btn"
              onClick={handleNextParagraph}
            >
              {messagePara + 1 >= messageParagraphs.length
                ? "See friends' wishes ♥"
                : "Continue reading →"}
            </button>
          )}
        </div>
      )}

      {showWishes && <FriendWishes onDone={handleWishesDone} />}

      {showVideo && (
        <div className="video-wrapper">
          <video
            ref={videoRef}
            controls
            className="birthday-video"
            preload="metadata"
            playsInline
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>
      )}

      {showVideo && (
        <div className="wish-actions">
          <button className="thinking-btn" onClick={() => setShowBloom(true)}>
            Something Special...
          </button>
        </div>
      )}

      {showBloom && (
        <BloomingFlower
          onComplete={onThinking}
          onBack={() => setShowBloom(false)}
        />
      )}
    </div>
  );
}
