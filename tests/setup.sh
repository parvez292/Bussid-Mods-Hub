#!/usr/bin/env bash
# One-time setup for the comparison tests (they run the ORIGINAL page and the BUILT page in real Chromium, offline).
set -e
cd "$(dirname "$0")"
# Local copies of the CDN files the page needs, pinned to the SAME versions as index.html, so tests need no internet.
npm install --prefix .deps firebase@10.14.0 @emailjs/browser@3 @fortawesome/fontawesome-free@6.5.1 --no-audit --no-fund
pip install playwright pillow
python -m playwright install chromium
