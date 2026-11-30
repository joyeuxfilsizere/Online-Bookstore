import os
import uuid
import warnings
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen

from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import APIException, ValidationError

MAX_COVER_SIZE = 5 * 1024 * 1024
MAX_COVER_PIXELS = 40_000_000
IMAGE_FORMATS = {
    "JPEG": ("jpg", "image/jpeg"),
    "PNG": ("png", "image/png"),
    "WEBP": ("webp", "image/webp"),
}


class StorageNotConfigured(APIException):
    status_code = 503
    default_detail = "Book cover storage is not configured on the API."
    default_code = "storage_not_configured"


class StorageUploadFailed(APIException):
    status_code = 502
    default_detail = "Could not upload the book cover to storage."
    default_code = "storage_upload_failed"


def _validate_cover(uploaded_file):
    if uploaded_file.size > MAX_COVER_SIZE:
        raise ValidationError({"file": "Cover images must be 5 MB or smaller."})

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            image = Image.open(uploaded_file)
            image_format = image.format
            if image_format not in IMAGE_FORMATS:
                raise ValidationError(
                    {"file": "Upload a JPEG, PNG, or WebP cover image."}
                )
            if image.width * image.height > MAX_COVER_PIXELS:
                raise ValidationError(
                    {"file": "Cover image dimensions are too large."}
                )
            image.verify()
    except (
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        OSError,
        SyntaxError,
        UnidentifiedImageError,
        ValueError,
    ) as exc:
        raise ValidationError(
            {"file": "Upload a valid JPEG, PNG, or WebP cover image."}
        ) from exc
    finally:
        uploaded_file.seek(0)

    return IMAGE_FORMATS[image_format]


def upload_book_cover(uploaded_file):
    extension, content_type = _validate_cover(uploaded_file)
    supabase_url = os.getenv("SUPABASE_URL", "").rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    bucket = os.getenv("SUPABASE_STORAGE_BUCKET", "book-covers").strip("/")
    parsed_url = urlsplit(supabase_url)

    if (
        parsed_url.scheme not in {"http", "https"}
        or not parsed_url.netloc
        or not service_key
        or not bucket
    ):
        raise StorageNotConfigured()

    object_name = f"covers/{uuid.uuid4().hex}.{extension}"
    encoded_bucket = quote(bucket, safe="")
    encoded_object_name = quote(object_name, safe="/")
    upload_url = (
        f"{supabase_url}/storage/v1/object/{encoded_bucket}/{encoded_object_name}"
    )
    request = Request(
        upload_url,
        data=uploaded_file.read(),
        headers={
            "Authorization": f"Bearer {service_key}",
            "apikey": service_key,
            "Cache-Control": "max-age=31536000",
            "Content-Type": content_type,
            "x-upsert": "false",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=30) as response:
            response.read()
    except HTTPError as exc:
        response_body = exc.read().decode("utf-8", errors="replace")
        detail = f"Storage rejected the cover upload (HTTP {exc.code})."
        if response_body:
            detail = f"{detail} {response_body[:300]}"
        raise StorageUploadFailed(detail) from exc
    except (TimeoutError, URLError) as exc:
        raise StorageUploadFailed(
            "Could not reach Supabase Storage to upload the cover."
        ) from exc

    return (
        f"{supabase_url}/storage/v1/object/public/"
        f"{encoded_bucket}/{encoded_object_name}"
    )
