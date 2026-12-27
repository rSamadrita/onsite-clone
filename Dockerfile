FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY server/package*.json ./server/
RUN npm ci --prefix server --no-audit --no-fund
COPY . .
RUN npm run build:fullstack

FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY server/package*.json ./server/
RUN npm ci --prefix server --omit=dev --no-audit --no-fund
COPY --from=build /app/server/*.js ./server/
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/src/utils/domain.mjs ./src/utils/domain.mjs
COPY --from=build /app/build ./build
USER node
EXPOSE 4000
CMD ["node","server/index.js"]
