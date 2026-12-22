# Deployment and rollback

## Use locally

Extract the complete project. On Windows, install Python 3 if needed, then use Start-RDC.cmd or run the following in the extracted folder.

    py -3 run_local.py

On macOS or Linux use the following command.

    python3 run_local.py

The script prints the address and opens it in the default browser. It stays on this device. Use Ctrl+C to stop. When port 8765 is occupied the launcher selects a free port. The browser treats that address as a different site with separate cache and settings.

A second option is to run the following command in the project directory and open http://127.0.0.1:8000/ in your browser.

    python -m http.server 8000 --bind 127.0.0.1

If the browser rejects module MIME types, use the included launcher. Direct file URLs are unsupported.

## GitHub Pages

1. Create a separate repository, for example rdc-smart-tools. Keep your current site's index.html untouched. Extract the ZIP and open its inner project folder.
2. Put the contents, including index.html, assets, css, js, tools, workers, libraries, models, docs, manifest.json, offline.json and service-worker.js, at the publishing root. Keep the license files. The project includes a .nojekyll marker. The local launcher and QA scripts are optional on the published site.
3. GitHub Desktop can commit and push the whole folder in one operation. For browser upload, add files in smaller groups, keeping the original paths, including libraries/cmaps and libraries/standard_fonts. Avoid uploading the ZIP as a single file or storing model weights as Git LFS pointers.
4. In the repository settings open Pages. Select deployment from a branch, your uploaded branch and its root folder. Save and wait for deployment. Open the HTTPS URL shown by Pages. All runtime URLs use relative paths.
5. Check that the initial screen renders. Verify one portrait inference, OCR, PDF export and the calibration link. Check the browser network panel for missing files. JavaScript modules must be served as JavaScript and WASM as application/wasm. The traineddata.gz files must remain gzip byte files. Avoid HTML fallbacks for missing assets.
6. Use Save for offline after the page is fully loaded. Reopen the same site address offline to verify it. Browser storage quotas, private windows, site-data cleanup or a new host can invalidate the cache.

This distribution has been tested using local HTTP under a project prefix. It has not been published to a GitHub account.

## Integration and security

Use an ordinary link from an existing dashboard to the deployed URL. The tools receive no account details. A static site is publicly accessible to anyone who knows its URL. Hiding a menu entry cannot enforce authentication. Use an authenticated host or server-side authorization for any future restricted resources. Never put service credentials or customer material in this repository.

The application requests runtime files from its own origin and uses no analytics. Serve on a trusted, dedicated origin if possible. Other scripts on the same origin can access origin-scoped storage. Public hosting records ordinary web requests. Customer files, OCR results and exported content stay in the browser until saved by the operator. Always clear work and remove private downloads on shared computers. A browser or OS may keep its own history, print spool or recovery data.

## Update and recover

Keep the previous ZIP and a known-good commit. Update asset hashes, model cache keys if weights change, and the cache version string in both offline.json and service-worker.js together. Publish the complete folder in one revision. Close old tabs, refresh and install the offline cache again. Clear site data if versions appear mixed.

To roll back, restore the complete previous commit or replace this independent directory with its earlier extracted backup. Revert the worker and offline manifest together. Clear site data for the tool address to remove stale caches and model weights. Reopen and check one export. To remove the tools entirely, unpublish this repository and remove any future dashboard link. No customer database migration is involved.
