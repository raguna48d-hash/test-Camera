const video = document.getElementById("cameraVideo");
const previewFrame = document.getElementById("previewFrame");
const startButton = document.getElementById("startCameraButton");
const takePhotoButton = document.getElementById("takePhotoButton");
const statusMessage = document.getElementById("cameraStatus");
const photoOutput = document.getElementById("photoOutput");
const capturedPhoto = document.getElementById("capturedPhoto");
const photoCanvas = document.getElementById("photoCanvas");

let cameraStream = null;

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

  photoCanvas.width = video.videoWidth;
  photoCanvas.height = video.videoHeight;
  const context = photoCanvas.getContext("2d");
  context.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);
  capturedPhoto.src = photoCanvas.toDataURL("image/jpeg", 0.92);
  photoOutput.hidden = false;
  showStatus("Photo captured. It is displayed here and has not been uploaded.");
});

window.addEventListener("pagehide", function () {
  if (cameraStream) {
    cameraStream.getTracks().forEach(function (track) {
      track.stop();
    });
    cameraStream = null;
  }
});
