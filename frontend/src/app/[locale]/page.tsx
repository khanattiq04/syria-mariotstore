import dynamic from 'next/dynamic';
import Header from '@/components/Layout/Header/Header';
import Hero from '@/components/Home/Hero/Hero';

// Above-fold sections — SSR but CSS is code-split (not render-blocking)
const BrandsBrowse = dynamic(() => import('@/components/Home/BrandsBrowse/BrandsBrowse'), { ssr: true });
const CategoryBrowse = dynamic(() => import('@/components/Home/CategoryBrowse/CategoryBrowse'), { ssr: true });
const Reveal = dynamic(() => import('@/components/shared/Reveal/Reveal'), { ssr: true });
import { sortByOrderIndex } from '@/utils/sortByOrderIndex';

// Below-fold sections — deferred to keep initial CSS bundle small
const TodayOffersShowcase = dynamic(() => import('@/components/Home/TodayOffersShowcase/TodayOffersShowcase'));
const LimitedOffers = dynamic(() => import('@/components/Home/LimitedOffers/LimitedOffers'));
const WeeklyDeals = dynamic(() => import('@/components/Home/WeeklyDeals/WeeklyDeals'));
const CategoryHomeSection = dynamic(() => import('@/components/Home/CategoryHomeSection/CategoryHomeSection'));
const CompanyHighlights = dynamic(() => import('@/components/Home/CompanyHighlights/CompanyHighlights'));
const AboutSection = dynamic(() => import('@/components/Home/AboutSection/AboutSection'));
const Footer = dynamic(() => import('@/components/Layout/Footer/Footer'));

const API_BASE_URL_SERVER = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1';

async function getHomeData(locale: string) {
    const isRtl = locale === 'ar';
    try {
        const [cmsRes, limitedRes, weeklyRes, categoriesRes, brandsRes] = await Promise.all([
            fetch(`${API_BASE_URL_SERVER}/cms/homepage`, { next: { revalidate: 30 } }),
            fetch(`${API_BASE_URL_SERVER}/products?is_limited_offer=true&limit=8`, { next: { revalidate: 60 } }),
            fetch(`${API_BASE_URL_SERVER}/products?is_weekly_deal=true`, { next: { revalidate: 60 } }),
            fetch(`${API_BASE_URL_SERVER}/categories`, { next: { revalidate: 60 } }),
            fetch(`${API_BASE_URL_SERVER}/brands?all=1`, { next: { revalidate: 3600 } })
        ]);

        const cmsData = await cmsRes.json();
        const limitedData = await limitedRes.json();
        const weeklyData = await weeklyRes.json();
        const categoriesData = await categoriesRes.json();
        const brandsData = await brandsRes.json();

        let heroSlides = [];
        let heroPosters = [];
        if (cmsData.success) {
            if (cmsData.data.hero) {
                const heroData = Array.isArray(cmsData.data.hero) ? cmsData.data.hero : [];
                heroSlides = heroData.map((slide: any) => ({
                    tagline: isRtl && slide.tagline_ar ? slide.tagline_ar : (slide.tagline || "SPECIAL OFFER"),
                    title: isRtl && slide.title_ar ? slide.title_ar : slide.title,
                    subtitle: "",
                    description: isRtl && slide.description_ar ? slide.description_ar : slide.description,
                    image: isRtl && slide.image_ar ? slide.image_ar : slide.image,
                    accent: slide.accent || "#4c6ef5",
                    link: slide.link || "/shopnow",
                    btnText: isRtl && slide.btnText_ar ? slide.btnText_ar : (slide.btnText || "Shop Now")
                }));
            }
            if (cmsData.data.hero_posters) {
                heroPosters = Array.isArray(cmsData.data.hero_posters)
                    ? cmsData.data.hero_posters.sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
                    : [];
            }
        }

        const mainCategories = categoriesData?.success
            ? sortByOrderIndex(categoriesData.data.filter((c: any) => c.type === 'main_category' && c.is_active))
            : [];

        const allBrands = brandsData?.success ? brandsData.data : [];

        // Today's Offers showcase: active daily offers first; if there are none,
        // fall back to featured products, then to the newest products with an image.
        const getList = async (query: string) => {
            try {
                const res = await fetch(`${API_BASE_URL_SERVER}/products?${query}`, { next: { revalidate: 60 } });
                const data = await res.json();
                return data?.success && Array.isArray(data.data) ? data.data : [];
            } catch {
                return [];
            }
        };
        const nowTs = Date.now();
        const withImage = (list: any[]) => list.filter((p: any) => p.primary_image || p.image);
        let todayOffers = withImage(await getList('is_daily_offer=1&limit=12')).filter((p: any) =>
            (!p.offer_start || new Date(p.offer_start).getTime() <= nowTs) &&
            (!p.offer_end || new Date(p.offer_end).getTime() > nowTs)
        );
        const todayIsOffers = todayOffers.length > 0;
        if (!todayIsOffers) todayOffers = withImage(await getList('is_featured=1&limit=12'));
        if (todayOffers.length === 0) todayOffers = withImage(await getList('limit=12'));
        todayOffers = todayOffers.slice(0, 12);

        // Real catalogue size for the "Mariot in numbers" band.
        let productCount = 0;
        try {
            const res = await fetch(`${API_BASE_URL_SERVER}/products?limit=1`, { next: { revalidate: 3600 } });
            const json = await res.json();
            productCount = Number(json?.total) || 0;
        } catch {
            productCount = 0;
        }

        // Dynamic home sections: every active main category gets a product slider.
        // Categories flagged "Show on Home Page" in admin come first; empty categories are skipped.
        // Categories kept off the homepage sliders (still available in menus/shop).
        const HIDDEN_HOME_SECTIONS = [
            'supermarket',
            'storage',
            'parts-accessories',
            'food-holding-and-warming-line',
            'commercial-ovens',
            'dishwashing-equipment',
        ];
        const homeCategories = mainCategories.filter((c: any) => !HIDDEN_HOME_SECTIONS.includes(c.slug));
        const orderedCategories = [
            ...homeCategories.filter((c: any) => c.show_on_home),
            ...homeCategories.filter((c: any) => !c.show_on_home),
        ];
        const allSections = await Promise.all(
            orderedCategories.map(async (c: any) => {
                let products = [];
                try {
                    const res = await fetch(`${API_BASE_URL_SERVER}/products?category=${encodeURIComponent(c.slug)}&limit=12`, { next: { revalidate: 60 } });
                    const data = await res.json();
                    products = data.success ? data.data : [];
                } catch {
                    products = [];
                }
                return {
                    id: c.id,
                    slug: c.slug,
                    title: isRtl && c.name_ar ? c.name_ar : c.name,
                    posterUrl: c.home_poster_url || null,
                    posterUrlAr: c.home_poster_url_ar || null,
                    fallbackImage: (isRtl && c.image_url_ar) || c.image_url || null,
                    products
                };
            })
        );
        const homeSections = allSections.filter((sec) => sec.products.length > 0);

        return {
            heroSlides,
            heroPosters,
            limitedProducts: limitedData.success ? limitedData.data : [],
            weeklyProducts: weeklyData.success ? weeklyData.data : [],
            homeSections,
            todayOffers,
            todayIsOffers,
            productCount,
            categories: mainCategories,
            brands: allBrands
        };
    } catch (e) {
        console.error("Home server fetch failed", e);
        return { heroSlides: [], heroPosters: [], limitedProducts: [], weeklyProducts: [], homeSections: [], todayOffers: [], todayIsOffers: false, productCount: 0, categories: [], brands: [] };
    }
}

export default async function Home(props: { params: Promise<{ locale: string }> }) {
    const params = await props.params;

    const {
        locale
    } = params;

    const data = await getHomeData(locale);

    const localBusinessJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: 'Mariot Kitchen Equipment',
        image: 'https://mariotstore.com/assets/mariot-logo.webp',
        url: 'https://mariotstore.com',
        logo: 'https://mariotstore.com/assets/mariot-logo.webp',
        description: 'Best Kitchen Equipment Supplier in Dubai, UAE. Premium quality kitchen equipment, coffee makers, and ice makers.',
        telephone: '+971-4-288-2777',
        priceRange: '$$',
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'Dubai',
            addressRegion: 'Dubai',
            addressCountry: 'AE'
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: '25.2048',
            longitude: '55.2708'
        },
        openingHoursSpecification: [
            {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                opens: '09:00',
                closes: '20:00'
            }
        ],
        contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+971-4-288-2777',
            contactType: 'customer service',
            areaServed: 'AE',
            availableLanguage: ['en', 'ar']
        }
    };

    return (
        <main>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
            <Header />
            <Hero initialSlides={data.heroSlides} />
            <Reveal key="reveal-brands"><BrandsBrowse initialBrands={data.brands} /></Reveal>
            <Reveal key="reveal-categories"><CategoryBrowse initialCategories={data.categories} /></Reveal>
            <TodayOffersShowcase products={data.todayOffers} isOffers={data.todayIsOffers} />
            <Reveal key="reveal-limited"><LimitedOffers initialProducts={data.limitedProducts} /></Reveal>
            <Reveal key="reveal-weekly"><WeeklyDeals initialProducts={data.weeklyProducts} /></Reveal>
            {data.homeSections.map((section: any) => (
                <Reveal key={`reveal-cat-${section.id}`}>
                    <CategoryHomeSection
                        title={section.title}
                        slug={section.slug}
                        posterUrl={section.posterUrl}
                        posterUrlAr={section.posterUrlAr}
                        fallbackImage={section.fallbackImage}
                        initialProducts={section.products}
                    />
                </Reveal>
            ))}
            <CompanyHighlights productCount={data.productCount} brandCount={data.brands.length} />
            <Reveal key="reveal-about"><AboutSection /></Reveal>
            <Footer />
        </main>
    );
}
