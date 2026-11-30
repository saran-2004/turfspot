import { useEffect, useRef, useState } from 'react';

// Scroll-triggered animation: children slide up and fade in the first time
// they scroll into view, instead of everything animating at page load.
//
// IntersectionObserver tells us when the element enters the viewport,
// without listening to every scroll event (cheap and smooth).
// Users with "reduce motion" see the content immediately (handled in index.css).
export default function Reveal({ children, delay = 0, className = '', as: Tag = 'div' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect(); // animate once, then stop watching
        }
      },
      { rootMargin: '0px 0px -8% 0px' } // start a little after the top edge appears
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={{ transitionDelay: shown ? `${delay}ms` : '0ms' }}
      className={`transition duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
