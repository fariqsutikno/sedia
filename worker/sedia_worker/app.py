import hmac

from fastapi import FastAPI, HTTPException, Request

from sedia_worker.config import muat

app = FastAPI()


def wajib_token(request: Request) -> None:
    diberi = request.headers.get("X-Sedia-Token", "")
    if not hmac.compare_digest(diberi.encode(), muat().worker_token.encode()):
        raise HTTPException(401, detail={"kode": "TIDAK_BERWENANG"})


@app.exception_handler(HTTPException)
async def _galat(_: Request, e: HTTPException):
    from fastapi.responses import JSONResponse

    body = e.detail if isinstance(e.detail, dict) else {"kode": "GALAT", "pesan": str(e.detail)}
    return JSONResponse(body, status_code=e.status_code)


@app.get("/sehat")
def sehat():
    return {"status": "ok"}
