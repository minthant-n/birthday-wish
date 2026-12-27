import type { ReactNode } from "react";
import type { PhotoExperienceChoice } from "../../lib/create-query";
import type { LandingDecor } from "../../lib/landing-copy";

type IconProps = { className?: string };

function iconClass(className?: string) {
  return className ? `landing__icon ${className}` : "landing__icon";
}

function SvgIcon({
  className,
  children,
  filled = false,
}: IconProps & { children: ReactNode; filled?: boolean }) {
  return (
    <svg
      className={iconClass(className)}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={filled ? undefined : 1.7}
      strokeLinecap={filled ? undefined : "round"}
      strokeLinejoin={filled ? undefined : "round"}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M5 12h14" strokeWidth="2.1" />
      <path d="m13 6 6 6-6 6" strokeWidth="2.1" />
    </SvgIcon>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 20.2S5.2 16 5.2 10.2A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 6.8 2.4c0 5.8-6.8 10-6.8 10z" strokeWidth="1.8" />
    </SvgIcon>
  );
}

export function HeartFillIcon(props: IconProps) {
  return (
    <SvgIcon {...props} filled>
      <path d="M12 20.2S5.2 16 5.2 10.2A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 6.8 2.4c0 5.8-6.8 10-6.8 10z" />
    </SvgIcon>
  );
}

export function CakeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 20h16" />
      <path d="M5.5 20v-5.6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2V20" />
      <path d="M5.5 15.2c1.4 1.1 2.4 1.1 3.8 0s2.4-1.1 3.8 0 2.4 1.1 3.8 0 1.6-1 1.6-1" />
      <path d="M12 12.4V9.6" />
      <path d="M12 8.2c.9-.9.9-1.8 0-2.8-.9 1-.9 1.9 0 2.8z" />
    </SvgIcon>
  );
}

export function RingsIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="9" cy="13.8" r="5.2" />
      <circle cx="15" cy="13.8" r="5.2" />
      <path d="m12 2.6 1.7 2.1-1.7 2.3-1.7-2.3z" />
    </SvgIcon>
  );
}

export function CapIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M2.5 9.6 12 5.2l9.5 4.4L12 14 2.5 9.6z" />
      <path d="M6.8 11.8v3.9c0 1.4 2.4 2.6 5.2 2.6s5.2-1.2 5.2-2.6v-3.9" />
      <path d="M21.5 9.6v5.2" />
    </SvgIcon>
  );
}

export function FriendsIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="8.5" cy="8.2" r="3" />
      <path d="M3 19.2c0-3 2.4-5 5.5-5s5.5 2 5.5 5" />
      <circle cx="16.6" cy="9.2" r="2.5" />
      <path d="M15.6 14.4c2.8-.2 5 1.6 5 4.3" />
    </SvgIcon>
  );
}

export function SparkleIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m12 3 1.9 5.4L19.3 10.3l-5.4 1.9L12 17.6l-1.9-5.4L4.7 10.3l5.4-1.9z" />
      <path d="m18.6 15.6.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" />
    </SvgIcon>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
      <circle cx="8.6" cy="9.6" r="1.4" />
      <path d="M21 15.2l-4.8-4.6L8 18.4" />
    </SvgIcon>
  );
}

export function MusicIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </SvgIcon>
  );
}

export function EnvelopeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="3" />
      <path d="m4 8 8 5.5L20 8" />
    </SvgIcon>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="3" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </SvgIcon>
  );
}

export function GiftIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect x="3.5" y="8" width="17" height="4" rx="1" />
      <path d="M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7" />
      <path d="M12 8v12.5" />
      <path d="M12 8S10.6 3.5 7.8 4.6C5.3 5.6 6.6 8 12 8z" />
      <path d="M12 8s1.4-4.5 4.2-3.4C18.7 5.6 17.4 8 12 8z" />
    </SvgIcon>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.6-3.7 3.6-6 7.5-6s6.9 2.3 7.5 6" />
    </SvgIcon>
  );
}

export function QuoteIcon(props: IconProps) {
  return (
    <SvgIcon {...props} filled>
      <path d="M9.5 7.5c-3 1.2-4.5 3.6-4.5 6.6V17h5v-5H7c.2-1.5 1.2-2.6 3-3.3zM19 7.5c-3 1.2-4.5 3.6-4.5 6.6V17h5v-5h-3c.2-1.5 1.2-2.6 3-3.3z" />
    </SvgIcon>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 8.2h2.3l1.4-2.1h8.6l1.4 2.1H20a1.6 1.6 0 0 1 1.6 1.6v8.1A1.6 1.6 0 0 1 20 19.5H4a1.6 1.6 0 0 1-1.6-1.6v-8.1A1.6 1.6 0 0 1 4 8.2z" />
      <circle cx="12" cy="13.4" r="3.3" />
    </SvgIcon>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <SvgIcon {...props} filled>
      <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8L6.8 19.8l1-5.9L3.5 9.7l5.9-.8z" />
    </SvgIcon>
  );
}

const IMAGES = {
  hero: "/images/hero.png",
  lily: "/images/lily-bg.jpg",
  cake: "/images/sample/photo-1.jpg",
  flowers: "/images/sample/photo-2.jpg",
  balloons: "/images/sample/photo-3.jpg",
  cat: "/images/cd-cover.jpg",
} as const;

function Picture({ src, className }: { src: string; className?: string }) {
  return (
    <img
      className={className}
      src={src}
      alt=""
      aria-hidden="true"
      decoding="async"
    />
  );
}

/** Five-petal bloom mark used on the vibe cards. */
export function Bloom({
  petals = ["#F6C6D2", "#F1B3C3", "#F9D6DE", "#F1B3C3", "#F6C6D2"],
  center = "#F4D9A6",
  className = "landing__bloom",
}: {
  petals?: readonly string[];
  center?: string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      {petals.map((fill, i) => {
        const angle = i * 72 - 90;
        const rad = (angle * Math.PI) / 180;
        const cx = 50 + Math.cos(rad) * 20;
        const cy = 50 + Math.sin(rad) * 20;
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx="18"
            ry="24"
            fill={fill}
            opacity="0.95"
            transform={`rotate(${angle + 90} ${cx} ${cy})`}
          />
        );
      })}
      <circle cx="50" cy="50" r="11" fill={center} stroke="#FFF8EE" strokeWidth="3.2" />
    </svg>
  );
}

/** Hero artwork: lettering, envelope, lily and keepsake polaroids. */
export function HeroArt({
  decor,
  alt,
}: {
  decor: LandingDecor;
  alt: string;
}) {
  return (
    <div className="landing__hero-art" role="img" aria-label={alt}>
      <span className="landing__hero-halo landing__hero-halo--blush" aria-hidden="true" />
      <span className="landing__hero-halo landing__hero-halo--gold" aria-hidden="true" />
      <span className="landing__hero-dot landing__hero-dot--1" aria-hidden="true" />
      <span className="landing__hero-dot landing__hero-dot--2" aria-hidden="true" />
      <span className="landing__hero-dot landing__hero-dot--3" aria-hidden="true" />
      <span className="landing__hero-dot landing__hero-dot--4" aria-hidden="true" />
      <span className="landing__hero-dot landing__hero-dot--5" aria-hidden="true" />

      <div className="landing__hero-envelope" aria-hidden="true">
        <svg
          className="landing__hero-flap"
          viewBox="0 0 346 168"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 0 H346 L192 158 Q173 172 154 158 L0 0 Z"
            fill="#F8E4DE"
            stroke="#EBD3C5"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="landing__hero-seal">
          <HeartFillIcon />
        </span>
      </div>

      <Picture src={IMAGES.hero} className="landing__hero-lettering" />
      <div className="landing__hero-lily" aria-hidden="true">
        <Picture src={IMAGES.lily} />
      </div>

      <div className="landing__hero-polaroid landing__hero-polaroid--cake" aria-hidden="true">
        <Picture src={IMAGES.cake} className="landing__hero-polaroid-img" />
        <span className="landing__hero-polaroid-text">{decor.heroWish}</span>
        <span className="landing__hero-washi" />
      </div>

      <div className="landing__hero-polaroid landing__hero-polaroid--cat" aria-hidden="true">
        <Picture src={IMAGES.cat} className="landing__hero-polaroid-img" />
        <span className="landing__hero-polaroid-text">{decor.heroForYou}</span>
      </div>

      <HeartFillIcon className="landing__hero-heart" />
      <SparkleIcon className="landing__hero-sparkle" />
    </div>
  );
}

/** Miniature "Original waterfall" memory cascade. */
export function WaterfallScene({ decor }: { decor: LandingDecor }) {
  return (
    <div className="landing__scene landing__scene--waterfall" aria-hidden="true">
      <span className="landing__scene-halo landing__scene-halo--wf1" />
      <span className="landing__scene-halo landing__scene-halo--wf2" />
      <span className="landing__wf-title">{decor.memories}</span>
      <div className="landing__wf-frame landing__wf-frame--1">
        <Picture src={IMAGES.flowers} />
      </div>
      <div className="landing__wf-frame landing__wf-frame--2">
        <Picture src={IMAGES.cake} />
      </div>
      <div className="landing__wf-frame landing__wf-frame--3">
        <Picture src={IMAGES.balloons} />
      </div>
    </div>
  );
}

/** Miniature vintage photo booth strip keepsake. */
export function BoothScene({ decor }: { decor: LandingDecor }) {
  return (
    <div className="landing__scene landing__scene--booth" aria-hidden="true">
      <span className="landing__scene-halo landing__scene-halo--booth1" />
      <span className="landing__scene-halo landing__scene-halo--booth2" />
      <span className="landing__booth-vintage">{decor.boothVintage}</span>
      <div className="landing__booth-strip">
        <Picture src={IMAGES.cake} className="landing__booth-photo landing__booth-photo--1" />
        <Picture src={IMAGES.flowers} className="landing__booth-photo landing__booth-photo--2" />
        <Picture src={IMAGES.balloons} className="landing__booth-photo landing__booth-photo--3" />
        <span className="landing__booth-caption">{decor.boothAlways}</span>
      </div>
      <span className="landing__booth-seal">
        <StarIcon />
      </span>
      <span className="landing__booth-ticket">{decor.boothTicket}</span>
    </div>
  );
}

/** Miniature polaroid camera roll preview. */
export function PolaroidScene({ decor }: { decor: LandingDecor }) {
  return (
    <div className="landing__scene landing__scene--polaroid" aria-hidden="true">
      <span className="landing__scene-halo landing__scene-halo--pol1" />
      <span className="landing__scene-halo landing__scene-halo--pol2" />
      <div className="landing__pol-card landing__pol-card--a">
        <Picture src={IMAGES.flowers} className="landing__pol-photo" />
        <span className="landing__pol-caption">{decor.sweetMoments}</span>
      </div>
      <div className="landing__pol-card landing__pol-card--b">
        <Picture src={IMAGES.cake} className="landing__pol-photo" />
        <span className="landing__pol-caption">{decor.heroWish}</span>
      </div>
      <SparkleIcon className="landing__scene-sparkle" />
    </div>
  );
}

/** Miniature scrapbook page with washi-taped photos. */
export function ScrapbookScene({ decor }: { decor: LandingDecor }) {
  return (
    <div className="landing__scene landing__scene--scrapbook" aria-hidden="true">
      <span className="landing__scene-halo landing__scene-halo--scrap" />
      <span className="landing__scrap-line landing__scrap-line--1" />
      <span className="landing__scrap-line landing__scrap-line--2" />
      <span className="landing__scrap-line landing__scrap-line--3" />
      <div className="landing__scrap-card landing__scrap-card--1">
        <Picture src={IMAGES.cake} />
        <span className="landing__scrap-washi landing__scrap-washi--1" />
      </div>
      <div className="landing__scrap-card landing__scrap-card--2">
        <Picture src={IMAGES.flowers} />
        <span className="landing__scrap-washi landing__scrap-washi--2" />
      </div>
      <div className="landing__scrap-card landing__scrap-card--3">
        <Picture src={IMAGES.balloons} />
        <span className="landing__scrap-washi landing__scrap-washi--3" />
      </div>
      <span className="landing__scrap-caption">{decor.littleMoments}</span>
    </div>
  );
}

export function PhotoExperienceArt({
  id,
  decor,
}: {
  id: PhotoExperienceChoice;
  decor: LandingDecor;
}) {
  if (id === "vintage") return <BoothScene decor={decor} />;
  if (id === "polaroid") return <PolaroidScene decor={decor} />;
  if (id === "scrapbook") return <ScrapbookScene decor={decor} />;
  return <WaterfallScene decor={decor} />;
}

/** Final CTA keepsake polaroids and lily. */
export function FinaleArt({ decor }: { decor: LandingDecor }) {
  return (
    <div className="landing__final-art" aria-hidden="true">
      <div className="landing__finale-card landing__finale-card--1">
        <Picture src={IMAGES.cake} className="landing__finale-photo" />
        <span className="landing__finale-caption">{decor.heroWish}</span>
      </div>
      <div className="landing__finale-card landing__finale-card--2">
        <Picture src={IMAGES.balloons} className="landing__finale-photo" />
        <span className="landing__finale-caption">{decor.happyDay}</span>
      </div>
      <div className="landing__finale-lily">
        <Picture src={IMAGES.lily} />
      </div>
      <SparkleIcon className="landing__finale-sparkle" />
    </div>
  );
}
