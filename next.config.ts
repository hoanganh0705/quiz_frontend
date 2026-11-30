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
  reactCompiler: true,
  // Bundle optimization: Avoid barrel file imports (bundle-barrel-imports)
  // This automatically transforms barrel imports to direct imports
  experimental: {
    optimizePackageImports: ["lucide-react"],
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
