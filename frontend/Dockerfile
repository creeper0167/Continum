# syntax=docker/dockerfile:1

# ---- Dependencies ----
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- Build ----
FROM node:24-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Rewrites in next.config.ts (/uploads → API) are fixed at build time, so the API's
# address inside the Docker network is needed here as well as at runtime.
# The API isn't running during the build: data loaders fall back to empty results
# with a short cache life and fill in at request time.
ARG API_URL=http://api:8080
ENV API_URL=$API_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN mkdir -p public && npm run build

# ---- Runtime ----
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node

EXPOSE 3000
CMD ["node", "server.js"]
