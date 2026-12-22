# Release verification

**RDC Smart Digital Tools 1.0.1 · 14 December 2026**

The application was packaged and extracted to a new directory. Each archive member passed a ZIP CRC check and a byte-for-byte comparison to the source. The browser suite ran from that extraction using a local HTTP server under a project path. The final distribution adds documentation and result files. The versioned runtime, model and dependency files are the same ones exercised by the tests.

## Passed

Both Chrome for Testing Headless Shell 159.0.8154.59 and Chromium 131.0.6778.0 under Linux passed all 17 grouped checks in tests/verify.py. The supplementary interactions suite passed its six groups on Chrome Headless. The packaged reports are in tests/results. Test assets were synthetic documents and a public test portrait.

| Area | Evidence |
|---|---|
| Startup and navigation | A repository-style path, no initial PDF or model requests, five studios, collapse, theme, sound toggle, fullscreen controls, help, keyboard shortcuts, confirmation and cancel. A simulated camera produced a captured photo. |
| Rejection and recovery | Invalid image, huge dimensions, 26 MiB image and corrupt PDF rejected. Cancelling portrait AI and immediately retrying worked. |
| Passport | Actual face detection and segmentation, responsive mask, red-background pixel check, move, erase, restore, undo and redo, rotation, brightness, contrast and exposure. Exported 25 × 30 mm photos measured 197 × 236 at 200 DPI and 591 × 709 at 600 DPI. Measured A5 PDF, three image placements, custom 198 × 264 mm and 4 × 6 inch output. |
| Cards | Synthetic images only. Auto edge selection, manual corner adjustment, rotation, preview, arrangement, removal, 8 CR80 placements on A4, 3 mirrored pairs, 101% scaling and custom PNG. Measured the physical PDF image boxes with 0.025 mm tolerance. |
| Scanner | Perspective correction, grayscale channel equality and two-level adaptive threshold output, shadow control, page order, four-angle orientation, English and Bengali recognition, text download, two A4 pages and ZIP images. Both scripts extracted from the searchable test PDF in PyMuPDF. |
| PDF Studio | Page thumbnails, fit and zoom, drag and arrow reorder, range selection, current and group actions, mixed JPEG, PNG and PDF assembly, deletion, rotation, extraction, split, custom margins and text retained on ordinary digital pages. JPEG and PNG output dimensions checked. Compression comparison, accept and cancel exercised. |
| Resizer | Input vs output preview, ratio lock and custom size, signature transparency with opaque ink, batch WebP ZIP, an attainable JPEG target, warning and confirmation for an unattainable range, a 6000 × 4000 JPEG and repeated clear cycles. |
| Calibration and printing | Checked PDF page dimensions of 210 × 297 mm, two 100 mm reference lines, 85.60 × 53.98 mm and 35 × 45 mm rectangles. Also exported A4 at 600 DPI as a 4961 × 7016 JPEG with 600 DPI metadata. This verifies files only. |
| UI and offline | Desktop 1366 × 820 and supplementary 1280 × 760, responsive viewport widths 360, 390 and 810 px, reduced-motion CSS, modal and drawer dismissal, loaded previews and no document-level horizontal overflow. Saved the cache and reopened offline. Portrait AI, bilingual OCR and PDF rendering and export worked with the network disabled. |
| Diagnostics | No unhandled page errors or console errors in completed browser runs. No unexpected destinations in the page request trace. Model checksums and all offline-list paths were checked. See the performance report for timings and memory samples. |

## Issues found during development

The first mixed PDF plus unrotated image export failed when given a bitmap instead of a canvas. Normalizing the export surface fixed it. Reloading a bookmarked studio offline initially failed because the service worker did not normalize the fragment in the navigation URL. The cache lookup was corrected and the disconnected test passed. A tight first face crop was adjusted to leave more headroom. A repeat run exposed a race between Reset, a native decode and Clear in the resizer. Cancellation now releases the job slot synchronously and prevents late completion from unlocking the next task. A delayed-decode regression test repeats this sequence three times.

Tesseract emitted two warnings about legacy training parameters and several warnings about tiny fragments during orientation comparison. They are recorded in the JSON logs. Text recognition succeeded on the supplied sample. Complex originals still need human review. Low-contrast card examples can fall back to full-image corners.

## Not verified

- Microsoft Edge was attempted but the Linux desktop browser startup failed with a process-singleton socket permission error before the app loaded. Desktop Chrome also encountered this environment restriction. The passing Google Chrome tests used the official headless shell.
- Windows 10, the Dell Latitude 3490, a physical Epson L3310, mechanical alignment, real cameras and actual phones or tablets were unavailable. Mobile checks used simulated viewport sizes. Interface sounds were toggled without a listening test.
- The app was served under a local project prefix. No public repository was changed and no live GitHub Pages deployment was performed. The app is independent, so prior login, database, email and dashboard flows are outside this release.
- The tests cover primary workflows, button groups and key failure paths. They are not an exhaustive proof of every input combination, every browser, universal segmentation or OCR accuracy, PDF compatibility, or real-world print registration.

## On-site acceptance

Use a non-sensitive sample. Open the deployed address, install the offline cache and repeat one export per studio. Print docs/calibration.pdf on plain A4 at Actual size. Check both axes and both outlines with a ruler. Print one card pair, inspect front and back alignment, and verify the original text and machine-readable content. Save the measured scale for your device and repeat on the final paper stock.
