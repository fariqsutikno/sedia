FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Satu kali jalan sebelum web: menerapkan migrasi Drizzle ke database tujuan (DATABASE_URL).
FROM build AS migrasi
CMD ["pnpm", "drizzle-kit", "migrate"]

FROM node:24-slim AS web
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
RUN mkdir /data && chown node:node /data
ENV SEDIA_DATA_DIR=/data HOSTNAME=0.0.0.0
USER node
EXPOSE 3000
CMD ["node", "server.js"]
