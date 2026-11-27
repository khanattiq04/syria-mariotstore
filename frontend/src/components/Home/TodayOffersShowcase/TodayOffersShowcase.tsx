'use client';

import React, { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import Image from 'next/image';
import { useLocale } from 'next-intl';
import { ShoppingCart, Star, Clock, ArrowRight, ArrowLeft, BellRing, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { useCartActions } from '@/context/CartContext';
import { useCountdownTimer } from '@/hooks/useCountdownTimer';
import { resolveUrl } from '@/utils/resolveUrl';
import { stripHtml } from '@/utils/formatters';
import CurrencyPrice from '@/components/shared/CurrencyPrice/CurrencyPrice';
import styles from './TodayOffersShowcase.module.css';

/* Showcase-style "Today's Offers" section: dark cards with a coloured glow stage,
   a price tab, floating decorations and a spec column. Accent colours rotate. */

const ACCENTS = ['teal', 'red', 'green'] as const;

type Spec = { label: string; value: string };

const parseSpecs = (raw: unknown): Spec[] => {
    if (!raw || typeof raw !== 'string') return [];
    // Specs are stored as "Key: Value" lines (newlines, literal "\n" or <br>).
    return raw
        .replace(/\\n/g, '\n')
        .replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n')
        .split('\n')
        .map((line) => stripHtml(line).replace(/\\$/, '').trim())
        .map((line) => {
            const i = line.indexOf(':');
            return i > 0 && i < 40 ? { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() } : null;
        })
        .filter((s): s is Spec => !!s && !!s.label && !!s.value);
};

const Squiggle = ({ className }: { className: string }) => (
    <svg className={className} viewBox="0 0 120 30" fill="none" aria-hidden="true">
        <path d="M4 18c10-14 20-14 30 0s20 14 30 0 20-14 30 0 14 10 22 4" strokeWidth="9" strokeLinecap="round" />
    </svg>
);

const Ring = ({ className }: { className: string }) => (
    <svg className={className} viewBox="0 0 60 60" fill="none" aria-hidden="true">
        <path d="M48 16A24 24 0 1 1 22 7" strokeWidth="9" strokeLinecap="round" />
    </svg>
);

interface CardProps {
    product: any;
    accent: (typeof ACCENTS)[number];
    isRtl: boolean;
}

const OfferCard = ({ product, accent, isRtl }: CardProps) => {
    const { addToCart } = useCartActions();
    const countdown = useCountdownTimer(product?.offer_end);

    const now = Date.now();
    const offerActive =
        (!product.offer_start || new Date(product.offer_start).getTime() <= now) &&
        (!product.offer_end || new Date(product.offer_end).getTime() > now);
    const hasOffer = offerActive && Number(product.offer_price) > 0 && Number(product.offer_price) < Number(product.price);
    const price = hasOffer ? Number(product.offer_price) : Number(product.price || 0);
    const oldPrice = hasOffer ? Number(product.price) : 0;
    const discount = hasOffer && oldPrice > 0 ? Math.round((1 - price / oldPrice) * 100) : 0;

    const tracked = product.track_inventory === 1 || product.track_inventory === '1' || product.track_inventory === true;
    const inStock = !tracked || product.stock_quantity === undefined || Number(product.stock_quantity) > 0;

    const name = isRtl && product.name_ar ? product.name_ar : product.name;
    const desc = stripHtml(
        (isRtl && product.short_description_ar) || product.short_description ||
        (isRtl && product.description_ar) || product.description || ''
    );
    const rating = Math.round(Number(product.average_rating || product.rating || 0));

    const specs = parseSpecs(isRtl && product.specifications_ar ? product.specifications_ar : product.specifications);
    const fallback: Spec[] = [
        product.brand_name && { label: isRtl ? 'العلامة التجارية' : 'Brand', value: product.brand_name },
        product.model && { label: isRtl ? 'الموديل' : 'Model', value: product.model },
        { label: isRtl ? 'التوفر' : 'Availability', value: inStock ? (isRtl ? 'متوفر' : 'In stock') : (isRtl ? 'غير متوفر' : 'Out of stock') },
    ].filter(Boolean) as Spec[];
    const details = [...specs, ...fallback].slice(0, 3);

    const href = `/product/${product.slug || product.id}`;
    const image = resolveUrl(product.primary_image || product.image);
    const pad = (n: number) => String(n).padStart(2, '0');

    const handleAdd = (e: React.MouseEvent) => {
        e.preventDefault();
        if (!inStock) return;
        addToCart({
            id: product.id,
            name: product.name,
            name_ar: product.name_ar,
            price,
            image,
            brand: product.brand_name,
            slug: product.slug,
            stock_quantity: product.stock_quantity,
            track_inventory: product.track_inventory,
            oldPrice,
        });
    };

    return (
        <article className={`${styles.card} ${styles[accent]}`}>
            {/* ----- stage ----- */}
            <Link href={href} className={styles.stage} aria-label={name}>
                <span className={styles.glow} />
                <Squiggle className={`${styles.deco} ${styles.squiggleA}`} />
                <Squiggle className={`${styles.deco} ${styles.squiggleB}`} />
                <Ring className={`${styles.deco} ${styles.ringA}`} />
                <Ring className={`${styles.deco} ${styles.ringB}`} />

                <span className={styles.plate}>
                    {image && (
                        <Image src={image} alt={name} fill sizes="280px" className={styles.productImg} />
                    )}
                </span>

                {countdown && (
                    <span className={styles.timer}>
                        <Clock size={13} />
                        {pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}
                    </span>
                )}
            </Link>

            <div className={styles.priceTab}>
                {discount > 0 && <span className={styles.off}>-{discount}%</span>}
                <CurrencyPrice amount={price} className={styles.priceNow} />
                {oldPrice > 0 && <CurrencyPrice amount={oldPrice} className={styles.priceOld} />}
            </div>

            {/* ----- info panel ----- */}
            <div className={styles.panel}>
                <div className={styles.cols}>
                    <div className={styles.left}>
                        <Link href={href}>
                            <h3 className={styles.name}>{name}</h3>
                        </Link>
                        {desc && <p className={styles.desc}>{desc}</p>}
                        <div className={styles.stars} aria-label={`${rating} / 5`}>
                            {[0, 1, 2, 3, 4].map((i) => (
                                <Star key={i} size={16} className={i < rating ? styles.starOn : styles.starOff} />
                            ))}
                        </div>
                    </div>

                    <span className={styles.divider} />

                    <ul className={styles.specs}>
                        {details.map((s, i) => (
                            <li key={i}>
                                <span className={styles.specLabel}>{s.label}</span>
                                <span className={styles.specValue}>{s.value}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <button type="button" className={styles.cta} onClick={handleAdd} disabled={!inStock}>
                    {inStock ? <ShoppingCart size={17} /> : <BellRing size={17} />}
                    {inStock ? (isRtl ? 'أضف إلى السلة' : 'Add to Cart') : (isRtl ? 'غير متوفر' : 'Out of Stock')}
                </button>
            </div>
        </article>
    );
};

interface TodayOffersShowcaseProps {
    products: any[];
    /** true when real daily offers exist; false when showing featured products as a fallback */
    isOffers: boolean;
}

export default function TodayOffersShowcase({ products, isOffers }: TodayOffersShowcaseProps) {
    const locale = useLocale();
    const isRtl = locale === 'ar';
    const count = products?.length || 0;

    const [emblaRef, emblaApi] = useEmblaCarousel(
        { loop: count > 3, align: 'start', direction: isRtl ? 'rtl' : 'ltr', dragFree: false, containScroll: 'trimSnaps' },
        count > 1 ? [Autoplay({ delay: 4500, stopOnInteraction: false, stopOnMouseEnter: false })] : []
    );
    const [selected, setSelected] = useState(0);
    const [snaps, setSnaps] = useState<number[]>([]);

    useEffect(() => {
        if (!emblaApi) return;
        const update = () => {
            setSnaps(emblaApi.scrollSnapList());
            setSelected(emblaApi.selectedScrollSnap());
        };
        update();
        emblaApi.on('select', update);
        emblaApi.on('reInit', update);
        return () => {
            emblaApi.off('select', update);
            emblaApi.off('reInit', update);
        };
    }, [emblaApi]);

    const prev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
    const next = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

    if (count === 0) return null;

    const title = isOffers ? (isRtl ? 'عروض اليوم' : "Today's Offers") : (isRtl ? 'منتجات مختارة' : 'Featured Picks');
    const eyebrow = isOffers ? (isRtl ? 'لفترة محدودة' : 'Limited time') : (isRtl ? 'مختارة لك' : 'Hand-picked for you');
    const subtitle = isOffers
        ? (isRtl ? 'أسعار خاصة لليوم فقط — قبل انتهاء العرض' : 'Special prices for today only — grab them before they end')
        : (isRtl ? 'معدات احترافية يختارها خبراؤنا' : 'Professional equipment our experts recommend');

    return (
        <section className={styles.section}>
            <div className={styles.container}>
                <div className={styles.header} data-anim="heading">
                    <div>
                        <span className={styles.eyebrow}>{eyebrow}</span>
                        <h2 className={styles.title}>{title}</h2>
                        <p className={styles.subtitle}>{subtitle}</p>
                    </div>
                    <div className={styles.headerActions}>
                        <Link href={isOffers ? '/today-offers' : '/shop'} className={styles.viewAll}>
                            {isRtl ? 'عرض الكل' : 'View all'}
                            {isRtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                        </Link>
                        {snaps.length > 1 && (
                            <div className={styles.arrows}>
                                <button type="button" className={styles.arrow} onClick={prev} aria-label={isRtl ? 'السابق' : 'Previous'}>
                                    <ChevronLeft size={20} />
                                </button>
                                <button type="button" className={styles.arrow} onClick={next} aria-label={isRtl ? 'التالي' : 'Next'}>
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.viewport} ref={emblaRef} data-anim="card">
                    <div className={styles.track}>
                        {products.map((p, i) => (
                            <div className={styles.slide} key={p.id}>
                                <OfferCard product={p} accent={ACCENTS[i % ACCENTS.length]} isRtl={isRtl} />
                            </div>
                        ))}
                    </div>
                </div>

                {snaps.length > 1 && (
                    <div className={styles.dots}>
                        {snaps.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                className={`${styles.dot} ${i === selected ? styles.dotActive : ''}`}
                                onClick={() => emblaApi?.scrollTo(i)}
                                aria-label={`${isRtl ? 'الشريحة' : 'Slide'} ${i + 1}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
