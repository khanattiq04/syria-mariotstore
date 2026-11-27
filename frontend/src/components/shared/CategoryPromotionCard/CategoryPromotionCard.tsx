'use client';

import React from 'react';
import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import { ArrowRight } from 'lucide-react';
import styles from './CategoryPromotionCard.module.css';

interface CategoryPromotionCardProps {
    title?: string;
    image: string;
    link: string;
    isBanner?: boolean;
    /** 'product': no lifestyle poster — show the category's equipment image on a brand gradient */
    variant?: 'photo' | 'product';
    ctaLabel?: string;
}

const CategoryPromotionCard = ({ title, image, link, isBanner, variant = 'photo', ctaLabel = 'Shop now' }: CategoryPromotionCardProps) => {
    if (variant === 'product') {
        return (
            <Link href={link} className={styles.productCard}>
                <span className={styles.productGlow} aria-hidden="true" />
                <span className={styles.productRing} aria-hidden="true" />
                {image && (
                    <span className={styles.productImageBox}>
                        <Image
                            src={image}
                            alt={title || ''}
                            fill
                            sizes="(max-width: 768px) 0px, 260px"
                            className={styles.productImage}
                        />
                    </span>
                )}
                <span className={styles.productText}>
                    {title && <h3 className={styles.productTitle}>{title}</h3>}
                    <span className={styles.productCta}>
                        {ctaLabel}
                        <ArrowRight size={16} className={styles.productCtaIcon} />
                    </span>
                </span>
            </Link>
        );
    }

    if (isBanner) {
        return (
            <Link href={link} className={styles.bannerContainer}>
                <Image
                    src={image}
                    alt={title || "Promotion"}
                    fill
                    sizes="(max-width: 768px) 0px, (max-width: 1024px) 260px, 280px"
                    className={styles.bannerImage}
                    priority
                />
            </Link>
        );
    }

    return (
        <Link href={link} className={styles.cardContainer}>
            <div className={styles.imageWrapper}>
                <Image
                    src={image}
                    alt={title || ""}
                    fill
                    sizes="(max-width: 768px) 0px, (max-width: 1024px) 240px, 280px"
                    className={styles.promoImage}
                    priority
                />
            </div>
            {title && (
                <div className={styles.textOverlay}>
                    <h3 className={styles.title}>{title}</h3>
                </div>
            )}
        </Link>
    );
};

export default CategoryPromotionCard;
