FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock .python-version ./
COPY sedia_worker ./sedia_worker
RUN uv sync --frozen --no-dev
CMD ["uv","run","uvicorn","sedia_worker.app:app","--host","0.0.0.0","--port","8000"]
