import json
import sys


def emit(payload, status=0):
    print(json.dumps(payload, ensure_ascii=True))
    raise SystemExit(status)


try:
    from ddgs import DDGS
except Exception as exc:
    emit(
        {
            "error": "DDGS_NOT_INSTALLED",
            "message": "Python package 'ddgs' is not installed. Run: python -m pip install ddgs",
            "details": str(exc),
        },
        2,
    )


query = " ".join(sys.argv[1:]).strip()
if not query:
    emit({"results": []})

try:
    with DDGS() as ddgs:
        results = []
        last_error = None
        for backend in ("duckduckgo", "brave", "wikipedia", None):
            try:
                options = {
                    "region": "wt-wt",
                    "safesearch": "moderate",
                    "max_results": 6,
                    "timeout": 8,
                }
                if backend:
                    options["backend"] = backend
                results = list(ddgs.text(query, **options))
                if results:
                    break
            except Exception as exc:
                last_error = exc
        if not results and last_error:
            raise last_error
except Exception as exc:
    emit(
        {
            "error": "DDGS_SEARCH_FAILED",
            "message": "DDGS could not retrieve search results.",
            "details": str(exc),
        },
        3,
    )


normalized = []
for item in results:
    url = item.get("href") or item.get("url")
    if not url:
        continue
    normalized.append(
        {
            "title": item.get("title") or url,
            "url": url,
            "summary": item.get("body") or item.get("snippet") or "",
        }
    )

emit({"results": normalized})
