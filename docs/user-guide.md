# RDC operator guide

## First use

Start the extracted app from the supplied local launcher or HTTPS. Open Help & shortcuts from the left rail for the quick reference. Use **Save for offline** while connected if you intend to work without a network. On a phone, open the studios with the menu at the top left. Scroll below the preview for properties. On a desktop, scroll the right panel independently.

The top bar controls sound, theme, fullscreen and export. Sound starts off. Filtered previews may use fewer pixels than the final export. The minus, Fit and plus controls change the preview only. Ctrl O opens files. Ctrl S opens export. F toggles fullscreen, 0 fits the preview and Escape closes a dialog or cancels processing. Shortcuts are suspended while typing in a field.

Before changing studios, save your output. Opening another studio or using the trash button clears unsaved work after confirmation. Reloading the page also clears edits. On a shared counter, close the tab and remove unneeded downloads after each customer.

## Passport Photo

1. Load one well-lit portrait. Set a size and DPI. The small preset is 25 × 30 mm. Custom sizes support mm, cm, inches and pixels.
2. Choose Auto-align face. The model selects the strongest detection, estimates the eye angle and centres the face. Confirm framing and headroom by eye. If the pose is sideways, rotate and position manually. No pixels are synthesized to replace missing facial detail.
3. Choose Remove background to start local segmentation. Select blue, white, red or the custom picker. Zoom the preview and check hair, ears, shoulders and any light clothing.
4. Under Mask correction select Erase background or Restore original. Drag over the preview. Switch back to Move photo to slide the image. Change the brush diameter for fine edges. Use Undo and Redo or Ctrl Z and Ctrl Y. Remove mask returns to the full original background.
5. In Crop & position set the fit mode, angle and scale. Drag the photo or adjust the position controls. Check the original with Before. Use Light & contrast sparingly.
6. Choose Sheet for a layout preview. Set the paper and margins. Copies of zero fill the available grid. A single page holds at most 150 copies. Export a single photo or a prepared sheet in JPEG, PNG or PDF.

## PVC Card

Use only legitimate, pre-existing card images you are authorized to print. This tool provides geometric layout. It does not edit names, codes, signatures or security features.

1. Drop a front image and then its back, or add both in that order. Use the strip to select a side. Move earlier or later to swap. Remove a side to replace it.
2. Photograph against a plain contrasting surface. Inspect every corner even after automatic detection. Drag the four handles onto the edge. Use Full image for an already cropped scan. Rotate the source as needed before setting horizontal or vertical card orientation.
3. Preview each side. Select CR80 or custom dimensions. A mismatched orientation can stretch the result. Use Sheet to check spacing, count and guides. Check that no information is clipped.
4. Side by side and One below the other produce paired fronts and backs. Two pages places backs at mirrored positions for long-edge duplex printing. Select each thumbnail to preview its sheet. For a one-sided card, add only the front.
5. Use PDF for physical dimensions. A duplex PNG export contains two files in a ZIP. Print a plain paper test and hold it to light to check alignment. Feed direction, driver behaviour and mechanical offset vary. Verify code readability on actual prints before handing them out.

## Document Scanner

Add one or more photographs or choose Camera. Front-facing or rear cameras depend on the browser. A device file picker is also available. The browser applies image orientation metadata. Drag the corners of each page or use Full image. Change the page order with the strip or Earlier and Later. Preview the result.

Original colour with all corrections at zero retains the source colours through perspective correction. Grayscale removes colour. Adaptive black & white compares each pixel to local paper brightness. Even out shadows is intended for coloured and grayscale scans. Too much contrast or thresholding can hide marks. Toggle between modes and review small print. Scan finish settings apply across this batch.

Choose English, Bengali, or both. Auto-orient by text compares OCR confidence at four rotations on the selected page. Review the choice and use Rotate clockwise if needed. Read this page opens editable recognized text for a UTF-8 text download. Edits in that dialog affect the text download only. A searchable PDF runs OCR again, embedding an invisible text layer over each scan. Review names and numbers manually. If no lines are detected, retry with another mode or export a regular PDF. Viewer support varies.

Choose current or all pages. Multiple image files download together as a ZIP. The page-size menu controls PDF size. Original mode derives millimetres from scan pixels and DPI. A4 and A5 preserve the scan aspect ratio inside margins.

## PDF Studio

Add PDFs and images in sequence to merge them. Drop thumbnails on one another or use Earlier and Later. Rotate or delete the current page from the toolbar. Page numbers follow the strip. Type a selection such as **1, 3-5**. Blank means all. A selection can be reordered, for example **3, 1-2**. Duplicate numbers are ignored. Keep selected pages discards the others after confirmation. Reset clears export settings and the selection. Reopen the source to restore deleted pages.

- Merge / extract writes one PDF containing the chosen pages. Original-size PDF pages are copied. When paper or margins change, existing page content is embedded as a PDF form to preserve vectors and searchable text where possible. Images are placed at the selected DPI or fitted to paper.
- Split writes one PDF per chosen page. Multiple results are zipped.
- JPEG and PNG conversion renders the selected pages at the requested DPI. Image files added to the strip retain their original pixel dimensions. Page layout changes apply to PDF outputs.
- Compression explicitly rasterizes pages. Adjust quality and resolution and review the source and output byte sizes before saving. Input size is the sum of distinct source files referenced by the selection. If some pages are excluded, it is not a like-for-like comparison. Small vector PDFs can grow after rasterization.

## Photo & Signature

The same dimensions, placement, colour cleanup and encoder settings apply to the whole batch. Choose one image to inspect it. Unlock the aspect ratio for independent width and height. Fill crops from the centre automatically, Fit preserves the full image. Drag or use the crop controls to adjust it. Original toggles the input preview.

A KB target uses 1,024 bytes per KB. Zero removes a limit. The search prefers the highest tested quality within range and never pads files. A warning appears if it cannot reach the requested interval. Review the result, relax the size range, reduce pixel dimensions or cancel. PNG is lossless. WebP uses the selected DPI to calculate dimensions but does not receive a physical-density tag. For signature cleanup, use PNG and inspect all fine strokes. This option removes neutral near-white pixels and cannot distinguish every faint mark from paper.

## Print at actual size

Open Print calibration from the rail. Print on plain A4. In your PDF viewer choose **Actual size / 100%**, correct paper and orientation, standard non-borderless printing, and no automatic fitting or extra scaling. Measure the 100 mm horizontal and vertical lines through their centres. If both measure 99 mm, set Printer scale in Passport or PVC to 101.01%. Reprint a test layout at 100%. Unequal axes require checking paper feed and printer settings. Leave a margin greater than the printer's unprintable area. Cutting outlines may touch when the gap is zero.

The pixel conversion rounds (millimetres ÷ 25.4) × DPI once. For example, A4 at 300 DPI is 2480 × 3508 px. PDF page dimensions use points directly at 72 points per inch. Preview zoom and browser zoom do not set PDF page dimensions.
