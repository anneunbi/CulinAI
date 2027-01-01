/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Share links hold a recipe and some addresses name one, so don't pass them to other sites.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
