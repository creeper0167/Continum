# syntax=docker/dockerfile:1
# The LiveKit Node SDK ships a native (glibc) library, so use a Debian-based image rather than Alpine.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8090 \
    RECORDINGS_DIR=/app/recordings

COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src

RUN mkdir -p /app/recordings && chown -R node:node /app/recordings
USER node

EXPOSE 8090
CMD ["node", "src/index.mjs"]
