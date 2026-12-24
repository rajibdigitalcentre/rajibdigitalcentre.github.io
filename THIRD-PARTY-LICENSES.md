# Bundled components and redistribution

Version 1.0.1 uses local, pinned files. The weights, language data, workers, rendering libraries, icons and fonts are included in the ZIP. A web deployment retrieves them from the application's own origin when needed. There is no runtime CDN requirement. The following upstream links are for attribution and future maintenance.

| Component | Release and origin | License material in this package |
|---|---|---|
| PDF.js legacy ES modules and worker | [pdfjs-dist 4.10.38](https://www.npmjs.com/package/pdfjs-dist/v/4.10.38) | Apache 2.0, libraries/pdfjs-LICENSE.txt |
| PDF.js CMaps and standard fonts | Same PDF.js release | Adobe CMaps notice in libraries/cmaps/LICENSE, PDFium and Liberation terms in libraries/standard_fonts/LICENSE_FOXIT and LICENSE_LIBERATION |
| PDF-Lib | [pdf-lib 1.17.1](https://www.npmjs.com/package/pdf-lib/v/1.17.1) | MIT, libraries/pdflib-LICENSE.txt |
| ONNX Runtime Web, single-threaded WASM configuration | [onnxruntime-web 1.20.1](https://www.npmjs.com/package/onnxruntime-web/v/1.20.1) | Microsoft MIT, libraries/onnx-LICENSE.txt and onnx-NOTICES.txt |
| YuNet face detector | [OpenCV Zoo face_detection_yunet_2023mar.onnx](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) | MIT, Shiqi Yu, models/face-LICENSE.txt |
| PP-HumanSeg | [OpenCV Zoo human_segmentation_pphumanseg_2023mar.onnx](https://github.com/opencv/opencv_zoo/tree/main/models/human_segmentation_pphumanseg) | Apache 2.0, PaddlePaddle Authors, models/human-LICENSE.txt |
| Tesseract.js browser worker | [tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | Apache 2.0, libraries/tess-LICENSE.txt and worker.min.js.LICENSE.txt |
| Tesseract WebAssembly LSTM core, SIMD and standard variants | [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) | Apache 2.0, libraries/core-LICENSE.txt |
| English and Bengali OCR data, 4.0.0_best_int | [eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) and [ben 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/ben/v/1.0.0) | Only the compressed traineddata files are included. [Tesseract language data](https://github.com/tesseract-ocr/tessdata_fast) Apache 2.0, models/tessdata-LICENSE.txt |
| ZIP writer | [fflate 0.8.4](https://www.npmjs.com/package/fflate/v/0.8.4) | MIT, libraries/fflate-LICENSE.txt |
| Icons assembled into an SVG sprite | [lucide-static 0.468.0](https://www.npmjs.com/package/lucide-static/v/0.468.0) | ISC and Feather attribution, libraries/icons-LICENSE.txt |
| DM Sans Latin variable font | [Fontsource 5.2.5](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/5.2.5) | SIL Open Font License 1.1, libraries/dmsans-LICENSE.txt |

The listed upstream grants allow commercial use with their applicable notice, attribution and redistribution conditions. Retain bundled license and notice files when deploying or distributing. Upstream names and logos remain their owners' property. The operator is responsible for permission to handle each customer's images and documents.

The two ONNX files are unmodified weights renamed locally. Model filenames, version labels, byte counts, source links and SHA-256 digests are recorded in models/config.json. Runtime code verifies ONNX digests with Web Crypto where available. The full asset inventory is docs/SHA256SUMS. On systems with sha256sum, verify it from the project root.

    sha256sum -c docs/SHA256SUMS

No OpenCV binary or paid inference service is required. The geometric detector, perspective transform, image corrections, guided matte refinement and print layout are implemented in the application. The local Tesseract integration uses the bundled worker protocol. Upgrade the worker and controller together and repeat bilingual OCR tests.

The test pages are synthetic. The external test portrait was the [scikit-image astronaut test photograph](https://github.com/scikit-image/scikit-image/blob/v0.21.0/skimage/data/astronaut.png) from NASA. It is not redistributed. The test image with Bengali text is rasterized using [Noto Sans Bengali](https://github.com/notofonts/bengali). No test font file, test browser or Python package is bundled.
