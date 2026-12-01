# syntax=docker/dockerfile:1

FROM node:lts-bookworm AS builder
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:lts-bookworm
WORKDIR /app
COPY package*.json ./

RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends libnss3 \
    libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
    libgbm1 libxkbcommon0 libasound2 libcups2 xvfb \
    && rm -rf /var/lib/apt/lists/*

# Pass SUNO_COOKIE and SUNO_API_SECRET at container runtime (never via build ARG/ENV).
ENV BROWSER_DISABLE_GPU=true

RUN npm ci --omit=dev

# Install all supported browsers, else switching browsers requires an image rebuild
RUN npx playwright install chromium

COPY --from=builder /src/.next ./.next
EXPOSE 3000
CMD ["npm", "run", "start"]
