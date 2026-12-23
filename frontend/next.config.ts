import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 도커 이미지에 실행에 필요한 파일만 담는다.
  output: "standalone",
  // 브라우저의 /api 요청을 스프링 서버로 넘긴다.
  rewrites() {
    const backend = process.env.BACKEND_URL ?? "http://localhost:8080";
    return Promise.resolve([
      { source: "/api/:path*", destination: `${backend}/:path*` },
    ]);
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
