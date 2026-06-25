import { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import BgLilyPhotos from './components/BgLilyPhotos';
import PetalParticles from './components/PetalParticles';
import Intro from './components/Intro';
import Wish from './components/Wish';
import ThinkingOfYou from './components/ThinkingOfYou';

export default function App() {
  const [page, setPage] = useState('intro');

  const handleOpen = () => {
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
      <Analytics />
    </div>
  );
}
