# 1. Build: TypeScript to JavaScript, then drop the development packages
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
# the cache keeps the downloads, so a build cut by the network continues where it stopped
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund --fetch-retries=5
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

# 2. Run: only the production packages and dist/
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]
