# Performance report

Measured 14 December 2026 during automated browser checks under Linux. Chrome for Testing Headless Shell 159.0.8154.59 and Chromium 131.0.6778.0 used CPU rendering with hardware graphics disabled. Several tests were active concurrently during part of the run. These are single observed intervals, including browser interaction and automation overhead. They do not predict performance on a specific laptop.

| Operation | Chrome 159 | Chromium 131 |
|---|---:|---:|
| Navigate until the initial studio is ready over local HTTP | 0.322 s | 0.331 s |
| Face alignment on 512 × 512 test portrait | 1.110 s | 1.706 s |
| Subject separation, after a cancelled attempt | 1.235 s | 0.955 s |
| English and Bengali OCR on one scan | 1.651 s | 1.571 s |
| OCR orientation comparison across four angles | 5.559 s | 5.521 s |
| One-page searchable PDF including OCR and download | 1.774 s | 1.631 s |
| Open 24 MP solid JPEG, resize to 600 × 800, download JPEG | 1.252 s | 1.280 s |
| 45 animation callbacks around a sidebar toggle | 778 ms | 782 ms |

Chrome delivered about 57.8 animation callbacks per second and Chromium about 57.5 during this short interval. This measurement does not count successfully painted frames or capture long-task percentiles. It does not demonstrate sustained 60 FPS. Complex images, other tabs, slow storage and first-time hosted downloads can make processing slower.

## Retention and memory

After four cycles of image import, clear and forced garbage collection, Chrome's sampled JS heap was 2,729,144, 2,729,660, 2,747,760 and 2,752,404 bytes. Chromium reported 2,652,672, 2,646,480, 2,665,836 and 2,693,964 bytes. Each clear also reset both canvas dimensions and removed the strip. This small sample excludes temporary WASM allocations, GPU buffers, native decoder memory and persistent browser model caches. It cannot rule out all leaks.

## Design choices

- The opening studio loads no model weights, OCR engine or PDF vendor code. Module imports, worker launch and language data loading occur on demand unless Save for offline is selected. The worker cache and model store contain program assets.
- ONNX Runtime uses one CPU WASM thread. YuNet and PP-HumanSeg were selected for small bundled size, local inference and the measured portrait path. Guided filtering uses a reduced working copy. A direct worker implementation provides perspective mapping and local adaptive thresholding without loading a general computer vision runtime.
- PDF.js renders pages sequentially with small thumbnails. PDF-Lib assembly, OCR and image warping run outside the main thread. Preview and export share geometry. Canvas rendering and encoder setup still use the main thread for some operations.
- A batch processes one item at a time. Decoded bitmaps are closed, canvas backing stores released, file references dropped on clear, object URLs revoked after a short download grace period and workers terminated when done. The browser can retain downloads for longer.
- Slider work is debounced. Portrait interaction is coalesced using animation frames. The app reduces decorative effects on low-core or limited-memory devices and respects reduced motion.
- On an 8 GB laptop, start at 300 DPI. For long jobs choose smaller batches, especially for PNG and searchable PDF exports. Save for offline before a busy shift if the connection is unreliable.
