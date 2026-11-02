import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    database_url: str
    worker_token: str
    web_url: str


def muat() -> Config:
    return Config(
        database_url=os.environ["DATABASE_URL"],
        worker_token=os.environ["SEDIA_WORKER_TOKEN"],
        web_url=os.environ.get("SEDIA_WEB_URL", "http://localhost:3000"),
    )
