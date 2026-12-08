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
const FRAME_HEIGHT = 300;
const HEAD = { x: 200, y: 50, radius: 26 };
const PERSON_BODY_PATH = "M176 92 C159 92 149 103 144 120 L122 183 C119 193 124 202 134 205 C143 208 149 202 152 193 L168 151 L168 209 L145 278 C142 288 148 295 158 296 C166 297 171 292 174 284 L200 228 L226 284 C229 292 234 297 242 296 C252 295 258 288 255 278 L232 209 L232 151 L248 193 C251 202 257 208 266 205 C276 202 281 193 278 183 L256 120 C251 103 241 92 224 92 Z";
const CUTOUT_BOUNDS = { left: 119, top: 24, right: 281, bottom: 297 };
const maskCanvas = document.createElement("canvas");
let cameraStream = null;

function buildCameraOverlay() {
  cameraOverlay.innerHTML =
    '<defs>' +
      '<mask id="cameraOverlayMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="400" height="300">' +
        '<rect width="400" height="300" fill="white"></rect>' +
        '<circle cx="' + HEAD.x + '" cy="' + HEAD.y + '" r="' + HEAD.radius + '" fill="black"></circle>' +
        '<path d="' + PERSON_BODY_PATH + '" fill="black"></path>' +
      '</mask>' +
    '</defs>' +
    '<rect width="400" height="300" fill="#d4dbe6" fill-opacity="0.76" mask="url(#cameraOverlayMask)"></rect>';
}

buildCameraOverlay();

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

function drawPersonCutout(context, width, height) {
  const scaleX = width / FRAME_WIDTH;
  const scaleY = height / FRAME_HEIGHT;

  context.save();
  context.scale(scaleX, scaleY);
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(HEAD.x, HEAD.y, HEAD.radius, 0, Math.PI * 2);
  context.fill();
  context.fill(new Path2D(PERSON_BODY_PATH));
  context.restore();
}

function captureCutoutPhoto() {
  const frameAspect = FRAME_WIDTH / FRAME_HEIGHT;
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

  const pixelScale = Math.min(sourceWidth / FRAME_WIDTH, sourceHeight / FRAME_HEIGHT);
  const fullWidth = Math.round(FRAME_WIDTH * pixelScale);
  const fullHeight = Math.round(FRAME_HEIGHT * pixelScale);
  photoCanvas.width = fullWidth;
  photoCanvas.height = fullHeight;

  const context = photoCanvas.getContext("2d");
  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, fullWidth, fullHeight);

  maskCanvas.width = fullWidth;
  maskCanvas.height = fullHeight;
  drawPersonCutout(maskCanvas.getContext("2d"), fullWidth, fullHeight);

  context.globalCompositeOperation = "destination-in";
  context.drawImage(maskCanvas, 0, 0);
  context.globalCompositeOperation = "source-over";

  const scaleX = fullWidth / FRAME_WIDTH;
  const scaleY = fullHeight / FRAME_HEIGHT;
  const cropX = Math.floor(CUTOUT_BOUNDS.left * scaleX);
  const cropY = Math.floor(CUTOUT_BOUNDS.top * scaleY);
  const cropWidth = Math.ceil((CUTOUT_BOUNDS.right - CUTOUT_BOUNDS.left) * scaleX);
  const cropHeight = Math.ceil((CUTOUT_BOUNDS.bottom - CUTOUT_BOUNDS.top) * scaleY);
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
  showStatus("Photo cropped to the person-shaped opening. The outside of the cutout is transparent.");
});

window.addEventListener("pagehide", function () {
  if (cameraStream) {
    cameraStream.getTracks().forEach(function (track) {
      track.stop();
    });
    cameraStream = null;
  }
});
