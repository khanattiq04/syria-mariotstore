'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useLocale } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Tag } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { API_BASE_URL } from '@/config';
import styles from './Hero.module.css';

/* ------------------------------------------------------------------ */
/*  Card-morph hero slider (same mechanics as mariot-group.com)        */
/*  - active slide = full background with Ken Burns zoom               */
/*  - next 4 slides wait as cards on the right; click one to open it   */
/*  - cards morph into the background via CSS left/top/width/height    */
/* ------------------------------------------------------------------ */

const AUTOPLAY_MS = 7000;
const VISIBLE_CARDS = 4;
const WHATSAPP_URL = 'https://wa.me/97142882777';

type Slide = {
    tagline: string;
    title: string;
    subtitle?: string;
    description: string;
    image: string;
    accent?: string;
    link?: string;
    btnText?: string;
};

const defaultSlides: Slide[] = [
    {
        tagline: 'MARIOT KITCHEN SOLUTIONS',
        title: 'Premium Cookware & Kitchen Equipment',
        description: 'Discover our exclusive collection of professional-grade kitchen solutions trusted by chefs worldwide.',
        image: '/assets/banner.webp',
        link: '/shopnow',
    },
    {
        tagline: 'QUALITY YOU CAN TRUST',
        title: 'Professional Grade Kitchen Equipment',
        description: 'From commercial kitchens to your home — experience the difference of premium kitchen technology.',
        image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?q=80&w=1470&auto=format&fit=crop',
        link: '/shopnow',
    },
];

const resolveUrl = (url?: string) => {
    if (!url) return '';
    const base = API_BASE_URL.replace('/api/v1', '');
    if (url.includes('127.0.0.1:5000')) return url.replace('http://127.0.0.1:5000', base);
    if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('/assets/')) return url;
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

/** Offset of slide i from the active slide, wrapping around. */
const offsetOf = (i: number, current: number, n: number) => (i - current + n) % n;

/** Position class: p1 active bg, p0 previous bg, p2..p5 cards, p6 hidden. */
const positionOf = (i: number, current: number, n: number) => {
    const off = offsetOf(i, current, n);
    if (off === 0) return 'p1';
    if (off <= VISIBLE_CARDS) return `p${off + 1}`;
    if (off === n - 1) return 'p0';
    return 'p6';
};
const isFull = (p: string) => p === 'p0' || p === 'p1';
const isCard = (p: string) => p === 'p2' || p === 'p3' || p === 'p4' || p === 'p5';

/** Split a title into two lines; last word gets the gradient accent. */
const splitTitle = (title: string) => {
    const words = (title || '').trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) return [words, []] as const;
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid), words.slice(mid)] as const;
};

interface HeroProps {
    initialSlides?: any[];
}

// Stable empty default: a fresh `[]` on every render re-ran the CMS fetch effect forever.
const NO_SLIDES: any[] = [];

const Hero = ({ initialSlides = NO_SLIDES }: HeroProps) => {
    const locale = useLocale();
    const isRtl = locale === 'ar';

    const [slides, setSlides] = useState<Slide[]>(
        initialSlides.length > 0
            ? initialSlides.map((s) => ({ ...s, image: resolveUrl(s.image) }))
            : defaultSlides
    );
    const [current, setCurrent] = useState(0);
    // Outgoing slide stays full-size underneath (as p0) until the new one has finished growing.
    const [under, setUnder] = useState<number | null>(null);
    // Slides that must jump (hidden) from full-size to a card slot instead of visibly shrinking.
    const [snapping, setSnapping] = useState<number[]>([]);
    // Slides whose image failed once; they retry with a cache-busting URL.
    const [retried, setRetried] = useState<number[]>([]);
    const touchX = useRef<number | null>(null);

    const n = slides.length;

    /* ---------- CMS fallback fetch (same as before) ---------- */
    const fetchedFor = useRef<string | null>(null);
    useEffect(() => {
        if (initialSlides.length > 0) return;
        // Fetch once per locale only — never on every re-render.
        if (fetchedFor.current === locale) return;
        fetchedFor.current = locale;
        const fetchCMS = async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/cms/homepage`);
                if (!res.ok) return;
                const data = await res.json();
                const heroData = data?.success && Array.isArray(data.data?.hero) ? data.data.hero : [];
                if (heroData.length > 0) {
                    setSlides(
                        heroData.map((slide: any) => ({
                            tagline: isRtl && slide.tagline_ar ? slide.tagline_ar : slide.tagline || 'SPECIAL OFFER',
                            title: isRtl && slide.title_ar ? slide.title_ar : slide.title,
                            description: isRtl && slide.description_ar ? slide.description_ar : slide.description,
                            image: resolveUrl(isRtl && slide.image_ar ? slide.image_ar : slide.image),
                            accent: slide.accent,
                            link: slide.link || '/shopnow',
                            btnText: isRtl && slide.btnText_ar ? slide.btnText_ar : slide.btnText || 'Shop Now',
                        }))
                    );
                    setCurrent(0);
                }
            } catch (error) {
                console.error('Failed to fetch CMS', error);
            }
        };
        fetchCMS();
    }, [initialSlides, isRtl, locale]);

    /* ---------- navigation ---------- */
    const MORPH_MS = 1000;

    /** Position actually rendered: the outgoing slide is held as full-size p0. */
    const renderPos = useCallback(
        (i: number, cur: number, und: number | null) =>
            und === i && i !== cur ? 'p0' : positionOf(i, cur, n),
        [n]
    );

    const goTo = useCallback(
        (target: number) => {
            if (n <= 1) return;
            const nextIdx = ((target % n) + n) % n;
            if (nextIdx === current) return;
            const snaps: number[] = [];
            for (let i = 0; i < n; i++) {
                const before = renderPos(i, current, under);
                const after = renderPos(i, nextIdx, current);
                if (isFull(before) && isCard(after)) snaps.push(i);
            }
            setSnapping(snaps);
            setUnder(current);
            setCurrent(nextIdx);
        },
        [current, n, under, renderPos]
    );

    // Once the morph is done, release the outgoing slide to its real slot (hidden jump if it's a card).
    useEffect(() => {
        if (under === null) return;
        const t = setTimeout(() => {
            if (isCard(positionOf(under, current, n))) setSnapping([under]);
            setUnder(null);
        }, MORPH_MS);
        return () => clearTimeout(t);
    }, [under, current, n]);

    const next = useCallback(() => goTo(current + 1), [goTo, current]);
    const prev = useCallback(() => goTo(current - 1), [goTo, current]);

    // Release snapped slides after the browser has painted them hidden in their new slot.
    useEffect(() => {
        if (snapping.length === 0) return;
        let raf2 = 0;
        const raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => setSnapping([]));
        });
        return () => {
            cancelAnimationFrame(raf1);
            cancelAnimationFrame(raf2);
        };
    }, [snapping]);

    const slide = slides[current] || slides[0] || defaultSlides[0];
    const [line1, line2] = splitTitle(slide.title);
    const pad = (v: number) => String(v).padStart(2, '0');

    const fadeUp = {
        hidden: { opacity: 0, y: 18, filter: 'blur(8px)' },
        show: (d: number) => ({
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] as const },
        }),
        exit: { opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.35 } },
    };
    const lineUp = {
        hidden: { y: '110%' },
        show: (d: number) => ({ y: '0%', transition: { duration: 0.9, delay: d, ease: [0.77, 0, 0.18, 1] as const } }),
        exit: { y: '-110%', transition: { duration: 0.4, ease: [0.77, 0, 0.18, 1] as const } },
    };

    return (
        <section
            className={styles.hero}
            data-rtl={isRtl ? 'true' : 'false'}
            style={{ '--k': Math.max(1, Math.min(VISIBLE_CARDS, n - 1)) } as React.CSSProperties}
            aria-roledescription="carousel"
            aria-label={isRtl ? 'عروض ماريوت' : 'Mariot highlights'}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                touchX.current = null;
                if (Math.abs(dx) < 50) return;
                const forward = isRtl ? dx > 0 : dx < 0;
                if (forward) next();
                else prev();
            }}
        >
            {/* ---------- Background + cards ---------- */}
            <div className={styles.items}>
                {slides.map((s, i) => {
                    const pos = renderPos(i, current, under);
                    const off = offsetOf(i, current, n);
                    const card = isCard(pos);
                    return (
                        <div
                            key={i}
                            className={[
                                styles.item,
                                styles[pos],
                                snapping.includes(i) ? styles.snap : '',
                            ].join(' ')}
                            style={{ '--i': card ? off - 1 : 0 } as React.CSSProperties}
                            aria-hidden={pos !== 'p1'}
                            role={card ? 'button' : undefined}
                            tabIndex={card ? 0 : -1}
                            aria-label={card ? `${isRtl ? 'عرض' : 'Show'} ${s.title}` : undefined}
                            onClick={card ? () => goTo(i) : undefined}
                            onKeyDown={
                                card
                                    ? (e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                              e.preventDefault();
                                              goTo(i);
                                          }
                                      }
                                    : undefined
                            }
                        >
                            {s.image && (
                                <Image
                                    src={retried.includes(i) ? `${s.image}${s.image.includes('?') ? '&' : '?'}retry=1` : s.image}
                                    alt=""
                                    fill
                                    draggable={false}
                                    className={styles.img}
                                    sizes="100vw"
                                    priority={i === 0}
                                    // Served straight from the API: the on-the-fly optimizer on shared
                                    // hosting timed out on these large images, leaving the hero blank.
                                    unoptimized
                                    onError={() => {
                                        if (!retried.includes(i)) setRetried((r) => [...r, i]);
                                    }}
                                />
                            )}
                            <span className={styles.shade} />
                            <span className={styles.cardLabel}>
                                <small>{s.tagline}</small>
                                <strong>{s.title}</strong>
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* ---------- Copy ---------- */}
            <div className={styles.content} aria-live="polite">
                <div className={styles.container}>
                    <AnimatePresence mode="wait">
                        <motion.div key={current} className={styles.copy} initial="hidden" animate="show" exit="exit">
                            <motion.div className={styles.eyebrow} variants={fadeUp} custom={0.15}>
                                <span className={styles.tag}>{slide.tagline}</span>
                                <span className={styles.place}>
                                    <Tag size={15} />
                                    {isRtl ? 'ماريوت ستور' : 'Mariot Store'}
                                </span>
                            </motion.div>

                            <h1 className={styles.title}>
                                <span className={styles.line}>
                                    <motion.span variants={lineUp} custom={0.25}>
                                        {line1.join(' ')}
                                    </motion.span>
                                </span>
                                {line2.length > 0 && (
                                    <span className={styles.line}>
                                        <motion.span variants={lineUp} custom={0.38}>
                                            {line2.slice(0, -1).join(' ')}
                                            {line2.length > 1 ? ' ' : ''}
                                            <span className={styles.accent}>{line2[line2.length - 1]}</span>
                                        </motion.span>
                                    </span>
                                )}
                            </h1>

                            {slide.description && (
                                <motion.p className={styles.text} variants={fadeUp} custom={0.5}>
                                    {slide.description}
                                </motion.p>
                            )}

                            <motion.div className={styles.actions} variants={fadeUp} custom={0.62}>
                                <Link href={slide.link || '/shopnow'} className={`${styles.btn} ${styles.btnPrimary}`}>
                                    {slide.btnText || (isRtl ? 'تسوق الآن' : 'Shop Now')}
                                    <ArrowUpRight size={18} />
                                </Link>
                                <Link href="/all-categories" className={`${styles.btn} ${styles.btnGhost}`}>
                                    {isRtl ? 'جميع الفئات' : 'Browse categories'}
                                </Link>
                            </motion.div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>

            {/* ---------- Controls ---------- */}
            {n > 1 && (
                <div className={styles.controls}>
                    <div className={`${styles.container} ${styles.controlsRow}`}>
                        <div className={styles.arrows}>
                            <button className={styles.arrow} onClick={prev} aria-label={isRtl ? 'السابق' : 'Previous slide'}>
                                {isRtl ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
                            </button>
                            <button className={styles.arrow} onClick={next} aria-label={isRtl ? 'التالي' : 'Next slide'}>
                                {isRtl ? <ArrowLeft size={20} /> : <ArrowRight size={20} />}
                            </button>
                        </div>

                        <div className={styles.progress} aria-hidden="true">
                            <span
                                key={current}
                                style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                                onAnimationEnd={next}
                            />
                        </div>

                        <div className={styles.count} aria-label={`Slide ${current + 1} of ${n}`}>
                            <span className={styles.countNow}>
                                <AnimatePresence initial={false}>
                                    <motion.b
                                        key={current}
                                        initial={{ y: '100%' }}
                                        animate={{ y: '0%' }}
                                        exit={{ y: '-100%' }}
                                        transition={{ duration: 0.6, ease: [0.77, 0, 0.18, 1] }}
                                    >
                                        {pad(current + 1)}
                                    </motion.b>
                                </AnimatePresence>
                            </span>
                            <span className={styles.countTotal}>/ {pad(n)}</span>
                        </div>

                        <a className={styles.wa} href={WHATSAPP_URL} target="_blank" rel="noreferrer">
                            {isRtl ? 'تحدث مع خبير' : 'Talk to an expert'}
                            <ArrowUpRight size={15} />
                        </a>
                    </div>
                </div>
            )}
        </section>
    );
};

export default Hero;
