FROM node:22-slim AS builder

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src/ ./src/
RUN pnpm run build

FROM node:22-slim AS dev

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate
RUN npm install -g @openai/codex

COPY scripts/curl /usr/local/bin/curl
COPY scripts/curl.js /usr/local/bin/curl.js
RUN chmod +x /usr/local/bin/curl

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

EXPOSE 3000

CMD ["node", "--import", "tsx", "--watch", "src/server.ts"]

FROM node:22-slim

RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate
RUN npm install -g @openai/codex

COPY scripts/curl /usr/local/bin/curl
COPY scripts/curl.js /usr/local/bin/curl.js
RUN chmod +x /usr/local/bin/curl

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/server.js"]
