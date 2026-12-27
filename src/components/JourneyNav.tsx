import "./JourneyNav.scss";

interface JourneyNavProps {
  backLabel: string;
  nextLabel: string;
  onBack: () => void;
  onNext: () => void;
  backDisabled?: boolean;
  nextDisabled?: boolean;
}

export default function JourneyNav({
  backLabel,
  nextLabel,
  onBack,
  onNext,
  backDisabled = false,
  nextDisabled = false,
}: JourneyNavProps) {
  return (
    <nav className="journey-nav">
      <button
        type="button"
        className="journey-nav__button"
        onClick={onBack}
        disabled={backDisabled}
      >
        {backLabel}
      </button>
      <button
        type="button"
        className="journey-nav__button journey-nav__button--primary"
        onClick={onNext}
        disabled={nextDisabled}
      >
        {nextLabel}
      </button>
    </nav>
  );
}
