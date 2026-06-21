import { useState } from 'react';
import BgLilyPhotos from './components/BgLilyPhotos';
import PetalParticles from './components/PetalParticles';
import Intro from './components/Intro';
import Wish from './components/Wish';
import Expired from './components/Expired';
import ThinkingOfYou from './components/ThinkingOfYou';

const STORAGE_KEY = 'birthday-wish-viewed';
const IS_PROD = import.meta.env.PROD;

export default function App() {
  const [page, setPage] = useState(() => {
    if (IS_PROD && localStorage.getItem(STORAGE_KEY) === 'true') return 'expired';
    return 'intro';
  });

  const handleOpen = () => {
    if (IS_PROD) localStorage.setItem(STORAGE_KEY, 'true');
    setPage('wish');
  };

  const goToWishes = () => {
    setPage('thinking');
  };

  const backToWish = () => {
    setPage('wish');
  };

  return (
    <div className="app">
      <BgLilyPhotos />
      <PetalParticles />

      <div className={`page-wrapper ${page === 'intro' ? 'active' : ''}`}>
        <Intro onOpen={handleOpen} />
      </div>

      <div className={`page-wrapper ${page === 'wish' ? 'active' : ''}`}>
        <Wish active={page === 'wish'} onThinking={goToWishes} />
      </div>

      <div className={`page-wrapper ${page === 'thinking' ? 'active' : ''}`}>
        <ThinkingOfYou active={page === 'thinking'} onBack={backToWish} />
      </div>

      <div className={`page-wrapper ${page === 'expired' ? 'active' : ''}`}>
        <Expired />
      </div>
    </div>
  );
}
