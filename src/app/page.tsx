'use client';

import React, { useCallback, useState } from 'react';
import Preloader from '@/components/Preloader';
import SiteLayout from '@/components/SiteLayout';
import HeroSlider from '@/components/HeroSlider';
import FeaturedCategories from '@/components/FeaturedCategories';
import FeaturedAssets from '@/components/FeaturedAssets';

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const handlePreloaderComplete = useCallback(() => setIsLoaded(true), []);

  return (
    <SiteLayout flush>
      {!isLoaded && <Preloader onComplete={handlePreloaderComplete} />}
      <HeroSlider />
      <FeaturedCategories />
      <FeaturedAssets />
    </SiteLayout>
  );
}
