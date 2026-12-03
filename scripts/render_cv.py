#!/usr/bin/env python3
"""Render cv/index.html to samuel-barnes-cv.pdf so the page and the PDF match.

Usage:
    python3 scripts/render_cv.py [--chrome PATH] [--out samuel-barnes-cv.pdf]

Needs Python packages playwright and pypdf, plus Chrome or
`python3 -m playwright install chromium`. Run it from anywhere; paths are
resolved from the repository root. Check the result for two pages and clean
text extraction (`pdftotext samuel-barnes-cv.pdf - | head`) before committing.
"""
import argparse
import pathlib
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8765
FOOTER = (
    '<div style="width:100%;padding:0 0.6in;font-family:Inter,Helvetica,Arial,sans-serif;font-size:7.5px;'
    'color:#6b6e63;display:flex;justify-content:space-between;-webkit-print-color-adjust:exact;">'
    '<span>Samuel Barnes&nbsp;&nbsp;·&nbsp;&nbsp;hi@samu.quest&nbsp;&nbsp;·&nbsp;&nbsp;samu.quest/cv</span>'
    '<span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
)
METADATA = {
    "/Title": "Samuel Barnes CV",
    "/Author": "Samuel Barnes",
    "/Subject": "Growth, marketing and community leader; agentic engineer",
    "/Keywords": "Head of Growth, Head of Marketing, Growth Marketing, Go-to-market, Community, "
                 "Partnerships, Positioning, AI, Agentic Engineering, Crypto, Energy",
}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--chrome", help="Chrome executable; defaults to Playwright's Chromium")
    parser.add_argument("--out", default=str(ROOT / "samuel-barnes-cv.pdf"))
    args = parser.parse_args()

    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", str(ROOT)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(1.2)
    base = f"http://127.0.0.1:{PORT}"
    try:
        with sync_playwright() as pw:
            launch = {"args": ["--no-sandbox"]}
            if args.chrome:
                launch["executable_path"] = args.chrome
            browser = pw.chromium.launch(**launch)
            page = browser.new_page()
            # Only local files: analytics and other remote requests stay out of the render.
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            page.goto(f"{base}/cv/", wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            page.emulate_media(media="print")
            page.pdf(
                path=args.out, format="Letter", print_background=True, display_header_footer=True,
                header_template="<span></span>", footer_template=FOOTER,
                margin={"top": "0.5in", "bottom": "0.62in", "left": "0.6in", "right": "0.6in"},
            )
            browser.close()
    finally:
        server.terminate()

    reader = PdfReader(args.out)
    writer = PdfWriter()
    for pdf_page in reader.pages:
        writer.add_page(pdf_page)
    writer.add_metadata(METADATA)
    with open(args.out, "wb") as handle:
        writer.write(handle)
    print(f"{args.out}: {len(reader.pages)} pages")


if __name__ == "__main__":
    main()
