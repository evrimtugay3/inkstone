FROM node:24-bookworm-slim AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts
COPY build.mjs tsconfig.json AUDIO.md BOOKS.md DAILY.md CULTURE.md PRONUNCIATION.md VOICES.md ./
COPY public/ ./public/
COPY src/ ./src/
RUN npm run build

FROM python:3.13-alpine
WORKDIR /app
COPY server.py studio.py AUDIO.md ./
COPY --from=build /build/studio-catalog.json ./
COPY gate/ ./gate/
COPY --from=build /build/dist/ ./public/
RUN chmod -R a+rX /app && mkdir -p /data && chown 10001:10001 /data
USER 10001:10001
EXPOSE 8080
CMD ["python", "-I", "-B", "-u", "server.py"]
