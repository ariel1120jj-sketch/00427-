let video;
let handPose;
let hands = [];
let bubbles = []; // 存放所有水泡的陣列

// 手指連線分組
const connectionPaths = [
  [0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]
];

// 指定產生水泡的指尖編號
const fingertipIndices = [4, 8, 12, 16, 20];

function preload() {
  handPose = ml5.handPose({ flipHorizontal: true });
}

function setup() {
  let canvasWidth = windowWidth < 640 ? windowWidth : 640;
  let canvasHeight = (canvasWidth * 4) / 3;
  let canvas = createCanvas(canvasWidth, canvasHeight);
  canvas.parent('canvas-container');

  video = createCapture({
    video: { facingMode: "user" },
    audio: false
  });
  video.size(canvasWidth, canvasHeight);
  video.hide();

  handPose.detectStart(video, gotHands);
}

function gotHands(results) {
  hands = results;
  if (hands.length > 0) select('#status').html('偵測中');
}

function draw() {
  // 1. 繪製視訊背景 (鏡像)
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);

  // 2. 處理手部線條與水泡產生
  if (hands.length > 0) {
    for (let hand of hands) {
      drawCustomSkeleton(hand.keypoints);
      
      // 在指尖產生水泡
      for (let idx of fingertipIndices) {
        let tip = hand.keypoints[idx];
        if (tip.confidence > 0.1) {
          // 每一幀有機會產生新水泡
          if (random(1) > 0.85) {
            bubbles.push(new Bubble(tip.x, tip.y));
          }
        }
      }
    }
  }
  pop(); // 結束鏡像翻轉，接下來的文字不翻轉

  // 3. 更新並繪製水泡 (在鏡像翻轉外繪製，或手動修正座標)
  // 為了讓水泡跟隨翻轉後的座標，我們剛才在鏡像內運算，現在直接在外面處理
  for (let i = bubbles.length - 1; i >= 0; i--) {
    bubbles[i].update();
    bubbles[i].display();
    if (bubbles[i].isPopped) {
      bubbles.splice(i, 1);
    }
  }

  // 4. 繪製最上層文字 (置中且不隨視訊翻轉)
  fill(255);
  noStroke();
  textSize(24);
  textAlign(CENTER, TOP);
  text("414730167林立靖", width / 2, 20);
}

// 繪製手指連線與小圓點
function drawCustomSkeleton(keypoints) {
  stroke(255, 255, 0);
  strokeWeight(3);
  for (let path of connectionPaths) {
    for (let j = 0; j < path.length - 1; j++) {
      let pA = keypoints[path[j]];
      let pB = keypoints[path[j+1]];
      if (pA.confidence > 0.1 && pB.confidence > 0.1) {
        line(pA.x, pA.y, pB.x, pB.y);
      }
    }
  }
  // 畫出所有關鍵點小圓點
  fill(0, 255, 0);
  noStroke();
  for (let kp of keypoints) {
    if (kp.confidence > 0.1) circle(kp.x, kp.y, 6);
  }
}

// 水泡類別
class Bubble {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = random(5, 15);
    this.speed = random(1, 3);
    this.life = 255;
    this.isPopped = false;
    this.noiseOffset = random(1000);
  }

  update() {
    this.y -= this.speed; // 往上串升
    this.x += map(noise(this.noiseOffset), 0, 1, -1, 1); // 左右晃動感
    this.noiseOffset += 0.05;
    this.life -= 2; // 逐漸透明
    
    // 自動破掉條件：透明度過低、飄出螢幕、或隨機破裂
    if (this.life < 50 || this.y < 50 || random(1) > 0.99) {
      this.isPopped = true;
    }
  }

  display() {
    push();
    // 修正鏡像座標：因為我們在 pop() 之後畫，座標需要換算
    translate(width, 0);
    scale(-1, 1);
    stroke(255, 255, 255, this.life);
    strokeWeight(1);
    fill(200, 230, 255, this.life * 0.5);
    circle(this.x, this.y, this.r * 2);
    // 高光效果
    noStroke();
    fill(255, 255, 255, this.life * 0.8);
    circle(this.x - this.r * 0.3, this.y - this.r * 0.3, this.r * 0.4);
    pop();
  }
}

function windowResized() {
  let canvasWidth = windowWidth < 640 ? windowWidth : 640;
  let canvasHeight = (canvasWidth * 4) / 3;
  resizeCanvas(canvasWidth, canvasHeight);
}