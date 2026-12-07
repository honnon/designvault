import type { NextConfig } from 'next';

const imageRemotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = [
  { protocol: 'https', hostname: 'images.unsplash.com' },
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (supabaseUrl) {
  try {
    const parsedUrl = new URL(supabaseUrl);
    imageRemotePatterns.push({
      protocol: parsedUrl.protocol.slice(0, -1) as 'http' | 'https',
      hostname: parsedUrl.hostname,
      port: parsedUrl.port,
      pathname: '/storage/v1/object/public/**',
    });
  } catch {
    // Ignore invalid local environment values; Next.js reports configuration issues elsewhere.
  }
}

const nextConfig: NextConfig = {
  distDir: process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true' ? '.next-playwright' : '.next',
  allowedDevOrigins: ['127.0.0.1'],
  images: { remotePatterns: imageRemotePatterns },
};

export default nextConfig;
