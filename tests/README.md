# Optional browser and export checks

The shipped application needs no test dependencies. These developer-only checks use a temporary loopback server, Playwright Python, Pillow and PyMuPDF. The sample documents contain synthetic text and line art. Run only with test images. The test script retains screenshots, example downloads and an events.json file in a new temporary folder. Delete this folder after inspection.

Versions used for the recorded run were Python 3.12, playwright 1.62.0, Pillow 13.0.0 and PyMuPDF 1.26.6. Install test dependencies separately if needed.

    python -m pip install playwright Pillow PyMuPDF
    python -m playwright install chromium
    python tests/verify.py

Set RDC_BROWSER to a compatible local browser executable for a specific build. RDC_PORTRAIT can point to a front-facing portrait. The recorded alignment and colour checks used the 512 × 512 astronaut.png cited in THIRD-PARTY-LICENSES.md. Without a supplied portrait, face and segmentation assertions are skipped. A different face or framing may need different pixel assertions. The fake camera uses the browser test stream. Set RDC_CAMERA=0 only if the browser lacks a simulated video source.

The suite exercises a repository-like URL prefix, checks files and measures output, opens each studio and tests offline operation. A full run can take several minutes. Runtime durations include browser automation and disk writes. The report records a small animation-frame sample, not a hardware benchmark. Static and physical printer checks are described in docs/testing-report.md.

## Extra interaction checks

Run the command below to exercise the supplied local launcher, keyboard shortcuts, native file selection, drag and drop, camera picker, size warning confirmation, compression cancellation and a 600 DPI A4 sheet. This supplementary test requires the simulated camera stream and writes files to its own temporary folder. On some operating systems the local launcher may also open the default browser.

    python tests/interactions.py

The results subfolder contains the recorded JSON summaries. These do not include user files.
