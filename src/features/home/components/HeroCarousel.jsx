import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MdPause, MdPlayArrow } from 'react-icons/md';
import { prefersReducedMotion } from '@/lib/motion';
import bannerImg from '@/assets/optimized/illustration/img_home-banner-1-lg.webp';

const slides = [
  {
    bg: '#E5E1C1',
    title: '用英語發掘新機會，實現你的夢想',
    desc: '我們的課程將幫助你用英語發掘更多機會，實現你的職業和生活夢想！',
    cta: '立即探索課程',
    to: '/explore',
  },
  {
    bg: '#D4E4D4',
    title: '掌握機會，實現你的夢想',
    desc: '我們的課程幫助你用英語發掘更多機會，實現你的職業和生活夢想！',
    cta: '立即探索課程',
    to: '/explore',
  },
  {
    bg: '#E5E1C1',
    title: '給自己一個機會，實現你的夢想',
    desc: '從興趣出發，用英文開啟無限可能的新世界！',
    cta: '立即探索課程',
    to: '/explore',
  },
  {
    bg: '#D4E4D4',
    title: '學習英文，從 Triangle 開始',
    desc: '科學化的間隔重複學習法，讓記憶更持久、學習更高效！',
    cta: '立即點擊前往',
    to: '/about',
  },
  {
    bg: '#E5E1C1',
    title: '開啟你的英語之門',
    desc: 'Try and Go — 通向精通之路，從這裡開始！',
    cta: '立即探索課程',
    to: '/explore',
  },
];

const AUTO_MS = 4500;
const FADE_MS = 400;

export default function HeroCarousel() {
  const [current, setCurrent] = useState(0);
  const [target, setTarget] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const slide = slides[current];

  // 文字先淡出，再換成目標的那一張
  useEffect(() => {
    if (target === current) return undefined;
    const timer = setTimeout(() => setCurrent(target), FADE_MS);
    return () => clearTimeout(timer);
  }, [target, current]);

  // 手動切換後 target 改變，重新計時
  useEffect(() => {
    if (!playing || hovered) return undefined;
    const timer = setTimeout(() => setTarget((target + 1) % slides.length), AUTO_MS);
    return () => clearTimeout(timer);
  }, [playing, hovered, target]);

  return (
    <section
      className="hero-carousel"
      style={{ backgroundColor: slide.bg }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="container hero-carousel__content">
        <div className="hero-carousel__image">
          <img src={bannerImg} alt="Triangle 學習" className="float-y" />
        </div>
        <div
          className={`hero-carousel__text ${target === current ? 'is-visible' : 'is-fading'}`}
        >
          <h1>{slide.title}</h1>
          <p>{slide.desc}</p>
          <Link to={slide.to} className="hero-carousel__cta">
            <span className="cta-arrows">▶▶▶▶▶</span>
            <span>{slide.cta}</span>
            <span className="cta-arrows">▶▶▶▶▶</span>
          </Link>
        </div>
      </div>

      <div className="hero-carousel__dots">
        {slides.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`hero-carousel__dot ${i === target ? 'active' : ''}`}
            onClick={() => setTarget(i)}
            aria-current={i === target ? 'true' : undefined}
            aria-label={`第 ${i + 1} 張`}
          />
        ))}
        <button
          type="button"
          className="hero-carousel__toggle"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? '暫停輪播' : '播放輪播'}
        >
          {playing ? <MdPause size={18} /> : <MdPlayArrow size={18} />}
        </button>
      </div>
    </section>
  );
}
