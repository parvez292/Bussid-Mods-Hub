#!/usr/bin/env bash
# Build, then run every comparison test. Exit code is non-zero if any test fails.
set -e
cd "$(dirname "$0")/.."
npm run build
cd tests
python test_markup_fidelity.py
python test_handlers_differential.py
python test_dynamic_ui_differential.py
python test_visual_parity.py
python test_pwa.py
echo "ALL TESTS PASSED"
