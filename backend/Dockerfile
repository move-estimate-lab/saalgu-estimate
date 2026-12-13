FROM node:22-bookworm-slim AS node
FROM python:3.12-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY . .
RUN mkdir -p /data && chown 65534:65534 /data
USER 65534:65534
ENV BIND=0.0.0.0 PORT=48762 QUOTE_DATA=/data FRONTEND_DIST=/web
VOLUME ["/data"]
EXPOSE 48762
CMD ["python","server.py"]
