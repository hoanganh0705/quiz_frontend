import type { NextConfig } from "next";

const TEST_IMAGE_REMOTE_PATTERNS: NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
> =
  process.env.NODE_ENV !== "production"
    ? [
        {
          // Test fixtures use RFC 6761 / RFC 2606 reserved hosts so `next/image`
          // accepts placeholder URLs in local dev and test runs without opening
          // those hostnames in production builds.
          protocol: "https",
          hostname: "example.test",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "cdn.example.com",
          pathname: "/**",
        },
        {
          protocol: "https",
          hostname: "example.com",
          pathname: "/**",
        },
      ]
    : [];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Run React Compiler (Babel) in production builds only; running Babel over
  // thousands of dev modules in Webpack dev causes severe RAM spikes.
  reactCompiler: process.env.NODE_ENV === "production",
  // Bundle optimization: Avoid barrel file imports (bundle-barrel-imports)
  // This automatically transforms barrel imports to direct imports
  experimental: {
    webpackMemoryOptimizations: true,
    optimizePackageImports: ["lucide-react", "@tanstack/react-query", "swiper"],
  },
  // Allow seed-data images from Unsplash and R2 storage buckets.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      ...TEST_IMAGE_REMOTE_PATTERNS,
      {
        protocol: "https",
        hostname: "*.r2.cloudflarestorage.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.r2.dev",
        pathname: "/**",
      },
    ],
  },

  serverExternalPackages: [
    "require-in-the-middle",
    "@opentelemetry/instrumentation",
  ],
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/achievement",
        destination: "/achievements",
        permanent: true,
      },
      {
        source: "/social/feed",
        destination: "/social",
        permanent: true,
      },
    ];
  },
  turbopack: {},
  webpack: (config) => {
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      { module: /require-in-the-middle/ },
    ];
    return config;
  },
};

export default nextConfig;
