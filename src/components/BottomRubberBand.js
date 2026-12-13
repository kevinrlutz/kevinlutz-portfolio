import React, { useEffect, useRef } from 'react';

const MAX_DISTANCE = 64;

export default function BottomRubberBand({ children }) {
  const contentRef = useRef(null);

  useEffect(() => {
    const content = contentRef.current;
    let distance = 0;
    let releaseTimer;
    let touchY = null;

    const reducedMotion = () =>
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const atBottom = () => {
      const scroller = document.scrollingElement || document.documentElement;
      return window.scrollY >= scroller.scrollHeight - scroller.clientHeight - 1;
    };

    const release = () => {
      clearTimeout(releaseTimer);
      distance = 0;
      content.style.transition = 'transform 950ms cubic-bezier(0.22, 1, 0.36, 1)';
      content.style.transform = 'translateY(0px)';
    };

    const pull = (amount) => {
      distance = Math.min(MAX_DISTANCE, distance + amount * 0.22 * (1 - distance / MAX_DISTANCE));
      content.style.transition = 'transform 120ms ease-out';
      content.style.transform = `translateY(-${distance}px)`;
    };

    const onWheel = (event) => {
      if (reducedMotion() || !event.cancelable || event.ctrlKey ||
          event.deltaY <= 0 || event.deltaY <= Math.abs(event.deltaX) || !atBottom()) {
        return;
      }

      event.preventDefault();
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      pull(event.deltaY * multiplier);
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(release, 140);
    };

    const onTouchStart = (event) => {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
    };

    const onTouchMove = (event) => {
      if (touchY === null || event.touches.length !== 1) {
        touchY = null;
        release();
        return;
      }

      const nextY = event.touches[0].clientY;
      const delta = touchY - nextY;
      touchY = nextY;
      if (reducedMotion() || !event.cancelable || delta <= 0 || !atBottom()) {
        if (distance > 0) release();
        return;
      }

      event.preventDefault();
      clearTimeout(releaseTimer);
      pull(delta);
    };

    const onTouchEnd = () => {
      touchY = null;
      if (distance > 0) release();
    };

    const onScroll = () => {
      if (distance > 0 && !atBottom()) release();
    };

    const onTransitionEnd = (event) => {
      if (event.target === content && event.propertyName === 'transform' && distance === 0) {
        content.style.transform = '';
        content.style.transition = '';
      }
    };

    content.addEventListener('wheel', onWheel, { passive: false });
    content.addEventListener('touchstart', onTouchStart, { passive: true });
    content.addEventListener('touchmove', onTouchMove, { passive: false });
    content.addEventListener('touchend', onTouchEnd);
    content.addEventListener('touchcancel', onTouchEnd);
    content.addEventListener('transitionend', onTransitionEnd);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearTimeout(releaseTimer);
      content.removeEventListener('wheel', onWheel);
      content.removeEventListener('touchstart', onTouchStart);
      content.removeEventListener('touchmove', onTouchMove);
      content.removeEventListener('touchend', onTouchEnd);
      content.removeEventListener('touchcancel', onTouchEnd);
      content.removeEventListener('transitionend', onTransitionEnd);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return <div ref={contentRef} className="rubber-band-content">{children}</div>;
}
