FROM node:22-bookworm-slim

# Bothost при старте подменяет /app файлами из Git и затирает .next.
# Код и сборка лежат вне /app. В /app/data остаётся только база.
WORKDIR /usr/src/app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

ENV NODE_ENV=production
ENV GRADEBOOK_DB_PATH=/app/data/gradebook.db
RUN mkdir -p /app/data && chmod 777 /app/data

EXPOSE 3000

# Bothost запускает процесс из /app, где нет .next. Сборка лежит в /usr/src/app.
# HOSTNAME в Docker — имя контейнера, из-за него Next может не слушать 0.0.0.0.
CMD ["sh", "-c", "cd /usr/src/app && unset HOSTNAME && exec ./node_modules/.bin/next start"]
