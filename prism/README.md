# Rajib Digital Centre • liquid glass theme

The animated public page is welcome.html. The existing index.html handles the initial session check and routes verified users into their dashboards. Passwords, one-time codes and document uploads have no role in the animation engine.

## Controls

Drag the glass R, tap it to spin, or focus it and use the arrow keys. Hover the quick links or tap one to open service details. Press / to search in English or Bengali. The motion switch shares the dashboard's device preference. The site starts in the device's preferred motion mode unless the visitor has explicitly chosen an override. The light and dark dashboard themes are still available.

## Hosting

The release contains prebuilt assets. Preserve all relative paths, CNAME and .nojekyll. For the update archive, merge the folders with the previous full website. Keep the existing auth modules and tools that are not in the patch. Replacing entire directories with the contents of a patch will remove required files.

The separate gateway edition includes deployment instructions in SETUP.md. Use its matching website and server configuration together. Do not put Worker credentials, SMTP settings or privileged database keys into public files.

## Graphics

The homepage and sign-in page share glass.js. animate.js is the entry and optics.js contains the custom geometry and lens shaders. The mark and angle WebP files were rendered from the same model. Unsupported WebGL, reduced data and slow frame rates can trigger a lighter mode. Browser tabs and offscreen canvases stop rendering. No remote models or texture services are required.

For source changes only, install three 0.177.0 and esbuild 0.25.5 in a separate development checkout, then run the following from the site root.

```sh
npx esbuild prism/animate.js --bundle --minify --outfile=prism/glass.js
```

Update SHA-384 integrity attributes for changed resources in welcome.html, login.html and index.html, and update docs/SHA256SUMS. Inline scripts are protected by CSP hashes. Keep the deployment root free of development dependencies.

Three.js is covered by three-LICENSE.txt. Noto Sans Bengali from @fontsource-variable/noto-sans-bengali 5.3.1 is covered by Bengali-LICENSE.txt. Manrope is bundled with its license in motion/.
