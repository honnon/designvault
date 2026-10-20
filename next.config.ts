import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true' ? '.next-playwright' : '.next',
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
