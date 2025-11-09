/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Prefer to surface type issues during CI/builds. We will add module
  // declarations to resolve missing-type errors and avoid forcing a build
  // ignore. If you hit CI type breaks, we can change this to true temporarily.
  typescript: {
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
