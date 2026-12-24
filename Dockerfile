# Build: install the locked dependencies and produce the standalone Nitro server.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Run: .output is self-contained, so no node_modules are needed at runtime.
FROM node:24-alpine
ENV NODE_ENV=production \
    PORT=3000 \
    CONTENT_SNAPSHOT_DIR=/data
WORKDIR /app
COPY --from=build --chown=node:node /app/.output ./.output
# The last good content snapshot survives restarts and redeploys on this volume.
RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", ".output/server/index.mjs"]
