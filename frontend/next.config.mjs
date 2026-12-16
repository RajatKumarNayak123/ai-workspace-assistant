/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${process.env.BACKEND_URL || "http://52.66.236.4:8000"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
