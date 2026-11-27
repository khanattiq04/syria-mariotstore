'use client';

import { useLocale } from 'next-intl';

interface CurrencyPriceProps {
    amount: number;
    notation?: 'standard' | 'compact';
    weight?: 'thin' | 'extralight' | 'light' | 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold' | 'black';
    className?: string;
}

const WEIGHTS: Record<NonNullable<CurrencyPriceProps['weight']>, number> = {
    thin: 100, extralight: 200, light: 300, regular: 400, medium: 500,
    semibold: 600, bold: 700, extrabold: 800, black: 900,
};

/** Formats a price in US dollars: "$1,234.00" (English) / "1,234.00 $" (Arabic). */
export default function CurrencyPrice({ amount, notation, weight, className }: CurrencyPriceProps) {
    const locale = useLocale();

    const formatted = (Number(amount) || 0).toLocaleString(locale === 'ar' ? 'ar-AE' : 'en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        ...(notation === 'compact' ? { notation: 'compact' as const } : {}),
    });

    const style = weight ? { fontWeight: WEIGHTS[weight] } : undefined;

    if (locale === 'ar') {
        return <span className={className} style={style}>{formatted} $</span>;
    }

    return <span className={className} style={style}>${formatted}</span>;
}
