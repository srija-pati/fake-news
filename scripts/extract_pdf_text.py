import json
import sys


def emit(payload, status=0):
    print(json.dumps(payload, ensure_ascii=True))
    raise SystemExit(status)


try:
    from pypdf import PdfReader
except Exception as exc:
    emit(
        {
            "error": "PYPDF_NOT_INSTALLED",
            "message": "Python package 'pypdf' is not installed. Run: python -m pip install pypdf",
            "details": str(exc),
        },
        2,
    )


if len(sys.argv) < 2:
    emit({"error": "MISSING_FILE", "message": "No PDF path was provided."}, 2)

path = sys.argv[1]
try:
    reader = PdfReader(path)
    pages = []
    for page in reader.pages[:20]:
        pages.append(page.extract_text() or "")
    text = "\n\n".join(pages).strip()
except Exception as exc:
    emit(
        {
            "error": "PDF_EXTRACTION_FAILED",
            "message": "The PDF text could not be extracted.",
            "details": str(exc),
        },
        3,
    )

emit({"text": text})
