import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MdBrush, MdCode, MdOutlineLightbulb } from 'react-icons/md';
import aboutBg from '@/assets/optimized/illustration/img_home-about-bg-lg.webp';
import PolicyModal from '../components/PolicyModal';
import { privacyPolicy, termsOfService } from '../data/policies';

const SECTIONS = [
  { id: 'origin', label: '平台緣起' },
  { id: 'concept', label: '品牌理念' },
  { id: 'team', label: '設計團隊' },
  { id: 'privacy', label: '隱私權政策' },
  { id: 'terms', label: '使用者條款' },
];

const TEAM = [
  { name: 'Engineering', text: '打造穩定、順暢的學習平台', Icon: MdCode },
  { name: 'Product', text: '規劃貼近需求的學習體驗', Icon: MdOutlineLightbulb },
  { name: 'Design', text: '設計友善、好上手的介面', Icon: MdBrush },
];

export default function About() {
  const { hash, key } = useLocation();
  const [openPolicy, setOpenPolicy] = useState(null);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return (
    <main className="about-page">
      <div className="about-section about-section--page">
        <img src={aboutBg} alt="" className="about-section__bg" aria-hidden="true" />
        <div className="container">
          <h1 className="page-title">關於我們</h1>

          <nav className="about-nav" aria-label="關於我們">
            {SECTIONS.map(({ id, label }) => (
              <Link key={id} to={`#${id}`}>{label}</Link>
            ))}
          </nav>

          <section id="origin" className="about-card about-block">
            <h2>平台緣起</h2>
            <p className="about-block__lead">Triangle makes Perfect !</p>
            <p>
              Triangle 是一個專為現代人設計的線上英文學習平台。我們相信，學習不應該是枯燥的背誦，
              而應該是充滿樂趣和成就感的旅程。
            </p>
          </section>

          <section id="concept" className="about-card about-block">
            <h2>品牌理念</h2>
            <p className="about-block__lead">Try and Go，開啟你的英語之門，通向精通之路</p>
            <p>
              我們運用遺忘曲線和間隔重複的科學原理，幫助你在最適合的時間複習，讓記憶更持久。
              無論你是忙碌的上班族還是積極的學生，Triangle 都能為你量身打造最適合的學習計畫。
            </p>
          </section>

          <section id="team" className="about-block about-team">
            <h2>設計團隊</h2>
            <p>我們的設計團隊來自多元背景，共同致力於打造最友善、最高效的學習體驗。</p>
            <ul className="about-team__list">
              {TEAM.map(({ name, text, Icon }) => (
                <li key={name}>
                  <Icon size={40} aria-hidden="true" />
                  <h3>{name}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </section>

          <section id="privacy" className="about-card about-block">
            <h2>{privacyPolicy.title}</h2>
            <p>{privacyPolicy.intro[0]}</p>
            <h3>{privacyPolicy.sections[0].title}</h3>
            <p>{privacyPolicy.sections[0].blocks[0]}</p>
            <button type="button" className="btn-outline" onClick={() => setOpenPolicy(privacyPolicy)}>
              閱讀全文
            </button>
          </section>

          <section id="terms" className="about-card about-block">
            <h2>{termsOfService.title}</h2>
            {termsOfService.sections.slice(0, 2).map((section) => (
              <div key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.blocks[0]}</p>
              </div>
            ))}
            <button type="button" className="btn-outline" onClick={() => setOpenPolicy(termsOfService)}>
              閱讀全文
            </button>
          </section>
        </div>
      </div>
      <PolicyModal policy={openPolicy} onClose={() => setOpenPolicy(null)} />
    </main>
  );
}
