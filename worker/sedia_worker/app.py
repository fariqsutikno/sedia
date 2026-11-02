import hmac

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

from sedia_worker.config import muat

app = FastAPI()


def wajib_token(request: Request) -> None:
    diberi = request.headers.get("X-Sedia-Token", "")
    if not hmac.compare_digest(diberi.encode(), muat().worker_token.encode()):
        raise HTTPException(401, detail={"kode": "TIDAK_BERWENANG"})


async def galat_http(_: Request, e: HTTPException):
    body = e.detail if isinstance(e.detail, dict) else {"kode": "GALAT", "pesan": str(e.detail)}
    return JSONResponse(body, status_code=e.status_code)


app.add_exception_handler(HTTPException, galat_http)


@app.get("/sehat")
def sehat():
    return {"status": "ok"}
