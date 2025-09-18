let video;
let detailStep;
let thresholdVal = 175;
let isMobileDevice;
let facingMode = 'user'; // 'user' přední, 'environment' zadní kamera
let videoPlaying = true;
let screenshotImage;

function isMobile() {
  let check = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|WPDesktop/i.test(navigator.userAgent);
  return check || window.innerWidth <= 540;
}

function startVideo(cameraFacing) {
  if (video) video.remove();

  // Na mobilu nastavíme video na rozměry displaye (windowWidth x windowHeight), PC si ponechá původní
  let vidWidth = isMobileDevice ? windowWidth : windowWidth;
  let vidHeight = isMobileDevice ? windowHeight : windowHeight;

  video = createCapture({
    video: {
      facingMode: cameraFacing,
      width: vidWidth,
      height: vidHeight
    },
    audio: false
  }, () => {
    videoPlaying = true;
    screenshotImage = null;
  });
  video.size(vidWidth, vidHeight);
  video.hide();
}

function setup() {
  isMobileDevice = isMobile();

  // Pro mobil nastavíme pixelDensity 1 pro výkon, desktop 2 pro kvalitu
  pixelDensity(isMobileDevice ? 1 : 2);
  smooth();
  frameRate(60);

  createCanvas(windowWidth, windowHeight);

  // DetailStep na 1, aby byly linky plynulé všude
  detailStep = 1;

  startVideo(facingMode);
}

function draw() {
  background('#9361ff');

  if (screenshotImage) {
    // Při zobrazení snímku se tlačítka nezobrazují
    image(screenshotImage, 0, 0, width, height);
    return;
  }

  video.loadPixels();
  loadPixels();

  const w = video.width;
  const h = video.height;

  // Poměr stran videa a canvasu
  const videoAspect = w / h;
  const canvasAspect = width / height;

  let scale, offsetX = 0, offsetY = 0;

  // Použijeme jednotné škálování podle menšího poměru (fit + crop efekt)
  let scaleX = width / w;
  let scaleY = height / h;

  scale = max(scaleX, scaleY); // Na mobilu chceme cover, video vyplní celou obrazovku s ořezem
  if (scaleX > scaleY) {
    offsetY = (height - h * scale) / 2;
  } else {
    offsetX = (width - w * scale) / 2;
  }

  noStroke();

  fill('#ff5642');
  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
      }
    }
  }

  stroke('#ffff00');
  strokeWeight(0.7);
  noFill();

  for (let y = 1; y < h - 1; y += detailStep) {
    for (let x = 1; x < w - 1; x += detailStep) {
      let idx = (y * w + x) * 4;
      let r = video.pixels[idx];
      let g = video.pixels[idx + 1];
      let b = video.pixels[idx + 2];
      let bright = r * 0.4 + g * 0.4 + b * 0.2;
      if (bright > thresholdVal) {
        let edge = false;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1]
        ];
        for (let i = 0; i < neighbors.length; i++) {
          let nx = neighbors[i][0];
          let ny = neighbors[i][1];
          let nidx = (ny * w + nx) * 4;
          let nr = video.pixels[nidx];
          let ng = video.pixels[nidx + 1];
          let nb = video.pixels[nidx + 2];
          let nbright = nr * 0.4 + ng * 0.4 + nb * 0.2;
          if (nbright <= thresholdVal) {
            edge = true;
            break;
          }
        }
        if (edge) {
          rect(offsetX + x * scale, offsetY + y * scale, detailStep * scale, detailStep * scale);
        }
      }
    }
  }

  if (isMobileDevice) {
    drawButtons();
  }
}

function drawButtons() {
  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos = height - btnSize - 20;

  fill(255);
  rect(xPos, yPos - btnSize - spacing, btnSize, btnSize, 20);

  fill(0);
  rect(xPos, yPos, btnSize, btnSize, 20);
}

function mousePressed() {
  if (!isMobileDevice) return;

  const btnSize = 70;
  const spacing = 20;
  const xPos = width - btnSize - 20;
  let yPos1 = height - btnSize - 20; // černé tlačítko (foto)
  let yPos2 = yPos1 - btnSize - spacing; // bílé tlačítko (kamera)

  if (mouseX >= xPos && mouseX <= xPos + btnSize && mouseY >= yPos2 && mouseY <= yPos2 + btnSize) {
    facingMode = (facingMode === 'user') ? 'environment' : 'user';
    startVideo(facingMode);
  } else if (mouseX >= xPos && mouseX <= xPos + btnSize && mouseY >= yPos1 && mouseY <= yPos1 + btnSize) {
    if (videoPlaying) {
      screenshotImage = get();
      videoPlaying = false;
      screenshotImage.loadPixels();
      screenshotImage.save('snapshot', 'png');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (isMobileDevice) {
    detailStep = 1;
    if (video) video.size(windowWidth, windowHeight);
  } else {
    detailStep = 1;
    if (video) video.size(windowWidth, windowHeight);
  }
}
