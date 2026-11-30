const MODEL_URL = "./model/";

const startBtn = document.getElementById("start-btn");
const webcam = document.getElementById("webcam");
const messageEl = document.getElementById("message");
const wordEl = document.getElementById("word");

let model = null;
let running = false;
let frozen = false;

let currentCandidate = null;
let consecutiveFrames = 0;

async function loadModel() {
  if (model) return model;

  const modelURL = MODEL_URL + "model.json";
  const metadataURL = MODEL_URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  return model;
}

async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment"
    },
    audio: false
  });

  webcam.srcObject = stream;
  await webcam.play();
}

function resetDetection() {
  frozen = false;
  currentCandidate = null;
  consecutiveFrames = 0;

  wordEl.textContent = "";
  messageEl.textContent = "Enséñame una fruta";

  startBtn.disabled = true;
  startBtn.textContent = "Empezar";
}

function showFruit(word) {
  frozen = true;

  wordEl.textContent = word;
  messageEl.textContent = "";

  startBtn.disabled = false;
  startBtn.textContent = "Otra fruta";
}

async function loop() {
  if (!running) return;

  if (!frozen) {
    const predictions = await model.predict(webcam);

    const fruitPredictions = predictions.filter(
      (p) => p.className !== "Background"
    );

    let best = null;

    for (const prediction of fruitPredictions) {
      if (!best || prediction.probability > best.probability) {
        best = prediction;
      }
    }

    if (best && best.probability >= 0.75) {
      if (best.className === currentCandidate) {
        consecutiveFrames++;
      } else {
        currentCandidate = best.className;
        consecutiveFrames = 1;
      }

      if (consecutiveFrames >= 5) {
        showFruit(best.className);
      }
    } else {
      currentCandidate = null;
      consecutiveFrames = 0;
    }
  }

  requestAnimationFrame(loop);
}

async function startApp() {
  try {
    await loadModel();
    await startCamera();

    running = true;
    resetDetection();

    requestAnimationFrame(loop);
  } catch (error) {
    console.error(error);

    messageEl.textContent =
      "La cámara no funciona. Pide ayuda a un adulto.";

    wordEl.textContent = "";

    startBtn.disabled = true;
  }
}

startBtn.addEventListener("click", async () => {
  if (!running) {
    await startApp();
    return;
  }

  resetDetection();
});
