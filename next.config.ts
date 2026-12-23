import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Privacy is enforced here, not just promised. The browser is only allowed to
 * talk to this origin. The single exception is YouTube's privacy-enhanced
 * player, which is loaded only after a learner presses play.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src https://www.youtube-nocookie.com",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://github.com",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Keep the dev server from writing AGENTS.md into the repository.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Community pictures are scaled down first, but may still have 4 MB. Vercel stops at 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  // Lets the dev server be opened from forwarded hosts (Codespaces, e2b, ...).
  allowedDevOrigins: ["*.e2b.app", "*.app.github.dev"],
  // The community pages list all lessons as topics, so their functions need the texts.
  outputFileTracingIncludes: { "/community/**": ["./content/**/*"] },
  outputFileTracingExcludes: { "/**": ["./.data/**/*"] },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
