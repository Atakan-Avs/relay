from fastapi import Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

NON_FINITE_PAYLOAD = "Payload numbers must be finite"
INVALID_WEBHOOK_URL = "webhook_url must be an absolute HTTP or HTTPS URL"
MISSING_DELIVERY_ATTEMPT_COUNT = "Claimed delivery has no attempt count."
WEBHOOK_ATTEMPTS_EXHAUSTED = "Webhook delivery exhausted its attempts."
WEBHOOK_ATTEMPT_FAILED = "Webhook attempt failed ({error_type}). Status: {status}."
WEBHOOK_DELIVERY_CLAIMED_AGAIN = "Webhook delivery was claimed again before completion."


async def validation_error(
    _request: Request, error: RequestValidationError
) -> JSONResponse:
    detail = [
        {"loc": item["loc"], "type": item["type"], "msg": item["msg"]}
        for item in error.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={"detail": detail},
    )
