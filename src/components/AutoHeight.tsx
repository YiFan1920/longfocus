import { forwardRef, useLayoutEffect, useRef, useState } from 'react';

/**
 * A box whose height glides to fit its content: when tabs switch or rows appear, the pop-up grows or shrinks smoothly
 * instead of jumping. The outer box carries the frame (background, rounded corners, scrolling); the inner one the content.
 */
export const AutoHeight = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { bodyClass?: string }>(
  function AutoHeight({ children, bodyClass, style, ...rest }, outerRef) {
    const inner = useRef<HTMLDivElement>(null);
    const [h, setH] = useState<number | null>(null);
    const [ready, setReady] = useState(false);
    useLayoutEffect(() => {
      const el = inner.current; if (!el) return;
      const ro = new ResizeObserver(() => setH(el.offsetHeight));
      ro.observe(el);
      setH(el.offsetHeight);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true))); // no glide on first paint
      return () => { ro.disconnect(); cancelAnimationFrame(id); };
    }, []);
    return <div ref={outerRef} {...rest} style={{ ...style, height: h ?? undefined, transition: ready ? undefined : 'none' }} data-autoheight="">
      <div ref={inner} className={'ah-body ' + (bodyClass ?? '')}>{children}</div>
    </div>;
  });
