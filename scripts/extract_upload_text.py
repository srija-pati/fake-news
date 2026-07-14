import json
import re
import shutil
import subprocess
import sys
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
from pathlib import Path


reader = None


def emit(payload, status=0):
    print(json.dumps(payload, ensure_ascii=True))
    raise SystemExit(status)


def normalize(text):
    text = (text or "").replace("\u2018", "'").replace("\u2019", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')
    text = text.replace("\t", " ")
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"[ \f\v]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return re.sub(r"[ \n]+", " ", text).strip()


def meaningful_len(text):
    return len(re.sub(r"\W+", "", text or ""))


def easyocr_reader():
    global reader
    if reader is None:
        import easyocr

        with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
            reader = easyocr.Reader(["en"], gpu=False)
    return reader


def ocr_image(path):
    with redirect_stdout(StringIO()), redirect_stderr(StringIO()):
        result = easyocr_reader().readtext(
            str(path),
            detail=0,
            paragraph=True,
            canvas_size=1600,
            mag_ratio=1.0,
        )
    return normalize(" ".join(result))


def extract_pdf(path):
    import fitz

    document = fitz.open(str(path))
    parts = []
    for page in document:
        parts.append(page.get_text("text", sort=True) or "")
    text = normalize("\n\n".join(parts))
    if meaningful_len(text) > 100:
        return text, False

    ocr_parts = []
    for page in document[:8]:
        max_side = max(page.rect.width, page.rect.height)
        zoom = max(1.0, min(2.0, 1600 / max_side))
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        png_path = path.with_suffix(f".page-{page.number}.png")
        pix.save(str(png_path))
        try:
            ocr_parts.append(ocr_image(png_path))
        finally:
            png_path.unlink(missing_ok=True)
    return normalize(" ".join(ocr_parts)), True


def extract_txt(path):
    for encoding in ("utf-8", "utf-16", "latin1"):
        try:
            return normalize(path.read_text(encoding=encoding))
        except UnicodeError:
            continue
    raise RuntimeError("TXT_EXTRACTION_FAILED")


def extract_docx(path):
    from docx import Document

    document = Document(str(path))
    parts = [p.text for p in document.paragraphs if p.text]
    for table in document.tables:
        for row in table.rows:
            parts.append(" ".join(cell.text for cell in row.cells if cell.text))
    return normalize("\n".join(parts))


def extract_doc(path):
    try:
        import textract

        return normalize(textract.process(str(path)).decode("utf-8", errors="ignore"))
    except Exception:
        pass

    antiword = shutil.which("antiword")
    if antiword:
        completed = subprocess.run(
            [antiword, str(path)],
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
        if completed.returncode == 0 and completed.stdout:
            return normalize(completed.stdout)

    soffice = shutil.which("soffice") or shutil.which("libreoffice")
    if soffice:
        out_dir = path.parent / f"{path.stem}-converted"
        out_dir.mkdir(exist_ok=True)
        completed = subprocess.run(
            [soffice, "--headless", "--convert-to", "txt:Text", "--outdir", str(out_dir), str(path)],
            capture_output=True,
            text=True,
            timeout=45,
            check=False,
        )
        txt_files = list(out_dir.glob("*.txt"))
        if completed.returncode == 0 and txt_files:
            return extract_txt(txt_files[0])

    raise RuntimeError("DOC_EXTRACTION_FAILED")


def main():
    if len(sys.argv) < 4:
        emit({"error": "INVALID_FILE", "message": "Expected mode, path, and extension."}, 2)

    mode = sys.argv[1].lower()
    path = Path(sys.argv[2])
    ext = sys.argv[3].lower().lstrip(".")

    if not path.exists():
        emit({"error": "INVALID_FILE", "message": "Uploaded file was not found."}, 2)

    try:
        used_ocr = False
        if mode == "image":
            text = ocr_image(path)
            if meaningful_len(text) < 15:
                emit({"error": "IMAGE_OCR_FAILED", "message": "Image OCR failed."}, 3)
            used_ocr = True
        elif ext == "pdf":
            text, used_ocr = extract_pdf(path)
            if meaningful_len(text) < 100:
                emit({"error": "PDF_EXTRACTION_FAILED", "message": "PDF extraction failed."}, 3)
        elif ext == "txt":
            text = extract_txt(path)
            if meaningful_len(text) < 20:
                emit({"error": "TXT_EXTRACTION_FAILED", "message": "TXT extraction failed."}, 3)
        elif ext == "docx":
            text = extract_docx(path)
            if meaningful_len(text) < 20:
                emit({"error": "DOCX_EXTRACTION_FAILED", "message": "DOCX extraction failed."}, 3)
        elif ext == "doc":
            text = extract_doc(path)
            if meaningful_len(text) < 20:
                emit({"error": "DOC_EXTRACTION_FAILED", "message": "DOC extraction failed."}, 3)
        else:
            emit({"error": "UNSUPPORTED_FILE", "message": "Unsupported file type."}, 2)

        emit({"text": text, "used_ocr": used_ocr, "length": len(text)})
    except Exception as exc:
        code = {
            "image": "IMAGE_OCR_FAILED",
            "pdf": "PDF_EXTRACTION_FAILED",
            "txt": "TXT_EXTRACTION_FAILED",
            "doc": "DOC_EXTRACTION_FAILED",
            "docx": "DOCX_EXTRACTION_FAILED",
        }.get(ext if mode != "image" else "image", "UNSUPPORTED_FILE")
        emit({"error": code, "message": str(exc)}, 3)


if __name__ == "__main__":
    main()
