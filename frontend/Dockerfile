# 1단계: 라이브러리를 설치하고 화면을 빌드한다.
FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# package.json이 그대로면 다음 빌드에서 설치를 건너뛴다.
COPY package.json package-lock.json ./
RUN npm ci

# /api 요청을 넘길 주소는 빌드할 때 정해진다.
ARG BACKEND_URL=http://backend:8080
ENV BACKEND_URL=$BACKEND_URL
COPY . .
RUN npm run build

# 2단계: 실행에 필요한 파일만 담는다.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

# 관리자 권한 없이 실행한다.
USER node

EXPOSE 3000
CMD ["node", "server.js"]
