'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Site-wide scroll animations.
 *
 * Any element with a `data-anim` attribute fades/slides in the first time it
 * scrolls into view. Elements that enter together are staggered.
 * Variants (set as the attribute value, styled in globals.css):
 *   data-anim="card"     – rise + scale (product cards, tiles)
 *   data-anim="heading"  – slide in from the start side
 *   data-anim="pop"      – zoom in (logos, icons)
 *
 * New elements added later (sliders, pagination, client fetches) are picked up
 * automatically. Users with "reduce motion" enabled see no animation.
 */
export default function MotionEffects() {
    const pathname = usePathname();

    useEffect(() => {
        if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        document.documentElement.classList.add('motion-ready');

        const io = new IntersectionObserver(
            (entries) => {
                let batch = 0;
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const el = entry.target as HTMLElement;
                    el.style.setProperty('--reveal-delay', `${Math.min(batch, 8) * 70}ms`);
                    el.classList.add('is-inview');
                    io.unobserve(el);
                    batch += 1;
                });
            },
            { rootMargin: '0px 0px -6% 0px', threshold: 0.12 }
        );

        const seen = new WeakSet<Element>();
        const scan = () => {
            document.querySelectorAll('[data-anim]:not(.is-inview)').forEach((el) => {
                if (seen.has(el)) return;
                seen.add(el);
                io.observe(el);
            });
        };

        // Debounced: sliders/timers mutate the DOM often; one scan per burst is enough.
        let timer: number | undefined;
        const queueScan = () => {
            if (timer !== undefined) return;
            timer = window.setTimeout(() => {
                timer = undefined;
                scan();
            }, 250);
        };

        scan();
        const mo = new MutationObserver(queueScan);
        mo.observe(document.body, { childList: true, subtree: true });

        // Safety net: never leave content hidden (e.g. elements inside closed drawers).
        const failsafe = window.setTimeout(() => {
            document.querySelectorAll('[data-anim]:not(.is-inview)').forEach((el) => {
                const r = el.getBoundingClientRect();
                if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-inview');
            });
        }, 2500);

        return () => {
            io.disconnect();
            mo.disconnect();
            window.clearTimeout(failsafe);
            if (timer !== undefined) window.clearTimeout(timer);
        };
    }, [pathname]);

    return null;
}
