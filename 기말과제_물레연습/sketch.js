import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { connectSharedScoreFeed } from "./shared-feed.js";
import { isFirebaseConfigured } from "./firebase-config.js";

const stageElement = document.querySelector("#stage");
let video = null;
let capture = null;
let p5Camera = null;
const overlay = document.querySelector("#overlay");
const ctx = overlay.getContext("2d");
const statusEl = document.querySelector("#status");
const stepEl = document.querySelector("#step");
const messageEl = document.querySelector("#message");
const detailEl = document.querySelector("#detail");
const errorEl = document.querySelector("#error");
const startButton = document.querySelector("#start");
const galleryTitleEl = document.querySelector("#gallery-title");
const recordListEl = document.querySelector("#record-list");
const scoreFeedListEl = document.querySelector("#score-feed-list");
const mouthStatusEl = document.querySelector("#mouth-status");
const cutHintEl = document.querySelector("#cut-hint");
const welcomeScreenEl = document.querySelector("#welcome-screen");
const welcomeHomeEl = document.querySelector("#welcome-home");
const profileSelectViewEl = document.querySelector("#profile-select-view");
const passwordViewEl = document.querySelector("#password-view");
const passwordTitleEl = document.querySelector("#password-title");
const passwordInputEl = document.querySelector("#profile-password");
const passwordErrorEl = document.querySelector("#password-error");
const passwordFormEl = document.querySelector("#profile-password-form");
const centeringModeTab = document.querySelector("#centering-mode-tab");
const challengeModeTab = document.querySelector("#challenge-mode-tab");
const challengeCard = document.querySelector("#challenge-card");
const challengeScoreEl = document.querySelector("#challenge-score");
const challengeFeedbackEl = document.querySelector("#challenge-feedback");

const friendColors = ["#e8b88a", "#8fd9bd", "#b8a6ed", "#83c8e8", "#f0a4bd"];
const friendNames = ["도희", "지나", "세원", "가연", "윤진"];
// This static-app passcode gate accepts composed syllables and keyboard jamo.
const friendPasscodes = ["개", "바아악", "민세원", "뭉니바머3세", "한방이"];
const friendPasscodeJamo = [
  "ㄱㅐ",
  "ㅂㅏㅇㅏㅇㅏㄱ",
  "ㅁㅣㄴㅅㅔㅇㅜㅓㄴ",
  "ㅁㅜㅇㄴㅣㅂㅏㅁㅓ3ㅅㅔ",
  "ㅎㅏㄴㅂㅏㅇㅇㅣ",
];
let pendingProfileIndex = null;
let passwordPromptFromWelcome = true;
// 15개의 좌표 샘플(손 간격, 높이 차, 중앙 위치, 손가락 굽힘)을 친구별 평균 기준으로 사용해요.
const friendPoseProfileDefaults = [{"gapPalmWidths":2.18,"gapTolerancePalmWidths":0.95,"curl":0.42,"curlTolerance":0.7,"levelTolerance":0.072,"centerTolerance":0.38,"weights":[0.3,0.24,0.18,0.28],"cue":"손가락을 부드럽게 구부려 흙을 감싸요."},{"gapPalmWidths":2.3,"gapTolerancePalmWidths":1.05,"curl":0.39,"curlTolerance":0.72,"levelTolerance":0.08,"centerTolerance":0.4,"weights":[0.29,0.27,0.16,0.28],"cue":"손 사이를 조금 넓혀 바깥을 받쳐요."},{"gapPalmWidths":2.08,"gapTolerancePalmWidths":0.96,"curl":0.46,"curlTolerance":0.74,"levelTolerance":0.072,"centerTolerance":0.38,"weights":[0.32,0.22,0.18,0.28],"cue":"손가락 힘을 살짝 풀고 흙을 받아요."},{"gapPalmWidths":2.36,"gapTolerancePalmWidths":1.1,"curl":0.4,"curlTolerance":0.7,"levelTolerance":0.082,"centerTolerance":0.41,"weights":[0.27,0.25,0.18,0.3],"cue":"양손 높이를 비슷하게 유지해요."},{"gapPalmWidths":2.12,"gapTolerancePalmWidths":0.98,"curl":0.44,"curlTolerance":0.72,"levelTolerance":0.075,"centerTolerance":0.37,"weights":[0.31,0.23,0.16,0.3],"cue":"손을 살짝 좁혀 중심을 감싸요."}];
const friendPoseTrainingSamples = [
  [ // 도희
    [2.6483, 0.0320, 0.4475, 0.1407],
    [1.6587, 0.2290, 0.4124, 0.0636],
    [5.4672, 0.0275, 0.4596, 0.1231],
    [3.2136, 0.0042, 0.4673, 0.1010],
    [3.3980, 0.0085, 0.4754, 0.0926],
    [4.0617, 0.0017, 0.4780, 0.0570],
    [2.9449, 0.0442, 0.4626, 0.1397],
    [3.3798, 0.0184, 0.4912, 0.2689],
    [2.2027, 0.0889, 0.4689, 0.0458],
    [4.0096, 0.1384, 0.5019, 0.3119],
    [4.4189, 0.0280, 0.4940, 0.0216],
    [4.4220, 0.0320, 0.4880, 0.0764],
    [3.1197, 0.0755, 0.4856, 0.1026],
    [4.5107, 0.1333, 0.4812, 0.2891],
    [5.7795, 0.0678, 0.5300, 0.1055],
  ],
  [ // 지나
    [5.4399, 0.1419, 0.5694, 0.1905],
    [5.2475, 0.1867, 0.5726, 0.4517],
    [3.1195, 0.1097, 0.5224, 0.2688],
    [1.2661, 0.1148, 0.5107, 0.1512],
    [4.7545, 0.0828, 0.5266, 0.5145],
    [5.4401, 0.0531, 0.5260, 0.3803],
    [1.1751, 0.1479, 0.4809, 0.4309],
    [2.1106, 0.1341, 0.4744, 0.3254],
    [1.3542, 0.1715, 0.4850, 0.2842],
    [1.2841, 0.1833, 0.4737, 0.1509],
    [9.6830, 0.2118, 0.6296, 0.5556],
    [1.7761, 0.0283, 0.4277, 0.8489],
    [1.8815, 0.1373, 0.4135, 0.6987],
    [9.0516, 0.2121, 0.6257, 0.2772],
    [2.5778, 0.0110, 0.5959, 0.1331],
  ],
  [ // 세원
    [2.4748, 0.2220, 0.3291, 0.4860],
    [2.6711, 0.0332, 0.3407, 0.7657],
    [1.6482, 0.0195, 0.3488, 0.8048],
    [2.1279, 0.0472, 0.3360, 0.2323],
    [1.0836, 0.1222, 0.6417, 0.4507],
    [3.6862, 0.0187, 0.6064, 0.1137],
    [2.8578, 0.0725, 0.6153, 0.3081],
    [2.1287, 0.0671, 0.6100, 0.1980],
    [3.4360, 0.0912, 0.5964, 0.4292],
    [2.6911, 0.3174, 0.4428, 0.3108],
    [2.5008, 0.3236, 0.4500, 0.3697],
    [3.9135, 0.3396, 0.4561, 0.5623],
    [2.9579, 0.3577, 0.4532, 0.1615],
    [1.2204, 0.2830, 0.4344, 0.3003],
    [6.8307, 0.0706, 0.5118, 0.5215],
  ],
  [ // 가연
    [3.8117, 0.1483, 0.3470, 0.7980],
    [2.8711, 0.1480, 0.5515, 0.1100],
    [2.6483, 0.0320, 0.4475, 0.1407],
    [3.1370, 0.0033, 0.4646, 0.1101],
    [5.3111, 0.1175, 0.6072, 0.8710],
    [2.0103, 0.2619, 0.4253, 0.3988],
    [2.0977, 0.0179, 0.4817, 0.0576],
    [5.7795, 0.0678, 0.5300, 0.1055],
    [5.4399, 0.1419, 0.5694, 0.1905],
    [5.2337, 0.1060, 0.5297, 0.2880],
    [7.6236, 0.0640, 0.5276, 0.1180],
    [2.1106, 0.1341, 0.4744, 0.3254],
    [7.0772, 0.2373, 0.6217, 0.3627],
    [1.2373, 0.1376, 0.4183, 0.6917],
    [2.5778, 0.0110, 0.5959, 0.1331],
  ],
  [ // 윤진
    [8.2816, 0.3253, 0.8020, 0.6518],
    [6.4064, 0.0110, 0.4987, 0.2601],
    [5.0775, 0.0598, 0.5330, 0.2695],
    [9.2896, 0.0462, 0.5268, 0.0789],
    [5.1547, 0.0287, 0.4833, 0.0732],
    [4.4851, 0.0262, 0.5011, 0.1624],
    [2.6483, 0.0320, 0.4475, 0.1407],
    [5.8949, 0.0048, 0.4742, 0.0765],
    [3.4382, 0.0856, 0.5109, 0.4555],
    [5.7795, 0.0678, 0.5300, 0.1055],
    [5.4399, 0.1419, 0.5694, 0.1905],
    [2.5260, 0.0988, 0.5204, 0.2603],
    [2.1106, 0.1341, 0.4744, 0.3254],
    [9.5354, 0.2480, 0.6447, 0.6753],
    [2.5778, 0.0110, 0.5959, 0.1331],
  ],
];
const friendPoseProfiles = friendPoseTrainingSamples.map((samples, index) => {
  const mean = (column) => samples.reduce((sum, sample) => sum + sample[column], 0) / samples.length;
  const spread = (column, average) => Math.sqrt(
    samples.reduce((sum, sample) => sum + (sample[column] - average) ** 2, 0) / samples.length,
  );
  const gapPalmWidths = mean(0);
  const levelDifference = mean(1);
  const centerX = mean(2);
  const curl = mean(3);
  const base = friendPoseProfileDefaults[index];
  return {
    ...base,
    sampleCount: samples.length,
    gapPalmWidths,
    levelDifference,
    centerX,
    curl,
    gapTolerancePalmWidths: THREE.MathUtils.clamp(spread(0, gapPalmWidths) * 1.5, 0.65, 1.35),
    levelTolerance: THREE.MathUtils.clamp(spread(1, levelDifference) * 1.5, 0.06, 0.16),
    centerTolerance: THREE.MathUtils.clamp(spread(2, centerX) * 1.8, 0.18, 0.40),
    curlTolerance: THREE.MathUtils.clamp(spread(3, curl) * 1.8, 0.35, 0.72),
  };
});
// 도희 탭의 속도를 기준으로, 뒤의 친구 탭은 한 단계씩 빨라져요.
const friendWheelSpeeds = [0.035, 0.04, 0.045, 0.05, 0.055];
let activeFriend = 0;
let challengeModeActive = false;
const challengeStart = { radius: 0.52, height: 0.56 };
const friendStates = friendNames.map(() => ({
  clayRadius: 0.72,
  targetRadius: 0.72,
  clayHeight: 1.05,
  targetHeight: 1.05,
  centeringCycles: 0,
  cylinderPullCount: 0,
  centeringSmoothness: 0,
  handPoseRoughness: 0,
  clayHasDropped: false,
}));
let recordsByFriend = loadRecords();
const scoreFeedStoreKey = "wheel-clay-score-feed-v1";
let scoreFeed = loadScoreFeed();
let sharedScoreFeed = [];
let sharedScoreClient = null;
let pendingSharedScores = [];
const feedSyncStatusEl = document.querySelector("#feed-sync-status");
let handPose;
let faceLandmarker = null;
let lastFaceInference = 0;
let mouthIsOpen = false;
let lastMouthCapture = 0;
let faceInferenceBusy = false;
let clayHasDropped = false;
let clayDropVelocity = 0;
let swipeTrack = null;
let swipeCooldownUntil = 0;
let sliceFeedbackUntil = 0;
let hands = [];
let rawHandCount = 0;
let lastDetectionTime = 0;
let active = false;
let previousPalmY = null;
let previousInnerPalmY = null;
let previousOuterPalmY = null;
let innerHandAnchorX = null;
let palmCenterFilters = [];
let pullHandsOutOfSync = false;
let handsPaused = false;
let awaitingRegrasp = false;
let handsMissingSince = null;
let stillPoseSince = null;
let stillPoseReference = null;
let cylinderWidthLockUntil = 0;
let cylinderGapFiltered = null;
let liftAmount = 0;
let coningDirection = 0;
let raiseStrokeDistance = 0;
let lowerStrokeDistance = 0;
let centeringCycles = 0;
let cylinderPullCount = 0;
let pullHeightThisStroke = 0;
let centeringSmoothness = 0;
let handPoseRoughness = 0;
let clayRadius = 0.72;
let targetRadius = 0.72;
let clayHeight = 1.05;
let targetHeight = 1.05;
let handFeatures = [];
let wheelAngle = 0;
let phase = "ready";

const scene = new THREE.Scene();
const camera3d = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera3d.position.set(0, 2.8, 8.2);
camera3d.lookAt(0, 1.55, 0);
const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.querySelector("#three").appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffecd9, 0x312921, 2.1));
const keyLight = new THREE.DirectionalLight(0xffe1c4, 3.2);
keyLight.position.set(-3, 5, 4);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0xffc69b, 28, 12);
rimLight.position.set(3, 2.5, -2);
scene.add(rimLight);

const wheel = new THREE.Mesh(
  new THREE.CylinderGeometry(1.42, 1.42, 0.12, 96),
  new THREE.MeshStandardMaterial({
    color: friendColors[0],
    metalness: 0.58,
    roughness: 0.32,
  }),
);
wheel.position.set(-0.9, 0.13, 0);
wheel.material.transparent = true;
wheel.material.opacity = 0.58;
wheel.material.depthWrite = false;
scene.add(wheel);

const clayGeometry = new THREE.BufferGeometry();
// A revolved cross-section with an outer wall, lip, inner wall, and floor.
const rings = 96;
const sides = 96;
const outerRows = 40;
const innerRows = 40;
const floorRows = rings - outerRows - innerRows;
const positions = new Float32Array((rings + 1) * (sides + 1) * 3);
const indices = [];
for (let row = 0; row < rings; row++) {
  for (let col = 0; col < sides; col++) {
    const a = row * (sides + 1) + col;
    const b = a + sides + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
}
clayGeometry.setIndex(indices);
clayGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
const clayMaterial = new THREE.MeshPhysicalMaterial({
  // Muted, earthy stoneware brown with a soft damp sheen (not a glazed look).
  color: 0x94745f,
  roughness: 0.48,
  metalness: 0,
  clearcoat: 0.12,
  clearcoatRoughness: 0.58,
  side: THREE.DoubleSide,
  transparent: false,
  opacity: 1,
  depthWrite: true,
});
const clay = new THREE.Mesh(clayGeometry, clayMaterial);
clay.position.set(-0.9, 0.11, 0);
clay.scale.set(1.18, 1.12, 1.18);
// Vertices are generated at runtime; prevent the initial empty bounds from culling the clay.
clay.frustumCulled = false;
clay.visible = false;
scene.add(clay);

function resize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h);
  camera3d.aspect = w / h;
  camera3d.updateProjectionMatrix();
  overlay.width = Math.round(w * Math.min(devicePixelRatio || 1, 2));
  overlay.height = Math.round(h * Math.min(devicePixelRatio || 1, 2));
  overlay.style.width = `${w}px`;
  overlay.style.height = `${h}px`;
  ctx.setTransform(overlay.width / w, 0, 0, overlay.height / h, 0, 0);
}
addEventListener("resize", resize);
resize();

function cylinderRadiusAt(v) {
  // Slightly compressed foot, nearly straight walls, and a softened rim.
  if (v < 0.08) {
    const t = THREE.MathUtils.clamp(v / 0.08, 0, 1);
    return THREE.MathUtils.lerp(0.72, 1, t * t * (3 - 2 * t));
  }
  if (v > 0.94) {
    const t = THREE.MathUtils.clamp((v - 0.94) / 0.06, 0, 1);
    return THREE.MathUtils.lerp(1, 0.97, t * t * (3 - 2 * t));
  }
  return 1;
}

function getChallengeScore() {
  if (!clayHasDropped) return 0;
  // Grade the actual outside wall rings. Pot size and height are unrestricted;
  // technique and repeated pulls still contribute to the final score.
  const positions = clayGeometry.attributes.position.array;
  const ringMeans = [];
  let radialVariationTotal = 0;
  let sampledRings = 0;
  const firstRow = Math.ceil(outerRows * 0.16);
  const lastRow = Math.floor(outerRows * 0.84);

  for (let row = firstRow; row <= lastRow; row++) {
    let sum = 0;
    const radii = [];
    for (let col = 0; col < sides; col++) {
      const vertex = (row * (sides + 1) + col) * 3;
      const radius = Math.hypot(positions[vertex], positions[vertex + 2]);
      radii.push(radius);
      sum += radius;
    }
    const mean = sum / radii.length;
    if (!Number.isFinite(mean) || mean < 0.001) continue;
    const variance =
      radii.reduce((total, radius) => total + (radius - mean) ** 2, 0) /
      radii.length;
    radialVariationTotal += Math.sqrt(variance) / mean;
    ringMeans.push(mean);
    sampledRings++;
  }

  if (sampledRings < 3) return 0;
  const meanRadius =
    ringMeans.reduce((total, radius) => total + radius, 0) / ringMeans.length;
  const verticalVariance =
    ringMeans.reduce((total, radius) => total + (radius - meanRadius) ** 2, 0) /
    ringMeans.length;
  const verticalVariation = Math.sqrt(verticalVariance) / meanRadius;
  const aroundWallVariation = radialVariationTotal / sampledRings;

  // Small tracking ripples are acceptable; a round, upright wall earns full form credit.
  const roundness = THREE.MathUtils.clamp(
    1 - Math.max(0, aroundWallVariation - 0.035) / 0.18,
    0,
    1,
  );
  const uprightness = THREE.MathUtils.clamp(
    1 - Math.max(0, verticalVariation - 0.12) / 0.32,
    0,
    1,
  );
  const formQuality = Math.min(roundness, uprightness);
  const handQuality =
    THREE.MathUtils.clamp(
      1 - Math.max(0, handPoseRoughness - 0.15) / 0.55,
      0,
      1,
    ) * (pullHandsOutOfSync ? 0.55 : 1);
  const repetitionQuality = THREE.MathUtils.clamp(cylinderPullCount / 12, 0, 1);
  const repetitionFactor = 0.45 + repetitionQuality * 0.55;
  return Math.round(formQuality * handQuality * repetitionFactor * 100);
}

function updateChallengeUI() {
  if (!challengeModeActive) return;
  const score = getChallengeScore();
  const scoreText = String(score);
  if (challengeScoreEl.textContent !== scoreText)
    challengeScoreEl.textContent = scoreText;
  let feedback;
  if (!clayHasDropped) {
    feedback = "낮은 흙을 올린 뒤, 한 손은 구멍 안으로 넣어 벽을 받쳐요.";
  } else if (score === 100) {
    feedback = "둥근 원통, 안정된 손 자세, 반복 끌어올리기를 모두 해냈어요. 100점!";
  } else if (pullHandsOutOfSync) {
    feedback = "두 손을 같은 높이에서 함께 올려 원통 벽을 받쳐요.";
  } else if (cylinderPullCount < 12) {
    feedback = `크기와 높이는 자유예요. 둥근 벽을 유지하며 나눠 끌어올려요 · ${cylinderPullCount}/12회`;
  } else {
    feedback = "손 자세를 안정시키고 원통 벽의 둥근 단면과 수직을 다듬어요.";
  }
  if (challengeFeedbackEl.textContent !== feedback)
    challengeFeedbackEl.textContent = feedback;
}

function setChallengeMode(enabled) {
  cylinderGapFiltered = null;
  previousPalmY = null;
  previousInnerPalmY = null;
  previousOuterPalmY = null;
  innerHandAnchorX = null;
  palmCenterFilters = [];
  pullHandsOutOfSync = false;
  if (!enabled && challengeModeActive && awaitingRegrasp) {
    awaitingRegrasp = false;
    previousPalmY = null;
  }
  challengeModeActive = enabled;
  stageElement.classList.toggle("challenge-mode", enabled);
  challengeCard.hidden = !enabled;
  centeringModeTab.classList.toggle("active", !enabled);
  challengeModeTab.classList.toggle("active", enabled);
  centeringModeTab.setAttribute("aria-pressed", String(!enabled));
  challengeModeTab.setAttribute("aria-pressed", String(enabled));
  if (enabled) {
    if (!clayHasDropped) {
      pullHeightThisStroke = 0;
      cylinderPullCount = 0;
      clayRadius = targetRadius = challengeStart.radius;
      clayHeight = targetHeight = challengeStart.height;
      clayHasDropped = true;
      clay.visible = true;
      clay.position.y = 0.11;
      clayDropVelocity = 0;
      saveFriendState();
    }
    setCoach(
      "다음 단계 · 원통 만들기",
      clayHasDropped ? "양손을 원통 양옆에 두고 벽을 받쳐요" : "낮은 흙에서 원통 벽을 조금씩 올려요",
      "두 손으로 원통 벽을 양쪽에서 받치고 같은 속도로 천천히 올려요.",
    );
    updateChallengeUI();
  } else {
    setCoach(
      "중심잡기",
      "양손으로 흙을 감싸고 천천히 올렸다가 내려보세요",
      "기존 중심잡기 연습으로 돌아왔어요.",
    );
  }
}

function updateClay() {
  // Never let a transient bad tracking value poison the dynamic vertex buffer.
  if (!Number.isFinite(clayRadius)) clayRadius = 0.72;
  if (!Number.isFinite(targetRadius)) targetRadius = 0.72;
  if (!Number.isFinite(clayHeight)) clayHeight = 1.05;
  if (!Number.isFinite(targetHeight)) targetHeight = 1.05;
  if (!Number.isFinite(liftAmount)) liftAmount = 0;
  clayRadius = THREE.MathUtils.clamp(clayRadius, 0.4, 1.1);
  clayHeight = THREE.MathUtils.clamp(
    clayHeight,
    challengeModeActive ? challengeStart.height : 0.82,
    3.0,
  );
  liftAmount = THREE.MathUtils.clamp(liftAmount, 0, 1);
  const attr = clayGeometry.attributes.position;
  const t = performance.now() * 0.001;
  const baseY = 0.08;
  // Centering finishes as a smooth, symmetrical, closed mound (no opening).
  // The ideal profile is blended in only as the score approaches 100, so the
  // user's hands still shape the clay throughout practice.
  // Blend the ideal centered shape gradually across a broad score range,
  // avoiding a visible last-second snap when the score reaches 100.
  const scoreProgress = THREE.MathUtils.clamp(
    (getPracticeScore() - 42) / 58,
    0,
    1,
  );
  const perfectCentering =
    scoreProgress * scoreProgress * (3 - 2 * scoreProgress);
  const taper = THREE.MathUtils.mapLinear(clayHeight, 0.55, 2.4, 0.72, 0.36);
  const challengeFinish = challengeModeActive
    ? 0.82 + getChallengeScore() / 100 * 0.18
    : 0;
  const polish = challengeModeActive ? challengeFinish : perfectCentering;
  const pullThinning = challengeModeActive
    ? THREE.MathUtils.clamp(cylinderPullCount / 6, 0, 1) * 0.015
    : 0;
  const wallThicknessAt = (v) =>
    THREE.MathUtils.clamp(
      clayRadius * (0.085 - pullThinning) * (1 - 0.1 * v),
      0.035,
      0.09,
    );
  const outerRadiusAt = (v) => {
    const handShapedProfile = Math.pow(Math.max(0, 1 - v * v), taper);
    // A rounded, centered dome is the characteristic finished centering form.
    const centeredProfile = 0.96 * Math.sqrt(Math.max(0, 1 - v * v));
    const profile = challengeModeActive
      ? THREE.MathUtils.lerp(
          handShapedProfile,
          cylinderRadiusAt(v),
          challengeFinish,
        )
      : THREE.MathUtils.lerp(handShapedProfile, centeredProfile, perfectCentering);
    let pressure = 0;
    if (perfectCentering < 1) {
      for (const hand of handFeatures) {
        for (const finger of hand.fingers) {
          pressure +=
            finger.pressure *
            Math.exp(-0.5 * Math.pow((v - finger.height) / 0.14, 2));
        }
      }
    }
    const indentation = Math.min(0.07, pressure * 0.028) * (1 - polish);
    return Math.max(0.012, clayRadius * profile - indentation);
  };
  for (let row = 0; row <= rings; row++) {
    let v;
    let radius;
    let y;
    if (row <= outerRows) {
      // Outside wall rises from the foot to the lip.
      v = row / outerRows;
      radius = outerRadiusAt(v);
      y = baseY + v * clayHeight;
    } else if (row <= outerRows + innerRows) {
      // Connect the outer wall to an open mouth and the inner wall.
      const innerStep = row - outerRows - 1;
      const innerT = innerStep / (innerRows - 1);
      v = 1 - innerT;
      radius = Math.max(0.018, outerRadiusAt(v) - wallThicknessAt(v));
      const floorThickness = Math.min(0.12, clayHeight * 0.22);
      y = baseY + clayHeight - innerT * (clayHeight - floorThickness);
    } else {
      // Close the inside floor while leaving the cylinder mouth open.
      const floorT =
        (row - outerRows - innerRows) / Math.max(1, floorRows);
      v = 0;
      const floorThickness = Math.min(0.12, clayHeight * 0.22);
      const innerBaseRadius = Math.max(
        0.018,
        outerRadiusAt(0) - wallThicknessAt(0),
      );
      radius = THREE.MathUtils.lerp(innerBaseRadius, 0.012, floorT);
      y = baseY + floorThickness;
    }
    for (let col = 0; col <= sides; col++) {
      const u = col / sides;
      const angle = u * Math.PI * 2;
      // Fine, shallow concentric throwing lines. They remain faint even when centered.
      const ridgeAmplitude = THREE.MathUtils.lerp(0.0034, 0.0009, polish);
      const ridgeEnvelope = Math.sin(Math.PI * v);
      const softRidge =
        1 + ridgeAmplitude * ridgeEnvelope * (Math.sin(v * 54) + 0.24 * Math.sin(v * 96));
      // The final score removes wobble completely, leaving the centered mound steady.
      const roughness =
        THREE.MathUtils.clamp(
          1 - centeringSmoothness + handPoseRoughness,
          0,
          1,
        ) *
        (1 - polish);
      const wobble =
        roughness *
        (0.045 * Math.sin(angle + 0.4) +
          0.025 * Math.sin(angle * 3 - 0.6) +
          0.012 * Math.sin(angle * 5 + v * 4));
      const r = radius * softRidge * (1 + wobble);
      attr.setXYZ(
        row * (sides + 1) + col,
        Math.cos(angle) * r,
        y,
        Math.sin(angle) * r,
      );
    }
  }
  attr.needsUpdate = true;
  clayGeometry.computeVertexNormals();
  clayGeometry.computeBoundingSphere();
  clay.rotation.y = wheelAngle;
  wheel.rotation.y = wheelAngle;
}

function readAxis(point, axis) {
  const index = axis === "x" ? 0 : 1;
  const component = (value) =>
    Array.isArray(value) || ArrayBuffer.isView(value)
      ? value[index]
      : value?.[axis];
  const raw =
    component(point) ??
    component(point?.position) ??
    component(point?.coordinates) ??
    point?.[axis];
  const value = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(value) ? value : null;
}

function pointsFor(hand) {
  const candidates = [
    hand?.keypoints,
    hand?.landmarks,
    hand?.keypoints3D,
    hand?.hand?.keypoints,
    hand?.pose?.keypoints,
    hand?.result?.keypoints,
  ];
  for (const points of candidates) {
    if (Array.isArray(points) && points.length) return points;
    if (ArrayBuffer.isView(points) && points.length) return Array.from(points);
    if (points && typeof points === "object" && Object.keys(points).length)
      return Object.values(points);
  }
  return [];
}

function getKeypoint(hand, index, name) {
  const points = pointsFor(hand);
  const cleanName = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/[^a-z]/g, "");
  const byName = points.find(
    (point) => cleanName(point?.name ?? point?.part) === cleanName(name),
  );
  const camelName = name.replace(/_([a-z])/g, (_, letter) =>
    letter.toUpperCase(),
  );
  const named =
    hand?.[name] ??
    hand?.[camelName] ??
    hand?.[name.toUpperCase()] ??
    hand?.keypoints?.[name] ??
    hand?.landmarks?.[name];
  const indexed = Array.isArray(hand?.keypoints) ? hand.keypoints[index] : null;
  // ml5 exposes named landmark shortcuts (wrist, index_finger_mcp, etc.);
  // prefer them because some builds store the array points in a different shape.
  return (
    named ??
    byName ??
    indexed ??
    hand?.keypoints?.[index] ??
    hand?.landmarks?.[index] ??
    points[index] ??
    null
  );
}

function normalizedPoint(hand, point) {
  const px = readAxis(point, "x");
  const py = readAxis(point, "y");
  if (px === null || py === null) return null;
  const pts = pointsFor(hand);
  const maxX = Math.max(px, 0, ...pts.map((p) => readAxis(p, "x") ?? 0));
  const maxY = Math.max(py, 0, ...pts.map((p) => readAxis(p, "y") ?? 0));
  const x = px / (maxX <= 1.5 ? 1 : video.videoWidth);
  const y = py / (maxY <= 1.5 ? 1 : video.videoHeight);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

function palm(hand) {
  if (!hand) return null;
  // Prefer the same named fingertip shortcut used in the user's working sketch,
  // then average whatever valid palm landmarks this ml5 build exposes.
  const points = pointsFor(hand);
  const namedPalm = [
    hand.wrist,
    hand.index_finger_mcp,
    hand.middle_finger_mcp,
    hand.ring_finger_mcp,
    hand.pinky_finger_mcp,
  ]
    .map((point) => normalizedPoint(hand, point))
    .filter(Boolean);
  const arrayPalm = [0, 5, 9, 13, 17]
    .map((index) => normalizedPoint(hand, points[index]))
    .filter(Boolean);
  const usable =
    namedPalm.length >= 2
      ? namedPalm
      : arrayPalm.length
        ? arrayPalm
        : points.map((point) => normalizedPoint(hand, point)).filter(Boolean);
  if (usable.length) {
    return {
      x: usable.reduce((sum, point) => sum + point.x, 0) / usable.length,
      y: usable.reduce((sum, point) => sum + point.y, 0) / usable.length,
    };
  }
  const indexTip = normalizedPoint(hand, hand.index_finger_tip ?? points[8]);
  return indexTip;
}

function handShape(hand, center) {
  const landmark = (index, name) =>
    normalizedPoint(hand, getKeypoint(hand, index, name));
  const wrist = landmark(0, "wrist");
  const fingers = [
    {
      base: 5,
      tip: 8,
      baseName: "index_finger_mcp",
      tipName: "index_finger_tip",
    },
    {
      base: 9,
      tip: 12,
      baseName: "middle_finger_mcp",
      tipName: "middle_finger_tip",
    },
    {
      base: 13,
      tip: 16,
      baseName: "ring_finger_mcp",
      tipName: "ring_finger_tip",
    },
    {
      base: 17,
      tip: 20,
      baseName: "pinky_finger_mcp",
      tipName: "pinky_finger_tip",
    },
  ]
    .map((finger) => {
      const base = landmark(finger.base, finger.baseName);
      const tip = landmark(finger.tip, finger.tipName);
      if (!wrist || !base || !tip) return null;
      const pixelDistance = (a, b) =>
        Math.hypot(
          (a.x - b.x) * video.videoWidth,
          (a.y - b.y) * video.videoHeight,
        );
      const baseLength = pixelDistance(wrist, base);
      const reach = pixelDistance(wrist, tip);
      const ratio = baseLength > 0 ? reach / baseLength : 2.4;
      const curl = THREE.MathUtils.clamp((2.35 - ratio) / 1.1, 0, 1);
      const height = THREE.MathUtils.clamp((0.92 - tip.y) / 0.62, 0, 1);
      return { curl, height, pressure: 0.12 + curl * 0.88 };
    })
    .filter(Boolean);

  const thumb = landmark(4, "thumb_tip");
  const index = landmark(8, "index_finger_tip");
  const indexBase = landmark(5, "index_finger_mcp");
  const pinkyBase = landmark(17, "pinky_finger_mcp");
  let pinch = 0;
  let palmWidth = 0;
  let pinchHeight = THREE.MathUtils.clamp((0.92 - center.y) / 0.62, 0, 1);
  const pixelDistance = (a, b) =>
    Math.hypot(
      (a.x - b.x) * video.videoWidth,
      (a.y - b.y) * video.videoHeight,
    );
  if (indexBase && pinkyBase) {
    palmWidth = pixelDistance(indexBase, pinkyBase);
  }
  if (thumb && index && palmWidth > 0) {
    const closeness =
      1 -
      THREE.MathUtils.clamp(
        pixelDistance(thumb, index) / (palmWidth * 1.4),
        0,
        1,
      );
    pinch = THREE.MathUtils.clamp((closeness - 0.58) / 0.42, 0, 1);
    pinchHeight = (thumb.y + index.y) / 2;
    pinchHeight = THREE.MathUtils.clamp((0.92 - pinchHeight) / 0.62, 0, 1);
  }
  return { fingers, pinch, pinchHeight, palmWidth, centerX: center.x, centerY: center.y };
}

function setCoach(step, message, detail) {
  stepEl.textContent = step;
  messageEl.textContent = message;
  const detailParts = detail ? [detail] : [];
  detailParts.push(`표면 정돈 ${Math.round(centeringSmoothness * 100)}%`);
  if (!challengeModeActive && clayHasDropped) {
    detailParts.push(`중심잡기 점수 ${getPracticeScore()}점`);
  }
  if (lastDetectionTime > 0) {
    detailParts.push(`손 모양 오차 ${Math.round(Math.min(handPoseRoughness, 0.3) * 100)}%`);
  }
  if (clayHasDropped && !handsPaused && !awaitingRegrasp && stillPoseSince !== null) {
    const remaining = Math.max(
      1,
      Math.ceil((3000 - (performance.now() - stillPoseSince)) / 1000),
    );
    detailParts.push(`일시정지까지 ${remaining}초`);
  }
  detailEl.textContent = detailParts.join(" · ");
}

const recordStoreKey = "wheel-clay-mouth-records-v1";
let lastFaceVideoTime = -1;

function loadRecords() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("wheel-clay-mouth-records-v1") || "null",
    );
    return Array.isArray(saved) && saved.length === 5
      ? saved.map((list) => (Array.isArray(list) ? list : []))
      : [[], [], [], [], []];
  } catch {
    return [[], [], [], [], []];
  }
}

function persistRecords() {
  try {
    localStorage.setItem(recordStoreKey, JSON.stringify(recordsByFriend));
  } catch {
    mouthStatusEl.textContent =
      "저장 공간이 부족해요. 오래된 사진을 정리해 주세요.";
  }
}

function loadScoreFeed() {
  try {
    const saved = JSON.parse(localStorage.getItem(scoreFeedStoreKey) || "null");
    if (Array.isArray(saved)) {
      return saved
        .filter(
          (item) =>
            Number.isInteger(item.friend) &&
            item.friend >= 0 &&
            item.friend < friendNames.length &&
            Number.isFinite(Number(item.score)),
        )
        .map((item) => ({
          ...item,
          stage: item.stage === "cylinder" || item.stage === "centering"
            ? item.stage
            : "legacy",
        }))
        .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
        .slice(0, 16);
    }
  } catch {
    // Recover old records below if the activity feed storage is unavailable.
  }
  return recordsByFriend
    .flatMap((records, friend) =>
      records.map((record) => ({
        friend,
        score: Number(record.score) || 0,
        time: record.time || "기록",
        timestamp: Number(record.timestamp) || 0,
        stage: record.stage === "cylinder" || record.stage === "centering"
          ? record.stage
          : "legacy",
      })),
    )
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, 16);
}

function persistScoreFeed() {
  try {
    localStorage.setItem(scoreFeedStoreKey, JSON.stringify(scoreFeed));
  } catch {
    // Keep the live feed working for this page even if storage is full.
  }
}

function renderScoreFeed() {
  scoreFeedListEl.replaceChildren();
  const uniqueEntries = new Map();
  [...scoreFeed, ...sharedScoreFeed].forEach((entry) => {
    const key = `${entry.friend}|${entry.timestamp}|${entry.stage}|${entry.score}`;
    uniqueEntries.set(key, entry);
  });
  const visibleEntries = [...uniqueEntries.values()]
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, 16);
  if (!visibleEntries.length) {
    const empty = document.createElement("p");
    empty.className = "score-feed-empty";
    empty.textContent = "친구들이 흙을 기록하면 점수가 여기에 떠요.";
    scoreFeedListEl.appendChild(empty);
    return;
  }
  visibleEntries.forEach((entry) => {
    const row = document.createElement("div");
    row.className = "score-feed-entry";
    const stage = document.createElement("span");
    stage.className = `score-feed-stage ${entry.stage || "legacy"}`;
    stage.textContent = entry.stage === "cylinder"
      ? "원통 만들기"
      : entry.stage === "centering"
        ? "중심잡기"
        : "이전 기록";
    const message = document.createElement("strong");
    message.textContent = `${friendNames[entry.friend]} ${entry.score}점 기록!`;
    const time = document.createElement("time");
    const timestamp = Number(entry.timestamp);
    if (Number.isFinite(timestamp) && timestamp > 0) {
      const date = new Date(timestamp);
      time.dateTime = date.toISOString();
      time.textContent = `${new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Seoul",
        month: "numeric",
        day: "2-digit",
      }).format(date)} ${entry.time || ""}`;
    } else {
      time.textContent = entry.time || "";
    }
    row.append(stage, message, time);
    scoreFeedListEl.appendChild(row);
  });
}

window.addEventListener("storage", (event) => {
  if (event.key === scoreFeedStoreKey) {
    try {
      const updated = JSON.parse(event.newValue || "[]");
      if (Array.isArray(updated)) {
        scoreFeed = updated.slice(0, 16);
        renderScoreFeed();
      }
    } catch {
      // Ignore malformed updates from another tab.
    }
  }
  if (event.key === recordStoreKey) {
    recordsByFriend = loadRecords();
    renderRecords();
  }
});

function renderRecords() {
  const records = recordsByFriend[activeFriend] || [];
  recordListEl.replaceChildren();
  if (!records.length) {
    const empty = document.createElement("p");
    empty.className = "empty-records";
    empty.textContent =
      "아직 저장한 흙 사진이 없어요. 입을 벌리면 현재 흙만 기록돼요.";
    recordListEl.appendChild(empty);
    return;
  }
  records.forEach((record, recordIndex) => {
    const card = document.createElement("figure");
    card.className = "record-card";
    const image = document.createElement("img");
    image.src = record.image;
    image.alt = `${friendNames[activeFriend]} 흙 모양 기록 · ${record.score ?? "점수 없음"}점`;
    const caption = document.createElement("figcaption");
    const stageLabel = record.stage === "cylinder"
      ? "원통"
      : record.stage === "centering"
        ? "중심잡기"
        : "기존";
    caption.textContent = `${stageLabel} · ${record.score ?? "—"}점 · ${record.time}`;
    caption.title = record.time;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "record-delete";
    removeButton.textContent = "×";
    removeButton.setAttribute(
      "aria-label",
      `${friendNames[activeFriend]} 사진 삭제`,
    );
    removeButton.title = "이 사진 삭제";
    removeButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      recordsByFriend[activeFriend].splice(recordIndex, 1);
      persistRecords();
      renderRecords();
    });
    card.append(image, caption, removeButton);
    recordListEl.appendChild(card);
  });
}

function saveFriendState() {
  friendStates[activeFriend] = {
    clayRadius,
    targetRadius,
    clayHeight,
    targetHeight,
    centeringCycles,
    cylinderPullCount,
    centeringSmoothness,
    handPoseRoughness,
    clayHasDropped,
  };
}

function selectFriend(index) {
  if (index === activeFriend || index < 0 || index >= friendNames.length)
    return;
  saveFriendState();
  activeFriend = index;
  const state = friendStates[index];
  clayRadius = state.clayRadius;
  targetRadius = state.targetRadius;
  clayHeight = state.clayHeight;
  targetHeight = state.targetHeight;
  centeringCycles = state.centeringCycles;
  cylinderPullCount = state.cylinderPullCount || 0;
  pullHeightThisStroke = 0;
  centeringSmoothness = state.centeringSmoothness;
  handPoseRoughness = THREE.MathUtils.clamp(state.handPoseRoughness || 0, 0, 0.3);
  clayHasDropped = state.clayHasDropped;
  clay.visible = clayHasDropped;
  if (challengeModeActive && !clayHasDropped) {
    pullHeightThisStroke = 0;
    cylinderPullCount = 0;
    clayRadius = targetRadius = challengeStart.radius;
    clayHeight = targetHeight = challengeStart.height;
    clayHasDropped = true;
    clay.visible = true;
    saveFriendState();
  }
  clay.position.y = 0.11;
  clayDropVelocity = 0;
  previousPalmY = null;
  previousInnerPalmY = null;
  previousOuterPalmY = null;
  innerHandAnchorX = null;
  palmCenterFilters = [];
  cylinderGapFiltered = null;
  pullHandsOutOfSync = false;
  handsPaused = false;
  awaitingRegrasp = false;
  handsMissingSince = null;
  stillPoseSince = null;
  stillPoseReference = null;
  coningDirection = 0;
  raiseStrokeDistance = 0;
  lowerStrokeDistance = 0;
  stageElement.style.setProperty("--accent", friendColors[index]);
  wheel.material.color.set(friendColors[index]);
  document.querySelectorAll(".friend-tab").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.friend) === index);
  });
  galleryTitleEl.textContent = `흙 기록 · ${friendNames[index]}`;
  mouthStatusEl.textContent = faceLandmarker
    ? "입을 벌리면 흙 모양을 저장해요"
    : "입 인식 모델 준비 중";
  renderRecords();
  setCoach(
    "중심잡기",
    `${friendNames[index]} 연습 탭`,
    "양손으로 흙을 감싸고 천천히 올렸다가 내려보세요.",
  );
}

function askForProfilePassword(index, fromWelcome) {
  if (index < 0 || index >= friendNames.length) return;
  pendingProfileIndex = index;
  passwordPromptFromWelcome = fromWelcome;
  welcomeScreenEl.hidden = false;
  welcomeHomeEl.hidden = true;
  profileSelectViewEl.hidden = true;
  passwordViewEl.hidden = false;
  passwordTitleEl.textContent = `${friendNames[index]} 프로필 암호`;
  passwordInputEl.value = "";
  passwordErrorEl.textContent = "";
  requestAnimationFrame(() => passwordInputEl.focus());
}

function normalizePasscode(value) {
  const leadingJamo = [
    "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ",
    "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
  ];
  const vowels = [
    "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ",
    "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
  ];
  const trailingJamo = [
    "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ",
    "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ",
    "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
  ];
  return Array.from(value.normalize("NFKD"), (character) => {
    const code = character.codePointAt(0);
    if (code >= 0x1100 && code <= 0x1112) return leadingJamo[code - 0x1100];
    if (code >= 0x1161 && code <= 0x1175) return vowels[code - 0x1161];
    if (code >= 0x11a8 && code <= 0x11c2) return trailingJamo[code - 0x11a7];
    return character;
  })
    .join("")
    .replace(/\s+/g, "");
}

passwordFormEl.addEventListener("submit", (event) => {
  event.preventDefault();
  if (pendingProfileIndex === null) return;
  const entered = normalizePasscode(passwordInputEl.value);
  const selectedIndex = pendingProfileIndex;
  const accepted = [
    friendPasscodes[selectedIndex],
    friendPasscodeJamo[selectedIndex],
  ].some((passcode) => normalizePasscode(passcode) === entered);
  if (!accepted) {
    passwordErrorEl.textContent = "암호가 맞지 않아요. 다시 입력해 주세요.";
    passwordInputEl.select();
    return;
  }
  pendingProfileIndex = null;
  passwordViewEl.hidden = true;
  selectFriend(selectedIndex);
  welcomeScreenEl.hidden = true;
  document.querySelectorAll(".friend-tab").forEach((tab) => {
    tab.setAttribute(
      "aria-current",
      Number(tab.dataset.friend) === selectedIndex ? "page" : "false",
    );
  });
});

passwordInputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    passwordFormEl.requestSubmit();
  }
});

document.querySelector("#password-cancel").addEventListener("click", () => {
  pendingProfileIndex = null;
  passwordViewEl.hidden = true;
  passwordInputEl.value = "";
  if (passwordPromptFromWelcome) {
    profileSelectViewEl.hidden = false;
  } else {
    welcomeScreenEl.hidden = true;
  }
});

document.querySelectorAll(".friend-tab").forEach((button) => {
  button.addEventListener("click", () =>
    askForProfilePassword(Number(button.dataset.friend), false),
  );
});

centeringModeTab.addEventListener("click", () => setChallengeMode(false));
challengeModeTab.addEventListener("click", () => setChallengeMode(true));
document.querySelector("#challenge-save").addEventListener("click", recordClaySnapshot);

document.querySelector("#welcome-start").addEventListener("click", () => {
  welcomeHomeEl.hidden = true;
  profileSelectViewEl.hidden = false;
});
document.querySelector("#profile-back").addEventListener("click", () => {
  profileSelectViewEl.hidden = true;
  welcomeHomeEl.hidden = false;
});
document.querySelectorAll(".profile-card").forEach((button) => {
  button.addEventListener("click", () => {
    askForProfilePassword(Number(button.dataset.profile), true);
  });
});
stageElement.style.setProperty("--accent", friendColors[0]);
renderRecords();
renderScoreFeed();
if (scoreFeed.length) persistScoreFeed();

connectSharedScoreFeed({
  onEntries(entries) {
    sharedScoreFeed = entries;
    renderScoreFeed();
  },
  onStatus(message, state) {
    feedSyncStatusEl.textContent = message;
    feedSyncStatusEl.classList.remove("pending", "connected", "error");
    feedSyncStatusEl.classList.add(state);
  },
})
  .then((client) => {
    sharedScoreClient = client;
    if (sharedScoreClient && pendingSharedScores.length) {
      const queued = pendingSharedScores.splice(0);
      queued.forEach((entry) => publishSharedScore(entry));
    }
  })
  .catch((error) => {
    console.error("친구 기록 공유 연결 실패:", error);
    feedSyncStatusEl.textContent = "연결 오류 · 설정 확인";
    feedSyncStatusEl.classList.remove("pending", "connected");
    feedSyncStatusEl.classList.add("error");
  });

function publishSharedScore(entry) {
  if (!sharedScoreClient) {
    if (isFirebaseConfigured()) pendingSharedScores.push(entry);
    return;
  }
  sharedScoreClient.publish(entry).catch((error) => {
    console.error("친구 점수 저장 실패:", error);
    feedSyncStatusEl.textContent = "저장 실패 · 권한 확인";
    feedSyncStatusEl.classList.remove("pending", "connected");
    feedSyncStatusEl.classList.add("error");
  });
}

async function loadFaceLandmarker() {
  const { FaceLandmarker, FilesetResolver } =
    await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm");
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm",
  );
  return FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "CPU",
    },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: true,
  });
}

function captureClayOnly(score) {
  const source = renderer.domElement;
  const side = Math.floor(Math.min(source.width * 0.52, source.height * 0.84));
  if (side < 32) return null;
  const center = new THREE.Vector3(
    clay.position.x,
    clay.position.y + (0.08 + clayHeight * 0.54) * clay.scale.y,
    clay.position.z,
  ).project(camera3d);
  const centerX = (center.x * 0.5 + 0.5) * source.width;
  const centerY = (-center.y * 0.5 + 0.5) * source.height;
  const sx = Math.max(
    0,
    Math.min(source.width - side, Math.round(centerX - side / 2)),
  );
  const sy = Math.max(
    0,
    Math.min(source.height - side, Math.round(centerY - side / 2)),
  );
  const thumbnail = document.createElement("canvas");
  thumbnail.width = 360;
  thumbnail.height = 360;
  const thumbnailContext = thumbnail.getContext("2d");
  try {
    wheel.visible = false;
    renderer.render(scene, camera3d);
    thumbnailContext.drawImage(
      source,
      sx,
      sy,
      side,
      side,
      0,
      0,
      thumbnail.width,
      thumbnail.height,
    );
    // Add the score to the saved image while leaving the wheel out of the crop.
    thumbnailContext.fillStyle = "rgba(18, 15, 13, 0.82)";
    thumbnailContext.beginPath();
    thumbnailContext.roundRect(246, 14, 100, 42, 20);
    thumbnailContext.fill();
    thumbnailContext.fillStyle = friendColors[activeFriend];
    thumbnailContext.font = "700 20px system-ui, sans-serif";
    thumbnailContext.textAlign = "center";
    thumbnailContext.textBaseline = "middle";
    thumbnailContext.fillText(`${score}점`, 296, 35);
    wheel.visible = true;
    renderer.render(scene, camera3d);
    return thumbnail.toDataURL("image/png");
  } catch (error) {
    wheel.visible = true;
    console.error("흙 사진 저장 실패:", error);
    return null;
  }
}

function getPracticeScore() {
  const cycleProgress = THREE.MathUtils.clamp(centeringCycles / 10, 0, 1);
  const postureQuality = 1 - THREE.MathUtils.clamp(handPoseRoughness, 0, 1);
  const completedProgress = cycleProgress * postureQuality;
  return THREE.MathUtils.clamp(Math.round(30 + completedProgress * 70), 0, 100);
}

function recordClaySnapshot() {
  if (!clayHasDropped || !clay.visible) {
    mouthStatusEl.textContent =
      "양손을 보여주고 올렸다 내려 흙을 만든 뒤 기록할 수 있어요.";
    return;
  }
  const score = challengeModeActive ? getChallengeScore() : getPracticeScore();
  const image = captureClayOnly(score);
  if (!image) {
    mouthStatusEl.textContent =
      "흙 사진을 만들지 못했어요. 다시 시도해 주세요.";
    return;
  }
  const time = new Date().toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const timestamp = Date.now();
  const stage = challengeModeActive ? "cylinder" : "centering";
  recordsByFriend[activeFriend].unshift({ image, time, score, timestamp, stage });
  recordsByFriend[activeFriend] = recordsByFriend[activeFriend].slice(0, 10);
  scoreFeed.unshift({ friend: activeFriend, score, time, timestamp, stage });
  scoreFeed = scoreFeed.slice(0, 16);
  const sharedEntry = { friend: activeFriend, score, time, timestamp, stage };
  persistRecords();
  persistScoreFeed();
  renderRecords();
  renderScoreFeed();
  publishSharedScore(sharedEntry);
  mouthStatusEl.textContent = `${friendNames[activeFriend]} 흙 모양을 ${score}점으로 저장했어요`;
}

let wireCutStartedAt = 0;
let wireCutActive = false;
const wireMaterial = new THREE.MeshStandardMaterial({
  color: 0xd8d0c4,
  metalness: 0.72,
  roughness: 0.24,
});
const wireGroup = new THREE.Group();
const wireLine = new THREE.Mesh(
  new THREE.CylinderGeometry(0.012, 0.012, 2.75, 8),
  wireMaterial,
);
wireLine.rotation.z = Math.PI / 2;
wireLine.position.set(-0.9, 0.25, 0);
wireGroup.add(wireLine);
// Short grips at both ends make the taut cutting wire readable as a tool.
for (const side of [-1, 1]) {
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a4638, roughness: 0.7 }),
  );
  grip.rotation.z = Math.PI / 2;
  grip.position.set(-0.9 + side * 1.53, 0.25, 0);
  wireGroup.add(grip);
}
wireGroup.visible = false;
scene.add(wireGroup);

function finishWireCut() {
  clayHasDropped = false;
  clay.visible = false;
  clay.position.y = 0.11;
  clayDropVelocity = 0;
  clayRadius = targetRadius = challengeModeActive ? challengeStart.radius : 0.72;
  clayHeight = targetHeight = challengeModeActive ? challengeStart.height : 1.05;
  liftAmount = 0;
  previousPalmY = null;
  previousInnerPalmY = null;
  previousOuterPalmY = null;
  innerHandAnchorX = null;
  palmCenterFilters = [];
  pullHandsOutOfSync = false;
  coningDirection = 0;
  raiseStrokeDistance = 0;
  lowerStrokeDistance = 0;
  centeringCycles = 0;
  cylinderPullCount = 0;
  pullHeightThisStroke = 0;
  centeringSmoothness = 0;
  handPoseRoughness = 0;
  saveFriendState();
  wireCutActive = false;
  wireGroup.visible = false;
  sliceFeedbackUntil = performance.now() + 1700;
  setCoach(
    "줄칼로 자르기",
    "줄칼이 흙 밑을 지나갔어요",
    "새 흙을 만들려면 양손을 함께 올렸다가 내려주세요.",
  );
}

function startWireCut() {
  if (!active || !clayHasDropped || !clay.visible || wireCutActive) return;
  wireCutActive = true;
  wireCutStartedAt = performance.now();
  wireGroup.visible = true;
  wireGroup.position.z = -0.95;
  setCoach(
    "줄칼로 자르기",
    "줄칼을 흙 밑으로 통과시키는 중이에요",
    "물레판 가까이에서 팽팽한 줄이 흙을 가로질러 지나가요.",
  );
}

window.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.repeat) return;
  event.preventDefault();
  startWireCut();
});

function updateWireCut() {
  if (!wireCutActive) return;
  const progress = THREE.MathUtils.clamp(
    (performance.now() - wireCutStartedAt) / 1100,
    0,
    1,
  );
  // The taut wire travels from the far side of the spinning wheel toward the viewer.
  wireGroup.position.z = THREE.MathUtils.lerp(-0.95, 0.95, progress);
  wireGroup.rotation.y = Math.sin(progress * Math.PI) * 0.08;
  if (progress >= 1) finishWireCut();
}

function updateMouthTracking() {
  if (
    !faceLandmarker ||
    !active ||
    !video ||
    video.readyState < 2 ||
    faceInferenceBusy
  )
    return;
  const now = performance.now();
  if (now - lastFaceInference < 130 || video.currentTime === lastFaceVideoTime)
    return;
  lastFaceInference = now;
  lastFaceVideoTime = video.currentTime;
  faceInferenceBusy = true;
  try {
    const result = faceLandmarker.detectForVideo(video, now);
    const categories = result.faceBlendshapes?.[0]?.categories || [];
    const jawOpen =
      categories.find((item) => item.categoryName === "jawOpen")?.score || 0;
    if (!mouthIsOpen && jawOpen >= 0.48) {
      mouthIsOpen = true;
      if (now - lastMouthCapture > 900) {
        recordClaySnapshot();
        lastMouthCapture = now;
      }
    } else if (mouthIsOpen && jawOpen < 0.26) {
      mouthIsOpen = false;
      mouthStatusEl.textContent = "입을 벌리면 흙 모양을 저장해요";
    }
  } catch (error) {
    console.warn("입 벌림 인식 중 오류:", error);
  } finally {
    faceInferenceBusy = false;
  }
}

function startP5Camera() {
  return new Promise((resolve, reject) => {
    if (capture && video) {
      video.play().then(resolve).catch(reject);
      return;
    }
    if (!window.p5) {
      reject(new Error("p5.js를 불러오지 못했어요."));
      return;
    }
    const timeout = setTimeout(
      () => reject(new Error("카메라 시작 시간이 초과됐어요.")),
      15000,
    );
    try {
      p5Camera = new window.p5((p) => {
        p.setup = () => {
          p.noCanvas();
          capture = p.createCapture(p.VIDEO, () => {
            video = capture.elt;
            video.id = "camera";
            video.playsInline = true;
            video.muted = true;
            capture.parent(stageElement);
            stageElement.appendChild(video);
            video.style.display = "block";
            capture.size(640, 480);
            // Let the stylesheet set the reduced camera viewport size.
            video.style.removeProperty("width");
            video.style.removeProperty("height");

            const ready = async () => {
              try {
                await video.play();
                clearTimeout(timeout);
                resolve();
              } catch (error) {
                clearTimeout(timeout);
                reject(error);
              }
            };
            if (video.readyState >= 2) ready();
            else video.addEventListener("loadeddata", ready, { once: true });
          });
        };
      }, stageElement);
    } catch (error) {
      clearTimeout(timeout);
      reject(error);
    }
  });
}

function loadHandPoseModel() {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (model) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(model);
    };
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(
        error instanceof Error
          ? error
          : new Error(String(error || "모델 로드 실패")),
      );
    };
    const timer = setTimeout(
      () =>
        fail(
          new Error(
            "손 추적 모델 로드가 30초 넘게 걸렸어요. 페이지를 새로고침하고 다시 시작해 주세요.",
          ),
        ),
      30000,
    );
    try {
      const pending = ml5.handPose({ maxHands: 2 }, (model, error) => {
        if (error) fail(error);
        else if (model) finish(model);
      });
      if (pending && typeof pending.then === "function")
        pending.then(finish).catch(fail);
    } catch (error) {
      fail(error);
    }
  });
}

function coachHands() {
  const tracked = hands
    .map((hand) => ({ hand, center: palm(hand) }))
    .filter((item) => item.center)
    .map((item) => ({ ...item, shape: handShape(item.hand, item.center) }));
  if (challengeModeActive && tracked.length >= 2) {
    const ordered = tracked.slice(0, 2).sort((a, b) => a.center.x - b.center.x);
    ordered.forEach((item, index) => {
      const previous = palmCenterFilters[index];
      if (previous) {
        item.center = {
          x: THREE.MathUtils.lerp(previous.x, item.center.x, 0.48),
          y: THREE.MathUtils.lerp(previous.y, item.center.y, 0.48),
        };
      }
      palmCenterFilters[index] = { ...item.center };
    });
  } else if (tracked.length < 2) {
    palmCenterFilters = [];
  }
  // A partial or lost detection must not pull the clay toward a default shape.
  // Keep the last complete two-hand pressure map until both hands return.
  if (tracked.length >= 2 && !handsPaused && !awaitingRegrasp) {
    handFeatures = tracked.map((item) => item.shape);
  } else if (!clayHasDropped) {
    handFeatures = tracked.map((item) => item.shape);
  }
  if (tracked.length >= 2 && !handsPaused && !awaitingRegrasp) {
    const centers = tracked
      .slice(0, 2)
      .map((item) => item.center)
      .sort((a, b) => a.x - b.x);
    const profile = friendPoseProfiles[activeFriend] || friendPoseProfiles[0];
    const pairGap = centers[1].x - centers[0].x;
    const palmWidths = tracked
      .slice(0, 2)
      .map((item) => item.shape.palmWidth)
      .filter((width) => Number.isFinite(width) && width > 0);
    const averagePalmWidth = palmWidths.length
      ? palmWidths.reduce((sum, width) => sum + width, 0) / palmWidths.length
      : 0;
    const gapInPalmWidths = averagePalmWidth > 0
      ? (pairGap * video.videoWidth) / averagePalmWidth
      : profile.gapPalmWidths;
    const levelDifference = Math.abs(centers[1].y - centers[0].y);
    const levelError = THREE.MathUtils.clamp(
      Math.abs(levelDifference - profile.levelDifference) / profile.levelTolerance,
      0,
      1,
    );
    const gapError = THREE.MathUtils.clamp(
      Math.abs(gapInPalmWidths - profile.gapPalmWidths) /
        profile.gapTolerancePalmWidths,
      0,
      1,
    );
    const midpoint = (centers[0].x + centers[1].x) / 2;
    const centerError = THREE.MathUtils.clamp(
      Math.abs(midpoint - profile.centerX) / profile.centerTolerance,
      0,
      1,
    );
    const curls = tracked.flatMap((item) => item.shape.fingers.map((finger) => finger.curl));
    const averageCurl = curls.length
      ? curls.reduce((sum, curl) => sum + curl, 0) / curls.length
      : profile.curl;
    const fingerError = THREE.MathUtils.clamp(
      Math.abs(averageCurl - profile.curl) / profile.curlTolerance,
      0,
      1,
    );
    const [levelWeight, gapWeight, centerWeight, fingerWeight] = profile.weights;
    const rawPoseError = THREE.MathUtils.clamp(
      levelError * levelWeight +
        gapError * gapWeight +
        centerError * centerWeight +
        fingerError * fingerWeight,
      0,
      1,
    );
    const poseError = Math.min(0.3, rawPoseError * 0.6);
    // Track the user's hand form continuously, from the first centering cycle.
    const smoothing = poseError > handPoseRoughness ? 0.055 : 0.035;
    handPoseRoughness += (poseError - handPoseRoughness) * smoothing;
    const cycleProgress = THREE.MathUtils.clamp(
      (challengeModeActive ? cylinderPullCount : centeringCycles) / 8,
      0,
      1,
    );
    const postureQuality = 1 - THREE.MathUtils.clamp(handPoseRoughness, 0, 1);
    const progressTarget = cycleProgress * postureQuality;
    const progressSmoothing = progressTarget < centeringSmoothness ? 0.12 : 0.055;
    centeringSmoothness += (progressTarget - centeringSmoothness) * progressSmoothing;
  }
  statusEl.textContent =
    lastDetectionTime === 0
      ? "카메라 켜짐 · 손 추적 모델 시작 중"
      : `카메라 켜짐 · 모델 검출 ${rawHandCount} · 좌표 사용 ${tracked.length}/2`;
  if (tracked.length < 2 || !video.videoWidth || !video.videoHeight) {
    previousPalmY = null;
    previousInnerPalmY = null;
    previousOuterPalmY = null;
    stillPoseSince = null;
    stillPoseReference = null;
    // If tracking briefly drops while hands are being repositioned, keep the
    // last intended shape targets. Resetting them to the lagging mesh dimensions
    // makes a fresh pull visibly collapse as it interpolates.
    if (clayHasDropped) {
      const now = performance.now();
      if (handsMissingSince === null) handsMissingSince = now;
      if (now - handsMissingSince >= 450) {
        handsPaused = false;
        awaitingRegrasp = true;
        innerHandAnchorX = null;
        pullHandsOutOfSync = false;
        stillPoseSince = null;
        stillPoseReference = null;
      }
      setCoach(
        "손 위치 확인",
        challengeModeActive && clayHasDropped
          ? awaitingRegrasp
            ? "손을 떼어도 원통 모양은 그대로 멈춰 있어요"
            : "양손을 원통 양옆에 놓으세요"
          : awaitingRegrasp
            ? "양손을 다시 보여주고 흙을 감싸주세요"
            : "화면에서 손이 사라져도 흙 모양은 유지돼요",
        challengeModeActive && clayHasDropped
          ? awaitingRegrasp
            ? "다시 만들려면 양손을 흙 가까이 모아 벽을 감싸주세요."
            : "두 손으로 원통 벽을 양쪽에서 받쳐요."
          : awaitingRegrasp
            ? "양손으로 흙을 감싸면 마지막 모양에서 이어서 연습할 수 있어요."
            : "양손이 다시 보이면 이어서 연습할 수 있어요.",
      );
    } else {
      handsPaused = false;
      awaitingRegrasp = false;
      handsMissingSince = null;
      stillPoseSince = null;
      stillPoseReference = null;
      setCoach(
        "흙 올리기",
        "양손을 올렸다 내려 물레판에 흙을 올려주세요",
        "양손 전체를 카메라에 보여준 뒤 함께 천천히 올렸다가 내려보세요.",
      );
    }
    return;
  }
  const now = performance.now();
  if (handsMissingSince !== null && now - handsMissingSince >= 450) {
    awaitingRegrasp = true;
    handsPaused = false;
    previousPalmY = null;
    stillPoseSince = null;
    stillPoseReference = null;
  }
  handsMissingSince = null;
  const trackedPair = tracked
    .slice(0, 2)
    .sort((a, b) => a.center.x - b.center.x);
  const pair = trackedPair.map((item) => item.center);
  const [left, right] = pair;
  const gap = pair.length > 1 ? Math.abs(right.x - left.x) : 0.25;
  if (challengeModeActive) {
    cylinderGapFiltered =
      cylinderGapFiltered === null
        ? gap
        : THREE.MathUtils.lerp(cylinderGapFiltered, gap, 0.08);
  }
  const avgY = pair.reduce((sum, point) => sum + point.y, 0) / pair.length;
  const levelDiff = pair.length > 1 ? Math.abs(left.y - right.y) : 0;
  // In the front-facing camera view, the hand closest to the wheel axis is
  // treated as the inner hand; the other hand supports the outside wall.
  let innerHand;
  if (innerHandAnchorX === null) {
    innerHand = trackedPair.reduce((best, item) =>
      Math.abs(item.center.x - 0.5) < Math.abs(best.center.x - 0.5) ? item : best,
    );
    innerHandAnchorX = innerHand.center.x;
  } else {
    innerHand = trackedPair.reduce((best, item) =>
      Math.abs(item.center.x - innerHandAnchorX) <
      Math.abs(best.center.x - innerHandAnchorX)
        ? item
        : best,
    );
  }
  const outerHand = trackedPair.find((item) => item !== innerHand);
  if (challengeModeActive) {
    innerHandAnchorX = THREE.MathUtils.lerp(
      innerHandAnchorX,
      innerHand.center.x,
      0.12,
    );
  }
  const handMotionY = avgY;
  if (![gap, avgY, levelDiff].every(Number.isFinite)) {
    previousPalmY = null;
    previousInnerPalmY = null;
    previousOuterPalmY = null;
    innerHandAnchorX = null;
    pullHandsOutOfSync = false;
    return;
  }

  // In the cylinder lesson, spreading both hands away means release the clay.
  // Freeze the last shape until the hands return to a gentle wrapping position.
  if (challengeModeActive && clayHasDropped && !awaitingRegrasp && gap > 0.56) {
    awaitingRegrasp = true;
    handsPaused = false;
    handsMissingSince = null;
    stillPoseSince = null;
    stillPoseReference = null;
    previousPalmY = null;
    targetRadius = clayRadius;
    targetHeight = clayHeight;
    phase = "released";
    setCoach(
      "손 떼기 · 흙 고정",
      "손을 떼고 바깥으로 벌렸어요. 원통 모양을 멈췄어요",
      "다시 만들려면 양손을 흙 가까이 모아 벽을 감싸주세요.",
    );
    return;
  }

  if (awaitingRegrasp) {
    const handsWrapClay = gap >= 0.17 && gap <= 0.48 && levelDiff <= 0.2;
    if (!handsWrapClay) {
      previousPalmY = null;
      setCoach(
        "흙 다시 잡기",
        challengeModeActive
          ? "멈춘 원통을 다시 만들려면 양손을 가까이 모아주세요"
          : "양손으로 흙을 감싸주세요",
        challengeModeActive
          ? "양손을 원통 양옆에 놓으면 마지막 모양에서 이어서 올릴 수 있어요."
          : "양손을 흙 양옆에 두고 높이를 비슷하게 맞추면 연습이 이어져요.",
      );
      return;
    }
    awaitingRegrasp = false;
    handsPaused = false;
    stillPoseSince = null;
    stillPoseReference = null;
    previousPalmY = handMotionY;
    previousInnerPalmY = innerHand.center.y;
    previousOuterPalmY = outerHand.center.y;
    targetRadius = clayRadius;
    cylinderWidthLockUntil = now + 1000;
    raiseStrokeDistance = 0;
    lowerStrokeDistance = 0;
  }

  if (clayHasDropped && !handsPaused) {
    const orderedHands = tracked
      .slice(0, 2)
      .sort((a, b) => a.center.x - b.center.x);
    const poseSample = orderedHands.flatMap((item) => [
      item.center.x,
      item.center.y,
      ...item.shape.fingers.flatMap((finger) => [finger.curl, finger.height]),
      item.shape.pinch,
      item.shape.pinchHeight,
    ]);
    const samePose =
      stillPoseReference &&
      poseSample.length === stillPoseReference.length &&
      poseSample.every(
        (value, index) =>
          Math.abs(value - stillPoseReference[index]) <=
          // Ignore small landmark jitter so the pause timer stays continuous.
          (index < 4 ? 0.035 : 0.16),
      );
    if (!samePose) {
      stillPoseReference = poseSample;
      stillPoseSince = now;
    } else if (stillPoseSince !== null && now - stillPoseSince >= 3000) {
      handsPaused = true;
      previousPalmY = null;
      previousInnerPalmY = null;
      previousOuterPalmY = null;
      setCoach(
        "잠시 멈춤",
        "3초 동안 손 자세가 유지되어 흙을 고정했어요",
        "다시 연습하려면 양손을 화면 밖으로 내렸다가 흙을 감싸주세요.",
      );
      return;
    }
  } else if (handsPaused) {
    setCoach(
      "잠시 멈춤",
      "흙 모양이 고정되어 있어요",
      "양손을 화면 밖으로 내렸다가 다시 흙을 감싸면 이어서 연습할 수 있어요.",
    );
    return;
  }

  // 손 높이 변화는 현재 위치를 따라가되, 잠금 상태에서는 흙을 그대로 유지한다.
  // 위로 손을 옮기면 높아지고, 내리면 다시 낮아진다.
  let upwardDelta = 0;
  if (previousPalmY !== null) {
    let upward = previousPalmY - handMotionY;
    if (
      challengeModeActive &&
      previousInnerPalmY !== null &&
      previousOuterPalmY !== null
    ) {
      const innerMove = previousInnerPalmY - innerHand.center.y;
      const outerMove = previousOuterPalmY - outerHand.center.y;
      const movement = Math.max(Math.abs(innerMove), Math.abs(outerMove));
      if (movement > 0.003) {
        const movingTogether =
          innerMove * outerMove > 0 &&
          Math.abs(innerMove - outerMove) <= Math.max(0.02, movement * 0.4);
        pullHandsOutOfSync = !movingTogether;
      }
      // A pull only counts when the inside and outside hands travel upward
      // together, pinching the same band of clay instead of moving one hand alone.
      if (pullHandsOutOfSync) upward = 0;
      if (upward > 0 && !pullHandsOutOfSync)
        upwardDelta = Math.min(upward, 0.02);
    } else if (!challengeModeActive && upward > 0) {
      upwardDelta = Math.min(upward, 0.02);
    }
    liftAmount = THREE.MathUtils.clamp(liftAmount + upward * 3, 0, 1);
    if (coningDirection === 0) {
      if (upward > 0) raiseStrokeDistance += upward;
      else if (upward < 0)
        raiseStrokeDistance = Math.max(0, raiseStrokeDistance + upward * 1.5);
      if (raiseStrokeDistance >= 0.055) {
        coningDirection = 1;
        lowerStrokeDistance = 0;
      }
    } else {
      if (upward < 0) lowerStrokeDistance -= upward;
      else if (upward > 0)
        lowerStrokeDistance = Math.max(0, lowerStrokeDistance - upward * 1.5);
      if (lowerStrokeDistance >= 0.055) {
        if (challengeModeActive && clayHasDropped) {
          cylinderPullCount++;
          targetRadius = clayRadius;
          cylinderWidthLockUntil = now + 1000;
        } else centeringCycles++;
        pullHeightThisStroke = 0;
        if (!clayHasDropped && tracked.length >= 2) {
          clayHasDropped = true;
          handsPaused = false;
          awaitingRegrasp = false;
          handsMissingSince = null;
          stillPoseSince = null;
          stillPoseReference = null;
          clay.visible = true;
          clay.position.y = 1.8;
          clayDropVelocity = 0;
          saveFriendState();
        }
        coningDirection = 0;
        raiseStrokeDistance = 0;
        lowerStrokeDistance = 0;
      }
    }
  }
  previousPalmY = handMotionY;
  previousInnerPalmY = innerHand.center.y;
  previousOuterPalmY = outerHand.center.y;

  if (performance.now() < sliceFeedbackUntil) {
    setCoach(
      "흙 올리기",
      "양손을 올렸다 내려 물레판에 흙을 올려주세요",
      "양손을 함께 올렸다가 내려 새 흙을 만들어요.",
    );
    return;
  }

  // 손 사이 간격과 현재 손 높이에 맞춰 흙의 전체 폭과 높이도 연속적으로 반응.
  if (!challengeModeActive) {
    targetRadius = THREE.MathUtils.clamp(0.48 + gap * 1.55, 0.52, 1.12);
  } else if (
    clayHasDropped &&
    upwardDelta > 0 &&
    !pullHandsOutOfSync &&
    now >= cylinderWidthLockUntil
  ) {
    // In cylinder practice, width responds during an upward pull only. Moving
    // hands back down to reset for the next pull must not reshape the clay.
    const steadyRadius = THREE.MathUtils.clamp(
      0.52 + (cylinderGapFiltered ?? gap) * 0.48,
      0.52,
      0.82,
    );
    targetRadius = THREE.MathUtils.lerp(targetRadius, steadyRadius, 0.04);
  }
  if (challengeModeActive) {
    // Repeated upward pulls add height gradually; clamp tracking spikes so a
    // single fast movement can't make the cylinder jump several centimeters.
    if (clayHasDropped && upwardDelta > 0) {
      const smallPull = Math.min(upwardDelta, 0.035);
      const increment = Math.min(
        smallPull * 0.55,
        Math.max(0, 0.2 - pullHeightThisStroke),
      );
      targetHeight = THREE.MathUtils.clamp(
        targetHeight + increment,
        challengeStart.height,
        2.4,
      );
      pullHeightThisStroke += increment;
    }
  } else {
    // In centering mode the height follows the hands directly.
    targetHeight = THREE.MathUtils.clamp(0.85 + (0.8 - avgY) * 2.5, 0.82, 2.4);
  }

  if (challengeModeActive) {
    const score = getChallengeScore();
    phase = "shape";
    if (!clayHasDropped) {
      setCoach(
        "다음 단계 · 원통 만들기",
        "양손을 올렸다 내려 낮은 흙을 물레에 올려주세요",
        "두 손으로 벽을 받친 채 아래에서 위로 천천히 당겨요.",
      );
    } else {
      setCoach(
        awaitingRegrasp
          ? "손을 떼고 있어요. 원통 모양을 그대로 유지해요"
          : "다음 단계 · 원통 만들기",
        pullHandsOutOfSync
          ? "두 손을 같은 속도로 함께 올려요"
          : score >= 88
            ? "곧은 원통 벽에 가까워요"
            : "원통 벽의 양쪽을 받치고 천천히 끌어올려요",
        `당김 ${cylinderPullCount}회 · 한 번에 자라는 높이를 제한해요 · 원통 점수 ${score}점`,
      );
    }
    return;
  }

  if (!clayHasDropped) {
    phase = "load";
    setCoach(
      "흙 올리기",
      "양손을 올렸다 내려 물레판에 흙을 올려주세요",
      "양손 전체를 카메라에 보여준 뒤 함께 천천히 올렸다가 내려보세요.",
    );
    return;
  }

  if (levelDiff > 0.12) {
    phase = "wrap";
    setCoach(
      "흙 감싸기",
      "양손 높이를 비슷하게 맞춰주세요",
      "양쪽에서 흙을 감싸고 손바닥 높이를 나란히 유지해요.",
    );
  } else if (gap < 0.17) {
    phase = "wrap";
    setCoach(
      "흙 감싸기",
      "양손을 조금 더 벌려 흙을 감싸주세요",
      "손 사이 간격을 천천히 넓혀 흙의 바깥을 받쳐요.",
    );
  } else if (gap > 0.48) {
    phase = "wrap";
    setCoach(
      "흙 감싸기",
      "양손을 흙 가까이 모아주세요",
      "손이 흙에서 너무 멀어지지 않게 가까이 가져와요.",
    );
  } else {
    phase = "center";
    const profile = friendPoseProfiles[activeFriend] || friendPoseProfiles[0];
    setCoach(
      "중심잡기",
      coningDirection === 1
        ? "흙을 올렸어요. 손바닥으로 천천히 눌러 내려보세요"
        : "양손으로 흙을 감싸고 천천히 올렸다가 내려보세요",
      `${friendNames[activeFriend]} 맞춤 기준 · ${profile.cue} · 중심잡기 ${centeringCycles}회`,
    );
  }
}

function drawLandmarks() {
  const stageW = innerWidth,
    stageH = innerHeight;
  ctx.clearRect(0, 0, stageW, stageH);
  if (!video.videoWidth) return;
  const cameraBox = video.getBoundingClientRect();
  const w = cameraBox.width,
    h = cameraBox.height;
  const scale = Math.max(w / video.videoWidth, h / video.videoHeight);
  const drawnW = video.videoWidth * scale;
  const drawnH = video.videoHeight * scale;
  const offsetX = (w - drawnW) / 2;
  const offsetY = (h - drawnH) / 2;
  const connections = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [0, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [5, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [9, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [13, 17],
    [17, 18],
    [18, 19],
    [19, 20],
    [17, 0],
  ];
  const drawableHands = hands
    .map((hand) => ({ hand, center: palm(hand) }))
    .filter((item) => item.center);
  const innerDrawableHand = challengeModeActive && drawableHands.length >= 2
    ? drawableHands.reduce((best, item) => {
        const anchor = innerHandAnchorX ?? 0.5;
        return Math.abs(item.center.x - anchor) < Math.abs(best.center.x - anchor)
          ? item
          : best;
      })
    : null;
  for (const { hand, center } of drawableHands) {
    const pts = pointsFor(hand);
    if (pts.length < 21) continue;
    const isInnerHand = innerDrawableHand?.hand === hand;
    const roleColor = isInnerHand ? "#ffd28e" : "#8fe4e0";
    const point = (p) => {
      const n = normalizedPoint(hand, p);
      if (!n) return { x: NaN, y: NaN };
      return {
        x: cameraBox.left + w - (offsetX + n.x * video.videoWidth * scale),
        y: cameraBox.top + offsetY + n.y * video.videoHeight * scale,
      };
    };
    ctx.strokeStyle = challengeModeActive
      ? `${roleColor}cc`
      : "rgba(236, 191, 150, .8)";
    ctx.lineWidth = 2.5;
    for (const [a, b] of connections) {
      if (
        readAxis(pts[a], "x") === null ||
        readAxis(pts[a], "y") === null ||
        readAxis(pts[b], "x") === null ||
        readAxis(pts[b], "y") === null
      )
        continue;
      const p1 = point(pts[a]),
        p2 = point(pts[b]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (readAxis(p, "x") === null || readAxis(p, "y") === null) continue;
      const q = point(p);
      const fingertip = [4, 8, 12, 16, 20].includes(i);
      const radius = fingertip ? 6 : 4.5;
      ctx.beginPath();
      ctx.fillStyle = challengeModeActive
        ? fingertip
          ? roleColor
          : `${roleColor}cc`
        : fingertip
          ? "#ffd08a"
          : "#9be4a6";
      ctx.arc(q.x, q.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(15, 20, 16, .9)";
      ctx.lineWidth = 1.5;
      ctx.arc(q.x, q.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (active) {
    coachHands();
    drawLandmarks();
    updateMouthTracking();
  }
  updateChallengeUI();
  clayRadius += (targetRadius - clayRadius) * (challengeModeActive ? 0.035 : 0.09);
  clayHeight +=
    (targetHeight - clayHeight) * (challengeModeActive ? 0.1 : 0.22);
  updateWireCut();
  if (cutHintEl)
    cutHintEl.classList.toggle(
      "visible",
      clayHasDropped && active && !wireCutActive,
    );
  if (clayHasDropped && clay.position.y > 0.11) {
    clayDropVelocity = Math.min(0.24, clayDropVelocity + 0.012);
    clay.position.y = Math.max(0.11, clay.position.y - clayDropVelocity);
  }
  wheelAngle += friendWheelSpeeds[activeFriend];
  updateClay();
  renderer.render(scene, camera3d);
}
animate();

startButton.addEventListener("click", async () => {
  startButton.disabled = true;
  statusEl.textContent = "카메라 시작 중…";
  errorEl.style.display = "none";
  try {
    await startP5Camera();
    statusEl.textContent = "카메라 켜짐 · 손 추적 모델 로딩 중 (최대 30초)";
    handPose = await loadHandPoseModel();
    // Match the p5 MediaElement input used by the working ml5 sketch.
    handPose.detectStart(capture, (results) => {
      lastDetectionTime = performance.now();
      hands = Array.isArray(results)
        ? results
        : Array.isArray(results?.hands)
          ? results.hands
          : [];
      rawHandCount = hands.length;
    });
    active = true;
    statusEl.textContent = "카메라 켜짐 · 양손을 화면에 보여주세요";
    startButton.textContent = "카메라 켜짐";
    mouthStatusEl.textContent = "입 인식 모델을 불러오는 중…";
    loadFaceLandmarker()
      .then((model) => {
        faceLandmarker = model;
        mouthStatusEl.textContent = "입을 벌리면 흙 모양을 저장해요";
      })
      .catch((error) => {
        console.error("입 인식 모델 로드 실패:", error);
        mouthStatusEl.textContent =
          "입 인식 모델을 불러오지 못했어요. 네트워크를 확인해 주세요.";
      });
  } catch (err) {
    console.error(err);
    errorEl.textContent =
      "카메라 또는 손 추적 모델을 시작하지 못했어요. localhost나 HTTPS 주소로 열었는지, 브라우저에서 카메라 권한을 허용했는지 확인해 주세요. 자세한 오류: " +
      (err.message || err);
    errorEl.style.display = "block";
    statusEl.textContent = "시작에 실패했어요";
    startButton.disabled = false;
  }
});

document.querySelector("#reset").addEventListener("click", () => {
  previousPalmY = null;
  previousInnerPalmY = null;
  previousOuterPalmY = null;
  innerHandAnchorX = null;
  palmCenterFilters = [];
  pullHandsOutOfSync = false;
  liftAmount = 0;
  coningDirection = 0;
  raiseStrokeDistance = 0;
  lowerStrokeDistance = 0;
  centeringCycles = 0;
  cylinderPullCount = 0;
  pullHeightThisStroke = 0;
  centeringSmoothness = 0;
  handPoseRoughness = 0;
  clayHasDropped = false;
  handsPaused = false;
  awaitingRegrasp = false;
  handsMissingSince = null;
  stillPoseSince = null;
  stillPoseReference = null;
  clay.visible = false;
  clay.position.y = 0.11;
  clayDropVelocity = 0;
  swipeTrack = null;
  clayRadius = targetRadius = challengeModeActive ? challengeStart.radius : 0.72;
  clayHeight = targetHeight = challengeModeActive ? challengeStart.height : 1.05;
  saveFriendState();
  setCoach(
    "준비",
    `${friendNames[activeFriend]} 연습을 다시 시작해요`,
    "흙을 감싸고, 양손을 함께 위로 끌어올렸다가 천천히 내려보세요.",
  );
});
