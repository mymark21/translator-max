/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker-friendly builds (Dokploy)
  output: 'standalone',
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
    ],
  },
  env: {
    NEXT_PUBLIC_NOCODB_API_URL: process.env.NEXT_PUBLIC_NOCODB_API_URL,
  },
};

module.exports = nextConfig;
