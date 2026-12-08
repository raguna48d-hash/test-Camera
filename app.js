const video = document.getElementById("cameraVideo");
const previewFrame = document.getElementById("previewFrame");
const cameraOverlay = document.getElementById("cameraOverlay");
const startButton = document.getElementById("startCameraButton");
const takePhotoButton = document.getElementById("takePhotoButton");
const statusMessage = document.getElementById("cameraStatus");
const photoOutput = document.getElementById("photoOutput");
const capturedPhoto = document.getElementById("capturedPhoto");
const photoCanvas = document.getElementById("photoCanvas");

const FRAME_WIDTH = 400;
const HEAD_DIAMETER = 120;
const HEAD_RADIUS = HEAD_DIAMETER / 2;
const STEM_MAX_WIDTH = 140;
const STEM_TOP_WIDTH = 64;
const STEM_TARGET_HEIGHT = STEM_MAX_WIDTH * 2.5;
const SHAPE_GAP = 20;
const FRAME_MARGIN = 16;
const maskCanvas = document.createElement("canvas");
let cameraStream = null;

function buildStemPath(bodyTop, bodyHeight) {
  const center = FRAME_WIDTH / 2;
  const halfMax = STEM_MAX_WIDTH / 2;
  const halfTop = STEM_TOP_WIDTH / 2;
  const point = function (x, y) {
    return x.toFixed(2) + " " + y.toFixed(2);
  };
  const y = function (fraction) {
    return bodyTop + bodyHeight * fraction;
  };
  const points = [
    point(center - halfTop, bodyTop),
    point(center + halfTop, bodyTop),
    point(center + halfTop, y(0.12)),
    point(center + halfMax * 0.35, y(0.20)),
    point(center + halfMax, y(0.28)),
    point(center + halfMax, y(0.68)),
    point(center + halfMax * 0.86, y(0.73)),
    point(center + halfMax * 0.86, y(0.84)),
    point(center + halfMax * 0.68, y(0.91)),
    point(center + halfMax * 0.10, y(0.98)),
    point(center + halfMax * 0.10, bodyTop + bodyHeight),
    point(center - halfMax * 0.10, bodyTop + bodyHeight),
    point(center - halfMax * 0.10, y(0.98)),
    point(center - halfMax * 0.68, y(0.91)),
    point(center - halfMax * 0.86, y(0.84)),
    point(center - halfMax * 0.86, y(0.73)),
    point(center - halfMax, y(0.68)),
    point(center - halfMax, y(0.28)),
    point(center - halfMax * 0.35, y(0.20)),
    point(center - halfTop, y(0.12))
  ];
  return "M " + points.join(" L ") + " Z";
}

function getCutoutGeometry(frameHeight) {
  const bodyHeight = Math.max(
    0,
    Math.min(STEM_TARGET_HEIGHT, frameHeight - HEAD_DIAMETER - SHAPE_GAP - FRAME_MARGIN * 2)
  );
  const totalHeight = HEAD_DIAMETER + SHAPE_GAP + bodyHeight;
  const top = (frameHeight - totalHeight) / 2;
  const headY = top + HEAD_RADIUS;
  const bodyTop = headY + HEAD_RADIUS + SHAPE_GAP;

  return {
    frameHeight: frameHeight,
    headX: FRAME_WIDTH / 2,
    headY: headY,
    headRadius: HEAD_RADIUS,
    bodyTop: bodyTop,
    bodyHeight: bodyHeight,
    stemPath: buildStemPath(bodyTop, bodyHeight),
    cropLeft: FRAME_WIDTH / 2 - STEM_MAX_WIDTH / 2,
    cropTop: top,
    cropRight: FRAME_WIDTH / 2 + STEM_MAX_WIDTH / 2,
    cropBottom: bodyTop + bodyHeight
  };
}

function buildCameraOverlay() {
  const frame = previewFrame.getBoundingClientRect();
  const frameHeight = frame.width ? FRAME_WIDTH * frame.height / frame.width : 600;
  const shape = getCutoutGeometry(frameHeight);
  const viewBox = "0 0 " + FRAME_WIDTH + " " + frameHeight;
  cameraOverlay.setAttribute("viewBox", viewBox);
  cameraOverlay.innerHTML =
    '<defs>' +
      '<mask id="cameraOverlayMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="' + FRAME_WIDTH + '" height="' + frameHeight + '">' +
        '<rect width="' + FRAME_WIDTH + '" height="' + frameHeight + '" fill="white"></rect>' +
        '<circle cx="' + shape.headX + '" cy="' + shape.headY + '" r="' + shape.headRadius + '" fill="black"></circle>' +
        '<path d="' + shape.stemPath + '" fill="black"></path>' +
      '</mask>' +
    '</defs>' +
    '<rect width="' + FRAME_WIDTH + '" height="' + frameHeight + '" fill="#d4dbe6" fill-opacity="0.76" mask="url(#cameraOverlayMask)"></rect>';
}

buildCameraOverlay();
if ("ResizeObserver" in window) {
  new ResizeObserver(buildCameraOverlay).observe(previewFrame);
} else {
  window.addEventListener("resize", buildCameraOverlay);
}

function showStatus(message, state) {
  statusMessage.textContent = message;
  if (state) {
    statusMessage.dataset.state = state;
  } else {
    delete statusMessage.dataset.state;
  }
}

function stopCamera(message) {
  if (cameraStream) {
    cameraStream.getTracks().forEach(function (track) {
      track.stop();
    });
  }
  cameraStream = null;
  video.srcObject = null;
  previewFrame.classList.remove("is-live");
  startButton.disabled = false;
  startButton.textContent = "Start camera";
  takePhotoButton.disabled = true;
  if (message) showStatus(message);
}

function explainCameraError(error) {
  if (error && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError")) {
    return "Camera permission was denied. Allow camera access for this site in your browser settings, then try again.";
  }
  if (error && error.name === "NotFoundError") {
    return "No camera was found on this device.";
  }
  if (error && error.name === "NotReadableError") {
    return "The camera could not be opened. Close other apps that may be using it, then try again.";
  }
  return "The camera could not be started. Check your browser permissions and try again.";
}

function drawExclamationCutout(context, width, height, shape) {
  const scaleX = width / FRAME_WIDTH;
  const scaleY = height / shape.frameHeight;

  context.save();
  context.scale(scaleX, scaleY);
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(shape.headX, shape.headY, shape.headRadius, 0, Math.PI * 2);
  context.fill();
  context.fill(new Path2D(shape.stemPath));
  context.restore();
}

function captureCutoutPhoto() {
  const frame = previewFrame.getBoundingClientRect();
  const frameAspect = frame.width / frame.height;
  const frameHeight = FRAME_WIDTH / frameAspect;
  const shape = getCutoutGeometry(frameHeight);
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = video.videoWidth;
  let sourceHeight = video.videoHeight;

  if (sourceWidth / sourceHeight > frameAspect) {
    sourceWidth = sourceHeight * frameAspect;
    sourceX = (video.videoWidth - sourceWidth) / 2;
  } else {
    sourceHeight = sourceWidth / frameAspect;
    sourceY = (video.videoHeight - sourceHeight) / 2;
  }

  const pixelScale = Math.min(sourceWidth / FRAME_WIDTH, sourceHeight / frameHeight);
  const fullWidth = Math.round(FRAME_WIDTH * pixelScale);
  const fullHeight = Math.round(frameHeight * pixelScale);
  photoCanvas.width = fullWidth;
  photoCanvas.height = fullHeight;

  const context = photoCanvas.getContext("2d");
  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, fullWidth, fullHeight);

  maskCanvas.width = fullWidth;
  maskCanvas.height = fullHeight;
  drawExclamationCutout(maskCanvas.getContext("2d"), fullWidth, fullHeight, shape);

  context.globalCompositeOperation = "destination-in";
  context.drawImage(maskCanvas, 0, 0);
  context.globalCompositeOperation = "source-over";

  const scaleX = fullWidth / FRAME_WIDTH;
  const scaleY = fullHeight / frameHeight;
  const cropX = Math.floor(shape.cropLeft * scaleX);
  const cropY = Math.floor(shape.cropTop * scaleY);
  const cropWidth = Math.ceil((shape.cropRight - shape.cropLeft) * scaleX);
  const cropHeight = Math.ceil((shape.cropBottom - shape.cropTop) * scaleY);
  const croppedCanvas = document.createElement("canvas");
  croppedCanvas.width = cropWidth;
  croppedCanvas.height = cropHeight;
  croppedCanvas.getContext("2d").drawImage(
    photoCanvas,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    cropWidth,
    cropHeight
  );

  capturedPhoto.src = croppedCanvas.toDataURL("image/png");
  photoOutput.hidden = false;
}

startButton.addEventListener("click", async function () {
  if (cameraStream) {
    stopCamera("Camera stopped.");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showStatus("Camera access needs a secure HTTPS page and a supported browser.", "error");
    return;
  }

  startButton.disabled = true;
  showStatus("Waiting for camera permission…");

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" } }
    });
    video.srcObject = cameraStream;
    await video.play();
    previewFrame.classList.add("is-live");
    startButton.textContent = "Stop camera";
    takePhotoButton.disabled = false;
    showStatus("Camera is ready. Tap Take photo when you are ready.");
  } catch (error) {
    stopCamera();
    showStatus(explainCameraError(error), "error");
  } finally {
    startButton.disabled = false;
  }
});

takePhotoButton.addEventListener("click", function () {
  if (!cameraStream || !video.videoWidth || !video.videoHeight) {
    showStatus("Wait for the camera preview, then try again.", "error");
    return;
  }

  captureCutoutPhoto();
  showStatus("Photo cropped to the reference-shaped exclamation mark opening. The outside is transparent.");
});

window.addEventListener("pagehide", function () {
  if (cameraStream) {
    cameraStream.getTracks().forEach(function (track) {
      track.stop();
    });
    cameraStream = null;
  }
});
