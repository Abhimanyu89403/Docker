FROM node:18-alpine AS builder

WORKDIR /app

COPY package.json ./

RUN npm ci


COPY . .



FROM node:18-alpine

WORKDIR /app

COPY --from=builder /app/package.json ./

COPY --from=builder /app .

COPY --from=builder /app/node_modules ./node_modules

RUN npm prune --production

RUN addgroup -S Devops && adduser -S Manyu -G Devops

USER Manyu

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=30s --start-period=10s --retries=3 \ CMD wget http://localhost:5000/health || exit 1

CMD ["node" "app.js"]