import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

function shouldSkipAnimation() {
  return typeof IntersectionObserver === 'undefined' || prefersReducedMotion();
}

// 捲動到畫面內時淡入上移，只播放一次
export default function Reveal({ children, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(shouldSkipAnimation);

  useEffect(() => {
    if (visible) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}>
      {children}
    </div>
  );
}
