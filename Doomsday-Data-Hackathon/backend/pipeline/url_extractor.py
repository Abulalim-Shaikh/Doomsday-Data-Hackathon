"""
Safe webpage article text extractor for the URL analysis option.
Uses only Python's built-in libraries (urllib, ipaddress, socket, html.parser)
so it works immediately without extra pip packages.
"""

import ipaddress
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

MAX_DOWNLOAD_BYTES = 1_500_000  # 1.5 MB safety cap
MAX_CHARS = 10000
REQUEST_TIMEOUT_SEC = 10

IGNORED_TAGS = {"script", "style", "noscript", "svg", "nav", "header", "footer", "aside", "form"}
BLOCK_TAGS = {"p", "h1", "h2", "h3", "h4", "li", "blockquote", "article", "section", "br", "div"}

BOT_BLOCK_MARKERS = (
    "verify you are human",
    "checking your browser",
    "enable javascript and cookies",
    "captcha",
    "cf-browser-verification",
    "access denied",
)


class _ReadableHTMLParser(HTMLParser):
    """Extracts page <title> and readable text blocks while skipping scripts/navigation."""

    def __init__(self):
        super().__init__()
        self.ignore_depth = 0
        self.in_title = False
        self.title_parts = []
        self.text_parts = []

    def handle_starttag(self, tag, attrs):
        tag_lower = tag.lower()
        if tag_lower in IGNORED_TAGS:
            self.ignore_depth += 1
            return
        if tag_lower == "title" and self.ignore_depth == 0:
            self.in_title = True
        elif tag_lower in BLOCK_TAGS and self.ignore_depth == 0:
            self.text_parts.append("\n")

    def handle_endtag(self, tag):
        tag_lower = tag.lower()
        if tag_lower in IGNORED_TAGS and self.ignore_depth > 0:
            self.ignore_depth -= 1
            return
        if tag_lower == "title":
            self.in_title = False
        elif tag_lower in BLOCK_TAGS and self.ignore_depth == 0:
            self.text_parts.append("\n")

    def handle_data(self, data):
        if self.ignore_depth > 0:
            return
        cleaned = data.strip()
        if not cleaned:
            return
        if self.in_title:
            self.title_parts.append(cleaned)
        else:
            self.text_parts.append(cleaned + " ")


def _validate_public_url(raw_url: str) -> str:
    """Ensure URL is http/https and does not point to localhost or private network IPs."""
    url = raw_url.strip()
    if not url:
        raise ValueError("Please enter a website URL.")

    if "://" in url and not re.match(r"^https?://", url, re.IGNORECASE):
        raise ValueError("Only http:// and https:// website URLs are supported.")

    if not re.match(r"^https?://", url, re.IGNORECASE):
        url = "https://" + url

    parsed = urllib.parse.urlparse(url)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.hostname:
        raise ValueError("Please enter a valid http:// or https:// website URL.")

    hostname = parsed.hostname.lower()
    if hostname in {"localhost", "127.0.0.1", "::1"} or hostname.endswith(".local"):
        raise ValueError("Local and private network URLs are not allowed.")

    try:
        addr_info = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise ValueError(f"Could not find website '{hostname}'. Please check the URL spelling.") from exc

    for info in addr_info:
        ip_str = info[4][0]
        ip_obj = ipaddress.ip_address(ip_str)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_multicast
        ):
            raise ValueError("Private or internal network addresses cannot be fetched.")

    return url


def extract_text_from_url(raw_url: str) -> dict:
    """Fetch a public webpage and return clean extracted article text."""
    url = _validate_public_url(raw_url)

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "ClaimLens-StudyAssistant/1.0 (+educational-fact-check)",
            "Accept": "text/html, text/plain;q=0.9",
        },
    )

    try:
        with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SEC) as response:
            final_url = response.geturl()
            content_type = (response.headers.get("Content-Type") or "").lower()
            raw_bytes = response.read(MAX_DOWNLOAD_BYTES + 1)
    except urllib.error.HTTPError as exc:
        if exc.code in (401, 403, 429):
            raise ValueError(
                f"This site blocked automated reading (HTTP {exc.code}). Please open the link in your browser, copy the passage, and paste it directly."
            ) from exc
        raise ValueError(f"Website returned HTTP {exc.code}. Could not read the page.") from exc
    except urllib.error.URLError as exc:
        raise ValueError("Could not connect to that website. Check the URL or your internet connection.") from exc
    except TimeoutError as exc:
        raise ValueError("The website took too long to respond. Try copying and pasting the text instead.") from exc

    if len(raw_bytes) > MAX_DOWNLOAD_BYTES:
        raw_bytes = raw_bytes[:MAX_DOWNLOAD_BYTES]

    if "pdf" in content_type or url.lower().endswith(".pdf"):
        raise ValueError(
            "That link points to a PDF file. Download the PDF and upload it using the File Upload option instead."
        )

    if "text/html" not in content_type and "text/plain" not in content_type and content_type:
        raise ValueError(f"Unsupported page content type ({content_type}). Try pasting the article text directly.")

    decoded = raw_bytes.decode("utf-8", errors="replace")

    if "text/plain" in content_type:
        title = final_url
        extracted = decoded.strip()
    else:
        parser = _ReadableHTMLParser()
        parser.feed(decoded)
        title = " ".join(parser.title_parts).strip() or final_url
        raw_text = "".join(parser.text_parts)
        # Collapse extra blank lines and spaces cleanly.
        lines = [re.sub(r"\s+", " ", line).strip() for line in raw_text.splitlines()]
        extracted = "\n\n".join(line for line in lines if len(line) > 2)

    lower_sample = extracted[:1500].lower()
    if any(marker in lower_sample for marker in BOT_BLOCK_MARKERS) and len(extracted) < 1200:
        raise ValueError(
            "This page is gated by a bot/CAPTCHA check or JavaScript wall. Please open it in your browser, copy the article text, and paste it directly."
        )

    if len(extracted) < 40:
        raise ValueError(
            "Could not extract readable article text from that URL (the site may load text dynamically with JavaScript). Please copy and paste the passage instead."
        )

    original_length = len(extracted)
    truncated = original_length > MAX_CHARS
    if truncated:
        extracted = extracted[:MAX_CHARS].rstrip()

    return {
        "url": final_url,
        "title": title,
        "text": extracted,
        "truncated": truncated,
        "original_length": original_length,
    }
