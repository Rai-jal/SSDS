/** @type {import('next').NextConfig} */
// Dynamic import for Sentry to avoid issues if not configured
let withSentryConfig = (config) => config;
try {
  const sentry = require('@sentry/nextjs');
  withSentryConfig = sentry.withSentryConfig || withSentryConfig;
} catch (e) {
  // Sentry not installed or not configured
}

const nextConfig = {
  // Experimental features for better performance
  experimental: {
    // Optimize package imports
    optimizePackageImports: ['lucide-react', '@radix-ui/react-toast'],
    // Enable instrumentation hook for Sentry
    instrumentationHook: true,
  },
  
  // Improve build performance
  swcMinify: true,
  
  // Disable image optimization in development
  images: {
    unoptimized: process.env.NODE_ENV === 'development',
  },
  
  // Suppress webpack warnings about dynamic requires (common with Sentry)
  webpack: (config, { isServer }) => {
    // Apply to both server and client to avoid chunk loading issues
    config.ignoreWarnings = [
      {
        module: /node_modules\/require-in-the-middle/,
        message: /Critical dependency/,
      },
    ];
    return config;
  },

  // Security headers (additional static headers)
  // Note: Dynamic headers are handled in middleware.ts
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
        ],
      },
    ];
  },
};

// Wrap with Sentry config if DSN is provided
const sentryOptions = {
  // Suppresses source map uploading logs during build
  silent: true,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  disableLogger: true,
};

// Only wrap with Sentry if DSN is configured
const finalConfig = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? withSentryConfig(nextConfig, sentryOptions)
  : nextConfig;

export default finalConfig;
