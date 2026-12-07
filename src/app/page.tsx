'use client';

import SiteLayout from '@/components/SiteLayout';
import HeroSlider from '@/components/HeroSlider';
import FeaturedCategories from '@/components/FeaturedCategories';
import FeaturedAssets from '@/components/FeaturedAssets';

export default function Home() {
  return (
    <SiteLayout flush>
      <HeroSlider />
      <FeaturedCategories />
      <FeaturedAssets />
    </SiteLayout>
  );
}
