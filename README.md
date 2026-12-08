# Static Camera Prototype — Reference Mark

A small website made with plain HTML, CSS, and JavaScript. It has a title page and a camera page, uses the browser's MediaDevices API, and does not need Node.js or a backend. A captured photo is kept in the current page only; the site does not upload or save it.

## Project files

- index.html — title page and link to the camera page
- camera.html — camera preview, start/stop control, take-photo button, and captured photo
- styles.css — responsive styling
- app.js — camera permission, preview, capture, and stop logic

## Publish with GitHub Pages

While the camera is running, a translucent gray guide covers the preview except for an inverted exclamation mark shape inspired by the supplied reference: a smaller circle above a tall, tapered stroke that is wider through its center. The circle is 120 units across in the 400-unit-wide guide, while the stroke reaches 140 units at its widest and is about 2.5 times as long as it is wide. On phones, the preview is at least 58% of the small viewport height (with a 400 px minimum). Taking a photo crops it to that opening and displays a PNG with a transparent outside area.

1. Sign in at [GitHub](https://github.com/) and create a new **public** repository, for example camera-prototype.
2. In the new repository, choose **Add file → Upload files**. Upload index.html, camera.html, styles.css, app.js, and this README.md directly into the repository's top level. Do not put them inside an extra folder.
3. Commit the uploaded files to the main branch.
4. Open the repository's **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**. Set the branch to main, choose /(root) as the folder, and save.
6. Wait for the Pages deployment to finish. The site address will look like https://YOUR-USERNAME.github.io/camera-prototype/. Open that address and confirm it begins with https://. If GitHub shows an **Enforce HTTPS** option under Pages, turn it on.

For a repository named YOUR-USERNAME.github.io, the address is https://YOUR-USERNAME.github.io/ instead. GitHub's Pages guide explains publishing from a branch and enabling HTTPS:

- [Configure a GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Secure a GitHub Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

## Test on a smartphone

1. Once the Pages deployment is live, send or open the published https://... address on your phone. You can open the title page or go straight to https://YOUR-USERNAME.github.io/camera-prototype/camera.html.
2. Use a current mobile browser such as Safari on iPhone or Chrome on Android. Do not open the files as local file:// pages; use the published HTTPS address.
3. On the title page, tap **Open camera**.
4. On the camera page, tap **Start camera**. When the browser asks, allow camera access for this site.
5. Check that the live preview appears. Tap **Take photo** and confirm the captured image appears below the controls.
6. Tap **Stop camera** when finished, or use **Back to title** to return. Leaving the camera page also stops the camera stream.

If permission was denied, allow camera access in the browser's site settings and reload the page. Camera access through getUserMedia() requires a secure context such as HTTPS; see [MDN's getUserMedia documentation](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).
