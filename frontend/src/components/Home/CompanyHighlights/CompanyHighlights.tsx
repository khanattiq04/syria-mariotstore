'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import {
    PencilRuler, Package, Factory, Wrench, Headset, Truck,
    MessageCircle, Phone, ArrowRight, ArrowLeft,
} from 'lucide-react';
import styles from './CompanyHighlights.module.css';

/* Bottom-of-homepage company story: key figures, services, process and a CTA band.
   Figures are real: product/brand counts come from the API; years and countries
   are the ones published on mariot-group.com and in the site's top bar. */

const WHATSAPP = 'https://wa.me/97142882777';
const PHONE = 'tel:+97142882777';

/* Counts up from 0 when scrolled into view (once). */
const Counter = ({ value, suffix = '' }: { value: number; suffix?: string }) => {
    const ref = useRef<HTMLSpanElement>(null);
    const [shown, setShown] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el || value <= 0) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduce || !('IntersectionObserver' in window)) {
            setShown(value);
            return;
        }
        let raf = 0;
        const io = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            io.disconnect();
            const start = performance.now();
            const duration = 1400;
            const tick = (now: number) => {
                const p = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - p, 3);
                setShown(Math.round(value * eased));
                if (p < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        }, { threshold: 0.4 });
        io.observe(el);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [value]);

    return (
        <span ref={ref}>
            {shown.toLocaleString('en-US')}
            {suffix}
        </span>
    );
};

interface CompanyHighlightsProps {
    productCount?: number;
    brandCount?: number;
}

export default function CompanyHighlights({ productCount = 0, brandCount = 0 }: CompanyHighlightsProps) {
    const locale = useLocale();
    const ar = locale === 'ar';
    const Arrow = ar ? ArrowLeft : ArrowRight;

    const stats = [
        { value: 20, suffix: '+', label: ar ? 'عاماً من الخبرة' : 'Years of experience' },
        productCount > 0 && { value: productCount, suffix: '+', label: ar ? 'منتج متوفر' : 'Products available' },
        brandCount > 0 && { value: brandCount, suffix: '+', label: ar ? 'علامة تجارية عالمية' : 'Global brands' },
        { value: 6, suffix: '', label: ar ? 'دول خليجية نخدمها' : 'GCC countries served' },
    ].filter(Boolean) as { value: number; suffix: string; label: string }[];

    const services = [
        {
            icon: PencilRuler,
            title: ar ? 'تصميم وتخطيط المطابخ' : 'Kitchen design & planning',
            text: ar
                ? 'مخططات مطابخ تجارية متكاملة مصممة حسب قائمتك وسعتك ومساحتك.'
                : 'Complete commercial kitchen layouts planned around your menu, capacity and space.',
        },
        {
            icon: Package,
            title: ar ? 'توريد المعدات' : 'Equipment supply',
            text: ar
                ? 'معدات احترافية من أشهر العلامات العالمية، من قطعة واحدة إلى مشروع كامل.'
                : 'Professional equipment from leading global brands — from a single item to a full project.',
        },
        {
            icon: Factory,
            title: ar ? 'تصنيع الستانلس ستيل' : 'Stainless steel fabrication',
            text: ar
                ? 'طاولات ومغاسل ورفوف حسب الطلب من مصنعنا الخاص.'
                : 'Made-to-measure tables, sinks and shelving built in our own fabrication facility.',
        },
        {
            icon: Wrench,
            title: ar ? 'التركيب والتشغيل' : 'Installation & commissioning',
            text: ar
                ? 'فنيون مدربون يركّبون ويختبرون كل جهاز ليعمل من اليوم الأول.'
                : 'Trained technicians install and test every unit so your kitchen runs from day one.',
        },
        {
            icon: Headset,
            title: ar ? 'خدمة ما بعد البيع' : 'After-sales & maintenance',
            text: ar
                ? 'صيانة دورية ودعم سريع ومحفوظ بالضمان لحماية استثمارك.'
                : 'Preventive maintenance, fast support and warranty service to protect your investment.',
        },
        {
            icon: Truck,
            title: ar ? 'التوصيل في الخليج' : 'GCC-wide delivery',
            text: ar
                ? 'شحن إلى الإمارات والسعودية والكويت وقطر وعُمان والبحرين.'
                : 'Delivery to the UAE, Saudi Arabia, Kuwait, Qatar, Oman and Bahrain.',
        },
    ];

    const steps = [
        { title: ar ? 'استشارة' : 'Consult', text: ar ? 'نفهم احتياجات مطبخك' : 'We learn your menu and goals' },
        { title: ar ? 'تصميم' : 'Design', text: ar ? 'مخطط وقائمة معدات' : 'Layout and equipment list' },
        { title: ar ? 'توريد' : 'Supply', text: ar ? 'معدات أصلية بالضمان' : 'Genuine, warrantied equipment' },
        { title: ar ? 'تركيب' : 'Install', text: ar ? 'تركيب واختبار احترافي' : 'Professional fit-out and testing' },
        { title: ar ? 'دعم' : 'Support', text: ar ? 'صيانة وخدمة مستمرة' : 'Ongoing service and care' },
    ];

    return (
        <div className={styles.wrap}>
            {/* ---------- key figures ---------- */}
            <section className={styles.stats} aria-label={ar ? 'أرقامنا' : 'Mariot in numbers'}>
                <div className={styles.container}>
                    <div className={styles.statsGrid}>
                        {stats.map((s) => (
                            <div className={styles.stat} key={s.label} data-anim="pop">
                                <strong className={styles.statValue}>
                                    <Counter value={s.value} suffix={s.suffix} />
                                </strong>
                                <span className={styles.statLabel}>{s.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------- services ---------- */}
            <section className={styles.services}>
                <div className={styles.container}>
                    <div className={styles.head} data-anim="heading">
                        <span className={styles.eyebrow}>{ar ? 'ماذا نقدم' : 'What we do'}</span>
                        <h2 className={styles.title}>
                            {ar ? 'شريك واحد لمطبخك التجاري بالكامل' : 'One partner for your entire commercial kitchen'}
                        </h2>
                        <p className={styles.lead}>
                            {ar
                                ? 'من الفكرة الأولى إلى الخدمة بعد التشغيل — نتولى كل مرحلة.'
                                : 'From the first sketch to service after opening day, we handle every stage.'}
                        </p>
                    </div>

                    <div className={styles.serviceGrid}>
                        {services.map(({ icon: Icon, title, text }) => (
                            <article className={styles.serviceCard} key={title} data-anim="card">
                                <span className={styles.serviceIcon}>
                                    <Icon size={26} strokeWidth={1.8} />
                                </span>
                                <h3 className={styles.serviceTitle}>{title}</h3>
                                <p className={styles.serviceText}>{text}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------- process ---------- */}
            <section className={styles.process}>
                <div className={styles.container}>
                    <div className={`${styles.head} ${styles.headCenter}`} data-anim="heading">
                        <span className={styles.eyebrow}>{ar ? 'كيف نعمل' : 'How it works'}</span>
                        <h2 className={styles.title}>{ar ? 'من الاستشارة إلى التشغيل' : 'From consultation to service'}</h2>
                    </div>

                    <ol className={styles.steps}>
                        {steps.map((s, i) => (
                            <li className={styles.step} key={s.title} data-anim="card">
                                <span className={styles.stepNum}>{String(i + 1).padStart(2, '0')}</span>
                                <h3 className={styles.stepTitle}>{s.title}</h3>
                                <p className={styles.stepText}>{s.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ---------- CTA ---------- */}
            <section className={styles.ctaSection}>
                <div className={styles.container}>
                    <div className={styles.cta} data-anim="card">
                        <div className={styles.ctaText}>
                            <h2 className={styles.ctaTitle}>
                                {ar ? 'تخطط لمطبخ جديد أو تطوير مطبخك؟' : 'Planning a new kitchen or an upgrade?'}
                            </h2>
                            <p className={styles.ctaLead}>
                                {ar
                                    ? 'تحدث مع خبرائنا واحصل على عرض سعر مجاني دون أي التزام.'
                                    : 'Talk to our specialists and get a free, no-obligation quote.'}
                            </p>
                        </div>
                        <div className={styles.ctaActions}>
                            <a href={WHATSAPP} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnLight}`}>
                                <MessageCircle size={18} />
                                {ar ? 'اطلب عرض سعر' : 'Get a free quote'}
                            </a>
                            <a href={PHONE} className={`${styles.btn} ${styles.btnGhost}`} dir="ltr">
                                <Phone size={18} />
                                +971 4 288 2777
                            </a>
                            <Link href="/shop" className={styles.ctaLink}>
                                {ar ? 'تصفح الكتالوج' : 'Browse the catalogue'}
                                <Arrow size={16} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
