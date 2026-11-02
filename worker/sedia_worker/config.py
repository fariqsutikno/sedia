import os
from dataclasses import dataclass

ZONA_JAKARTA = "Asia/Jakarta"  # tanggal kalender klinik, jadwal cron, dan pengelompokan minggu


@dataclass(frozen=True)
class Config:
    database_url: str
    worker_token: str
    web_url: str


def muat() -> Config:
    token = os.environ.get("SEDIA_WORKER_TOKEN", "")
    if not token:
        raise RuntimeError("SEDIA_WORKER_TOKEN must be set and non-empty")
    return Config(
        database_url=os.environ["DATABASE_URL"],
        worker_token=token,
        web_url=os.environ.get("SEDIA_WEB_URL", "http://localhost:3000"),
    )
