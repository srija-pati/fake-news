import json
import re
import sys
import urllib.request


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


def fetch_html(url):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.7",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urllib.request.urlopen(request, timeout=18) as response:
        content_type = response.headers.get("content-type", "")
        charset = response.headers.get_content_charset() or "utf-8"
        html = response.read(5_000_000).decode(charset, errors="ignore")
    return html, content_type


def trafilatura_extract(url, html):
    import trafilatura

    payload = trafilatura.extract(
        html,
        url=url,
        output_format="json",
        with_metadata=True,
        include_comments=False,
        include_tables=False,
        favor_precision=True,
    )
    if not payload:
        return {}
    try:
        data = json.loads(payload)
    except json.JSONDecodeError:
        return {"text": payload}
    return {
        "title": data.get("title") or "",
        "author": data.get("author") or "",
        "publisher": data.get("sitename") or data.get("hostname") or "",
        "date": data.get("date") or "",
        "text": data.get("text") or "",
    }


def soup_extract(html):
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "svg", "iframe", "nav", "header", "footer", "aside", "form"]):
        tag.decompose()
    title = ""
    if soup.title and soup.title.string:
        title = soup.title.string
    article = soup.find("article") or soup.find("main") or soup.body or soup
    return {
        "title": title,
        "author": "",
        "publisher": "",
        "date": "",
        "text": article.get_text(" ", strip=True),
    }


def main():
    if len(sys.argv) < 2:
        emit({"error": "URL_EXTRACTION_FAILED", "message": "Expected URL."}, 2)
    url = sys.argv[1]
    try:
        html, content_type = fetch_html(url)
        if "html" not in content_type and "text/plain" not in content_type:
            emit({"error": "URL_EXTRACTION_FAILED", "message": "URL did not return readable HTML."}, 3)
        extracted = trafilatura_extract(url, html)
        if len(normalize(extracted.get("text", ""))) < 80:
            extracted = soup_extract(html)
        text = normalize(extracted.get("text", ""))
        if len(re.sub(r"\W+", "", text)) < 80:
            emit({"error": "URL_EXTRACTION_FAILED", "message": "Unable to extract article text from this URL."}, 3)
        emit(
            {
                "text": text,
                "title": normalize(extracted.get("title", "")),
                "author": normalize(extracted.get("author", "")),
                "publisher": normalize(extracted.get("publisher", "")),
                "date": normalize(extracted.get("date", "")),
            }
        )
    except Exception as exc:
        emit({"error": "URL_EXTRACTION_FAILED", "message": str(exc)}, 3)


if __name__ == "__main__":
    main()
