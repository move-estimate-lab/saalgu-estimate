FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY backend/package.json ./backend/
COPY backend/quote/ ./backend/quote/
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY --from=build /usr/local/bin/node /usr/local/bin/node
COPY --from=build /app/frontend/dist /app/frontend/dist
WORKDIR /app/backend
COPY backend/ ./
RUN mkdir /data && chown 65534:65534 /data
ENV BIND=0.0.0.0 PORT=48762 QUOTE_DATA=/data PYTHONDONTWRITEBYTECODE=1
USER 65534:65534
EXPOSE 48762
CMD ["python","server.py"]
