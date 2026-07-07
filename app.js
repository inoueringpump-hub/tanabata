/* ==========================================
   七夕の夜空と願いの笹原 - 3Dロジック (Three.js)
   オブジェクト超高品質化 特化版
   ========================================== */

// --- 定数 & グローバル変数 ---
const COLORS = {
    darkBlue: 0x01030a, 
    milkyWayBlue: 0x4aa3ff,
    milkyWayPurple: 0xa855f7,
    milkyWayWhite: 0xffffff,
    bambooGreen: 0x1d4a34,
    bambooLeaf: 0x3f966a,
    lanternRed: 0xff3838,
    lanternYellow: 0xffa600,
    wood: 0x5a341a,
    toriiRed: 0x8a1515,
    fireflyGreen: 0xadff2f,
    fireworkGold: 0xffd700,
    fireworkOrange: 0xff7f50,
    fireworkPink: 0xff69b4,
    andonPaper: 0xfff0db
};

let scene, camera, renderer;
let clock = new THREE.Clock();

// カメラ操作用変数
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let cameraRotation = { pitch: 0, yaw: Math.PI }; 
const cameraSpeed = 5; 
const rotationSpeed = 0.003;
const playerPosition = new THREE.Vector3(0, 1.6, 25); 

// キー入力管理
const keys = {
    w: false, a: false, s: false, d: false,
    ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
    space: false, shift: false
};

// 3Dオブジェクトグループ
let starSystem;
let nebulaMeshes = []; 
let bambooGroup = [];
let tanzakus = [];
let windChimes = []; 
let fireflies = [];  
let pointLightsToFlicker = [];
let steamParticles = []; 
let windStrength = 0; 

// 織姫と彦星オブジェクト
let vegaSprite, altairSprite;
let vegaLabel, altairLabel;

// 花火システム
let activeFireworks = [];
let nextFireworkTimer = 5.0; 
let fireworkTexture;

// 水面のカラー連動反射用の変数
let flashColor = new THREE.Color(0x000000);
let flashIntensity = 0.0;

//願い天昇エフェクト
let activeWishParticles = [];
let wishParticleTexture;

// 流れ星システム
let activeShootingStars = [];
let shootingStarTimer = 6.0; 

// 風で舞う笹の葉
let activeFallingLeaves = [];

// 反射水面と灯籠流し
let riverMirror;
let riverMaterial;
let floatingLanterns = [];

// 音声システム関係
let audioCtx = null;
let isAudioEnabled = false;
let cricketGain = null;
let listenerNode = null;

// --- アプリの初期化 ---
window.addEventListener('DOMContentLoaded', () => {
    initThree();
    createEnvironment();
    setupEventListeners();
    animate();
});

// --- Three.js セットアップ ---
function initThree() {
    const canvas = document.getElementById('webgl-canvas');
    
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.darkBlue);
    scene.fog = new THREE.FogExp2(COLORS.darkBlue, 0.015); 

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.copy(playerPosition);
    updateCameraRotation();

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35; 
    renderer.outputEncoding = THREE.sRGBEncoding;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 環境光
    const ambientLight = new THREE.AmbientLight(0x04081c, 0.5);
    scene.add(ambientLight);

    // 月明かり (淡い青)
    const moonLight = new THREE.DirectionalLight(0x738eff, 0.3);
    moonLight.position.set(30, 80, -30);
    moonLight.castShadow = true;
    moonLight.shadow.bias = -0.002;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    scene.add(moonLight);

    fireworkTexture = createFireworkSparkTexture();
    wishParticleTexture = createWishParticleTexture();
}

// --- 環境の構築 ---
function createEnvironment() {
    createGround();
    createMilkyWay(); 
    createTorii();
    createLanternPath();
    createBamboos();
    createStalls();   
    createFireflies();
    
    // 風で舞う笹の葉
    initFallingLeaves();

    // 参道の和風行灯（あんどん）
    createAndonLights();

    // 反射する小川（水面）の配置
    createRiver();

    // 灯籠流し (初期配置)
    createFloatingLanterns();

    // 苔むした岩と石灯籠の追加
    createStoneLanterns();
    createMossyRocks();

    // お休み処、おみくじ結び所、絵馬掛け、狛犬、拝殿の追加
    createRestArea();
    createOmikujiStation();
    createEmaBoard();
    createKomainu();
    createShrineHall();
}

// 1. 地面と川床の作成
function createGround() {
    const groundGeo = new THREE.PlaneGeometry(200, 200);
    const groundMat = new THREE.MeshStandardMaterial({
        color: 0x02040b,
        roughness: 0.95,
        metalness: 0.05
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 参道 (石畳)
    const pathGeo = new THREE.PlaneGeometry(4.5, 60);
    const pathMat = new THREE.MeshStandardMaterial({
        color: 0x0f121b,
        roughness: 0.85
    });
    const path = new THREE.Mesh(pathGeo, pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, 0);
    path.receiveShadow = true;
    scene.add(path);

    const stoneCount = 50;
    const pathLength = 60;
    for (let i = 0; i < stoneCount; i++) {
        const stoneW = 1.0 + Math.random() * 0.8;
        const stoneH = 0.6 + Math.random() * 0.4;
        const stoneGeo = new THREE.BoxGeometry(stoneW, 0.02, stoneH);
        const stoneMat = new THREE.MeshStandardMaterial({
            color: 0x131624 + (Math.random() * 0x030303),
            roughness: 0.75
        });
        const stone = new THREE.Mesh(stoneGeo, stoneMat);
        const zPos = -pathLength / 2 + (i * (pathLength / stoneCount)) + (Math.random() * 0.4);
        const xPos = (Math.random() - 0.5) * 1.8;
        stone.position.set(xPos, 0.01, zPos);
        stone.rotation.y = (Math.random() - 0.5) * 0.1;
        stone.receiveShadow = true;
        scene.add(stone);
    }

    // 川床
    const riverBedGeo = new THREE.BoxGeometry(2.5, 0.4, 60);
    const riverBedMat = new THREE.MeshStandardMaterial({
        color: 0x010307,
        roughness: 0.95
    });
    const riverBed = new THREE.Mesh(riverBedGeo, riverBedMat);
    riverBed.position.set(3.8, -0.20, 0);
    riverBed.receiveShadow = true;
    scene.add(riverBed);
}

// 2. 天の川と星空
function createMilkyWay() {
    // ------------------------------------
    // A. 天の川の背景ガス雲 (星雲 - Nebula)
    // ------------------------------------
    const nebulaTexture = createNebulaTexture();
    const nebulaGroup = new THREE.Group();

    const nebulaCount = 12;
    for (let i = 0; i < nebulaCount; i++) {
        const t = (i / (nebulaCount - 1) - 0.5) * Math.PI * 1.1; 
        const radius = 135;
        const angle = t + Math.PI / 3.2; 
        
        const spread = (Math.random() - 0.5) * 15;
        const x = radius * Math.cos(angle) + spread * Math.sin(angle);
        const z = radius * Math.sin(angle) - spread * Math.cos(angle);
        const y = Math.sqrt(Math.max(0, radius * radius - x * x - z * z)) * 0.85;

        const size = 50 + Math.random() * 40;
        const nebulaGeo = new THREE.PlaneGeometry(size, size);
        
        const colorSelect = Math.random();
        let nebulaColor = new THREE.Color(COLORS.milkyWayBlue);
        if (colorSelect > 0.6) {
            nebulaColor = new THREE.Color(COLORS.milkyWayPurple);
        } else if (colorSelect > 0.45) {
            nebulaColor = new THREE.Color(COLORS.milkyWayWhite);
        }

        const nebulaMat = new THREE.MeshBasicMaterial({
            map: nebulaTexture,
            color: nebulaColor,
            transparent: true,
            opacity: 0.22, 
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false 
        });

        const nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
        nebulaMesh.position.set(x, y, z);
        nebulaMesh.lookAt(0, 0, 0);
        
        nebulaGroup.add(nebulaMesh);
        nebulaMeshes.push(nebulaMesh);
    }
    scene.add(nebulaGroup);

    // ------------------------------------
    // B. 星空パーティクル
    // ------------------------------------
    const starCount = 10000; 
    const positions = [];
    const colors = [];
    const sizes = [];
    const twinkleSpeeds = [];
    const twinkleOffsets = [];

    const colorBlue = new THREE.Color(COLORS.milkyWayBlue);
    const colorPurple = new THREE.Color(COLORS.milkyWayPurple);
    const colorWhite = new THREE.Color(COLORS.milkyWayWhite);

    for (let i = 0; i < starCount; i++) {
        let x, y, z;
        let starColor;
        let size = 1.2 + Math.random() * 3.5;

        if (i < starCount * 0.3) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random()); 
            const dist = 145 + Math.random() * 30;

            x = dist * Math.sin(phi) * Math.cos(theta);
            y = dist * Math.cos(phi);
            z = dist * Math.sin(phi) * Math.sin(theta);

            starColor = colorWhite;
            size *= 0.6;
        } else {
            const t = (Math.random() - 0.5) * Math.PI * 1.1; 
            const radius = 140;
            const width = 30 + Math.random() * 10;
            const angle = t + Math.PI / 3.2; 
            const spread = (Math.random() - 0.5) * width;
            
            x = radius * Math.cos(angle) + spread * Math.sin(angle);
            z = radius * Math.sin(angle) - spread * Math.cos(angle);
            y = Math.sqrt(Math.max(0, radius * radius - x * x - z * z)) * 0.85;

            const distFromCenter = Math.abs(spread) / (width / 2);
            if (distFromCenter < 0.22) {
                starColor = colorWhite;
                size *= 1.2;
            } else if (distFromCenter < 0.6) {
                starColor = colorBlue.clone().lerp(colorPurple, Math.random() * 0.4);
            } else {
                starColor = colorPurple.clone().lerp(colorBlue, Math.random() * 0.4);
            }
        }

        positions.push(x, y, z);
        colors.push(starColor.r, starColor.g, starColor.b);
        sizes.push(size);
        twinkleSpeeds.push(2.5 + Math.random() * 5.0); 
        twinkleOffsets.push(Math.random() * Math.PI * 2);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('twinkleSpeed', new THREE.Float32BufferAttribute(twinkleSpeeds, 1));
    geometry.setAttribute('twinkleOffset', new THREE.Float32BufferAttribute(twinkleOffsets, 1));

    const starTexture = createStarTexture();
    const starMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uTexture: { value: starTexture }
        },
        vertexShader: `
            uniform float uTime;
            attribute float size;
            attribute float twinkleSpeed;
            attribute float twinkleOffset;
            varying vec3 vColor;
            varying float vAlpha;

            void main() {
                vColor = color * 3.0;
                vAlpha = 0.4 + 0.6 * sin(uTime * twinkleSpeed + twinkleOffset);
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (240.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            uniform sampler2D uTexture;
            varying vec3 vColor;
            varying float vAlpha;

            void main() {
                vec4 texColor = texture2D(uTexture, gl_PointCoord);
                if (texColor.a < 0.05) discard;
                gl_FragColor = vec4(vColor, vAlpha * texColor.a);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        vertexColors: true 
    });

    starSystem = new THREE.Points(geometry, starMaterial);
    scene.add(starSystem);

    createVegaAndAltair();
}

// 織姫と彦星の生成
function createVegaAndAltair() {
    const flareTexture = createCrossFlareTexture();

    // 1. 織姫星 (ベガ)
    const vegaColor = new THREE.Color(0xc0d8ff);
    const vegaMat = new THREE.SpriteMaterial({
        map: flareTexture,
        color: vegaColor,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
    });
    vegaSprite = new THREE.Sprite(vegaMat);
    vegaSprite.position.set(-22, 65, -8);
    vegaSprite.scale.set(7.5, 7.5, 1); 
    scene.add(vegaSprite);

    vegaLabel = createStarLabelSprite("織姫 (ベガ)", "#4aa3ff");
    vegaLabel.position.copy(vegaSprite.position).add(new THREE.Vector3(0, -3.2, 0));
    vegaLabel.scale.set(6, 1.5, 1);
    scene.add(vegaLabel);

    // 2. 彦星 (アルタイル)
    const altairColor = new THREE.Color(0xfffae0);
    const altairMat = new THREE.SpriteMaterial({
        map: flareTexture,
        color: altairColor,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
    });
    altairSprite = new THREE.Sprite(altairMat);
    altairSprite.position.set(20, 60, 10);
    altairSprite.scale.set(6.8, 6.8, 1); 
    scene.add(altairSprite);

    altairLabel = createStarLabelSprite("彦星 (アルタイル)", "#ffb03a");
    altairLabel.position.copy(altairSprite.position).add(new THREE.Vector3(0, -3.0, 0));
    altairLabel.scale.set(6, 1.5, 1);
    scene.add(altairLabel);
}

// 十字フレア
function createCrossFlareTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 40);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.2, 'rgba(255, 255, 255, 0.9)');
    grad.addColorStop(0.5, 'rgba(200, 230, 255, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    
    const gradH = ctx.createLinearGradient(0, 128, 256, 128);
    gradH.addColorStop(0, 'rgba(0,0,0,0)');
    gradH.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
    gradH.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradH;
    ctx.fillRect(0, 124, 256, 8); 
    
    const gradV = ctx.createLinearGradient(128, 0, 128, 256);
    gradV.addColorStop(0, 'rgba(0,0,0,0)');
    gradV.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
    gradV.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradV;
    ctx.fillRect(124, 0, 8, 256);
    
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = gradH;
    ctx.fillRect(-80, -2, 160, 4);
    ctx.fillStyle = gradV;
    ctx.fillRect(-2, -80, 4, 160);
    ctx.restore();
    
    return new THREE.CanvasTexture(canvas);
}

// 織姫・彦星の文字ラベル
function createStarLabelSprite(text, glowColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px 'Noto Serif JP', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    ctx.strokeStyle = "rgba(0,0,0,0.8)";
    ctx.lineWidth = 4;
    ctx.strokeText(text, 128, 32);
    ctx.fillText(text, 128, 32);
    
    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        fog: false
    });
    
    return new THREE.Sprite(mat);
}

// 星のテクスチャ
function createStarTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    
    const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.7)');
    gradient.addColorStop(0.6, 'rgba(120, 200, 255, 0.25)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 16);
    
    return new THREE.CanvasTexture(canvas);
}

// 天の川の星雲
function createNebulaTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 120);
    grad.addColorStop(0, 'rgba(80, 140, 255, 0.55)');   
    grad.addColorStop(0.35, 'rgba(140, 70, 255, 0.35)'); 
    grad.addColorStop(0.7, 'rgba(50, 15, 120, 0.12)');   
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    
    return new THREE.CanvasTexture(canvas);
}

// 3. 鳥居
function createTorii() {
    const toriiGroup = new THREE.Group();
    toriiGroup.position.set(0, 0, -28);

    const redMat = new THREE.MeshStandardMaterial({ color: COLORS.toriiRed, roughness: 0.55 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f0f14, roughness: 0.8 });
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xdfc28c, roughness: 0.9 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.95 });

    const pillarGeo = new THREE.CylinderGeometry(0.28, 0.32, 7.2, 12);
    const pillarL = new THREE.Mesh(pillarGeo, redMat);
    pillarL.position.set(-3.5, 3.6, 0);
    pillarL.castShadow = true;
    pillarL.receiveShadow = true;
    toriiGroup.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 3.5;
    toriiGroup.add(pillarR);

    const baseGeo = new THREE.CylinderGeometry(0.38, 0.4, 0.8, 12);
    const baseL = new THREE.Mesh(baseGeo, blackMat);
    baseL.position.set(-3.5, 0.4, 0);
    toriiGroup.add(baseL);

    const baseR = baseL.clone();
    baseR.position.x = 3.5;
    toriiGroup.add(baseR);

    const topBarGeo = new THREE.BoxGeometry(9.6, 0.42, 0.48);
    const topBar = new THREE.Mesh(topBarGeo, redMat);
    topBar.position.set(0, 7.3, 0);
    topBar.castShadow = true;
    toriiGroup.add(topBar);

    const roofGeo = new THREE.BoxGeometry(10, 0.08, 0.65);
    const roof = new THREE.Mesh(roofGeo, blackMat);
    roof.position.set(0, 7.52, 0);
    toriiGroup.add(roof);

    const secondBarGeo = new THREE.BoxGeometry(8.2, 0.3, 0.32);
    const secondBar = new THREE.Mesh(secondBarGeo, redMat);
    secondBar.position.set(0, 6.0, 0);
    secondBar.castShadow = true;
    toriiGroup.add(secondBar);

    const gakuGeo = new THREE.BoxGeometry(0.48, 1.0, 0.28);
    const gaku = new THREE.Mesh(gakuGeo, redMat);
    gaku.position.set(0, 6.65, 0);
    toriiGroup.add(gaku);

    // --- 新設：大注連縄（しめなわ） ---
    const ropeGroup = new THREE.Group();
    ropeGroup.position.set(0, 5.72, 0);
    const segmentGeo = new THREE.SphereGeometry(0.16, 6, 6);
    segmentGeo.scale(1.3, 0.65, 0.65); // 横につぶした楕円体

    const numSegments = 18;
    for (let i = 0; i < numSegments; i++) {
        const t = i / (numSegments - 1);
        const x = -3.45 + 6.9 * t;
        const segment = new THREE.Mesh(segmentGeo, strawMat);
        segment.position.x = x;
        // 中央ほど少したわむように配置
        segment.position.y = -Math.sin(t * Math.PI) * 0.16;
        
        // 中央ほど太く
        const scale = 0.5 + Math.sin(t * Math.PI) * 0.85;
        segment.scale.set(scale, scale, scale);
        // 縄のねじれ表現のために交互に回転
        segment.rotation.x = i * 0.78;
        segment.castShadow = true;
        ropeGroup.add(segment);
    }
    toriiGroup.add(ropeGroup);

    // --- 新設：締めの子（藁束） ---
    const shimeGeo = new THREE.ConeGeometry(0.065, 0.42, 5);
    const shimePositions = [-1.6, 0, 1.6];
    shimePositions.forEach(x => {
        const shime = new THREE.Mesh(shimeGeo, strawMat);
        const t = (x + 3.45) / 6.9;
        shime.position.set(x, 5.72 - Math.sin(t * Math.PI) * 0.16 - 0.22, 0);
        shime.castShadow = true;
        toriiGroup.add(shime);
    });

    // --- 新設：紙垂（しで - ギザギザの白い紙） ---
    const shideShape = new THREE.Shape();
    const sw = 0.05; // ギザギザ幅
    const sh = 0.075; // 1段の高さ
    
    // 稲妻状のギザギザを描画
    shideShape.moveTo(-sw, 0);
    shideShape.lineTo(sw, -sh * 0.5);
    shideShape.lineTo(-sw * 0.4, -sh);
    shideShape.lineTo(sw * 1.3, -sh * 1.5);
    shideShape.lineTo(0, -sh * 2.5);
    shideShape.lineTo(-sw * 1.3, -sh * 1.5);
    shideShape.lineTo(0, -sh);
    shideShape.lineTo(-sw, 0);
    shideShape.closePath();

    const shideGeo = new THREE.ShapeGeometry(shideShape);

    const shidePositions = [-0.8, 0.8];
    shidePositions.forEach(x => {
        const shide = new THREE.Mesh(shideGeo, paperMat);
        const t = (x + 3.45) / 6.9;
        shide.position.set(x, 5.72 - Math.sin(t * Math.PI) * 0.16 - 0.08, 0.05);
        shide.castShadow = true;
        toriiGroup.add(shide);
    });

    scene.add(toriiGroup);
}

// 4. 提灯の参道
function createLanternPath() {
    const startZ = 22;
    const endZ = -22;
    const interval = 8;
    const roadWidth = 5.8;

    const woodMat = new THREE.MeshStandardMaterial({ color: COLORS.wood, roughness: 0.85 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f0f14, roughness: 0.85 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });

    for (let z = endZ; z <= startZ; z += interval) {
        if (z < -26) continue;

        [-1, 1].forEach((side) => {
            const x = (roadWidth / 2) * side;

            const poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.8, 8);
            const pole = new THREE.Mesh(poleGeo, woodMat);
            pole.position.set(x, 1.9, z);
            pole.castShadow = true;
            pole.receiveShadow = true;
            scene.add(pole);

            const beamGeo = new THREE.BoxGeometry(0.7, 0.07, 0.07);
            const beam = new THREE.Mesh(beamGeo, woodMat);
            beam.position.set(x - 0.22 * side, 3.7, z);
            beam.rotation.y = side === 1 ? 0 : Math.PI;
            scene.add(beam);

            const cordGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.2, 4);
            const cord = new THREE.Mesh(cordGeo, ropeMat);
            cord.position.set(x - 0.45 * side, 3.58, z);
            scene.add(cord);

            const lantern = createLanternMesh();
            lantern.position.set(x - 0.45 * side, 3.12, z);
            scene.add(lantern);

            const lightColor = side === 1 ? COLORS.lanternYellow : COLORS.lanternRed;
            const pLight = new THREE.PointLight(lightColor, 1.8, 12, 1.5);
            pLight.position.set(x - 0.45 * side, 3.12, z);
            // テクスチャ上限超過を防ぐためPointLightの影を無効化
            pLight.castShadow = false;
            scene.add(pLight);

            pointLightsToFlicker.push(pLight);

            if (z === 14 || z === -10) {
                const chime = createWindChimeMesh(lightColor);
                chime.position.set(x - 0.2 * side, 3.3, z); 
                scene.add(chime);
                windChimes.push(chime);
            }
        });
    }
}

// 提灯メッシュ
function createLanternMesh() {
    const lanternGroup = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(0.22, 0.30, 0.58, 12);
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffaa50,
        emissive: 0xff3b00,
        emissiveIntensity: 1.2, 
        roughness: 0.5
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    lanternGroup.add(body);

    const bodyMidGeo = new THREE.CylinderGeometry(0.30, 0.22, 0.2, 12);
    const bodyMid = new THREE.Mesh(bodyMidGeo, bodyMat);
    bodyMid.position.y = -0.29;
    lanternGroup.add(bodyMid);

    const capGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0f, roughness: 0.8 });
    
    const topCap = new THREE.Mesh(capGeo, capMat);
    topCap.position.y = 0.31;
    lanternGroup.add(topCap);

    const bottomCap = topCap.clone();
    bottomCap.position.y = -0.41;
    lanternGroup.add(bottomCap);

    const tasselGeo = new THREE.CylinderGeometry(0.01, 0.02, 0.18, 8);
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
    const tassel = new THREE.Mesh(tasselGeo, tasselMat);
    tassel.position.y = -0.52;
    lanternGroup.add(tassel);

    return lanternGroup;
}

// 3D風鈴メッシュ (絵柄の動的適用)
function createWindChimeMesh(colorHex) {
    const chimeGroup = new THREE.Group();

    const cordGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4);
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.y = 0.1;
    chimeGroup.add(cord);

    const glassGeo = new THREE.SphereGeometry(0.12, 12, 12, 0, Math.PI * 2, 0, Math.PI / 1.6);
    const glassMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.45,
        roughness: 0.05,
        metalness: 0.1,
        side: THREE.DoubleSide
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = 0;
    glass.rotation.x = Math.PI; 
    chimeGroup.add(glass);

    const clapperGeo = new THREE.SphereGeometry(0.025, 8, 8);
    const clapperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const clapper = new THREE.Mesh(clapperGeo, clapperMat);
    clapper.position.y = -0.05;
    chimeGroup.add(clapper);

    const paperGroup = new THREE.Group();
    paperGroup.position.set(0, -0.05, 0);

    const paperCordGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.15, 4);
    const paperCord = new THREE.Mesh(paperCordGeo, cordMat);
    paperCord.position.y = -0.075;
    paperGroup.add(paperCord);

    // ★風鈴の下げ紙（短冊）を絵柄テクスチャ化 (金魚または朝顔)
    const patternType = Math.random() > 0.5 ? "kingyo" : "asagao";
    const paperTex = createChimePaperTexture(patternType);
    const paperGeo = new THREE.PlaneGeometry(0.06, 0.28);
    const paperMat = new THREE.MeshStandardMaterial({
        map: paperTex,
        roughness: 0.9,
        side: THREE.DoubleSide
    });
    const paperMesh = new THREE.Mesh(paperGeo, paperMat);
    paperMesh.position.y = -0.29;
    paperMesh.castShadow = true;
    paperGroup.add(paperMesh);

    chimeGroup.add(paperGroup);

    chimeGroup.userData = {
        paperGroup: paperGroup,
        swingX: 0, swingZ: 0,
        angularVelocityX: 0, angularVelocityZ: 0,
        lastChimeTime: 0,
        cooldown: 1.8 
    };

    return chimeGroup;
}

// 風鈴の短冊（下げ紙）用の和風イラストテクスチャ生成
function createChimePaperTexture(patternType) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // 和紙風の淡いグラデーション背景
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
    bgGrad.addColorStop(0, '#ffffff');
    bgGrad.addColorStop(0.5, '#fcfaf2');
    bgGrad.addColorStop(1, '#f5f0dc');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 64, 256);

    // 枠線
    ctx.strokeStyle = "rgba(0,0,0,0.06)";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 60, 252);

    if (patternType === "kingyo") {
        // 水面のさざ波
        ctx.strokeStyle = "rgba(74, 163, 255, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(32, 100, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(32, 100, 10, 0, Math.PI * 2);
        ctx.stroke();

        // 金魚のシルエット（赤）
        ctx.fillStyle = "#ff4b4b";
        // 金魚1 (上向き)
        ctx.beginPath();
        ctx.ellipse(32, 120, 7, 12, 0, 0, Math.PI * 2); // 胴体
        ctx.fill();
        // 尾ひれ
        ctx.beginPath();
        ctx.moveTo(32, 131);
        ctx.quadraticCurveTo(20, 142, 22, 148);
        ctx.quadraticCurveTo(32, 138, 32, 131);
        ctx.quadraticCurveTo(44, 142, 42, 148);
        ctx.quadraticCurveTo(32, 138, 32, 131);
        ctx.fill();
        // 胸びれ
        ctx.beginPath();
        ctx.arc(26, 116, 2.5, 0, Math.PI * 2);
        ctx.arc(38, 116, 2.5, 0, Math.PI * 2);
        ctx.fill();

    } else {
        // 朝顔 (朝顔の花と葉)
        // つる (緑)
        ctx.strokeStyle = "#2e7d32";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(32, 180);
        ctx.bezierCurveTo(45, 140, 20, 110, 36, 70);
        ctx.stroke();

        // 朝顔の花 (青紫)
        const radGrad = ctx.createRadialGradient(32, 100, 1, 32, 100, 15);
        radGrad.addColorStop(0, '#ffffff');
        radGrad.addColorStop(0.3, '#d8b4fe');
        radGrad.addColorStop(1, '#8b5cf6');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(32, 100, 15, 0, Math.PI * 2);
        ctx.fill();

        // 葉っぱ (緑)
        ctx.fillStyle = "#388e3c";
        ctx.beginPath();
        ctx.ellipse(22, 125, 5, 8, -Math.PI / 4, 0, Math.PI * 2);
        ctx.ellipse(40, 90, 4, 6, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

// 5. 竹 (木製三脚支えの追加)
function createBamboos() {
    const bambooCoordinates = [
        { x: -5, z: 18, scale: 1.0 },
        { x: 5.5, z: 15, scale: 0.95 },
        { x: -5.5, z: 10, scale: 1.1 },
        { x: 6, z: 6, scale: 0.85 },
        { x: -6, z: 2, scale: 1.05 },
        { x: 5.5, z: -2, scale: 1.0 },
        { x: -5, z: -6, scale: 0.9 },
        { x: 6, z: -10, scale: 1.15 },
        { x: -6.5, z: -15, scale: 1.0 },
        { x: 5, z: -18, scale: 0.85 },
        { x: -8, z: 22, scale: 1.2 },
        { x: 8, z: 20, scale: 1.1 },
        { x: -9, z: -2, scale: 1.2 },
        { x: 9, z: -14, scale: 1.3 },
        { x: -10, z: -22, scale: 1.25 }
    ];

    bambooCoordinates.forEach((coord) => {
        const bamboo = createSingleBamboo(coord.scale);
        bamboo.position.set(coord.x, 0, coord.z);
        scene.add(bamboo);
        bambooGroup.push(bamboo);

        const wishTexts = [
            "世界が平和でありますように",
            "家族が健康で過ごせますように",
            "プログラミングが上達しますように",
            "美味しいものがたくさん食べられますように",
            "素敵な出会いがありますように",
            "毎日が笑顔で溢れますように",
            "健康第一で暮らせますように",
            "合格祈願",
            "可愛い猫を飼えますように"
        ];
        
        const colors = ["#ff4b4b", "#3b82f6", "#eab308", "#f8fafc", "#a855f7"];
        const numTanzaku = 3 + Math.floor(Math.random() * 3);

        for (let i = 0; i < numTanzaku; i++) {
            const randomText = wishTexts[Math.floor(Math.random() * wishTexts.length)];
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            const height = 2.4 + Math.random() * 3.5;
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.45 + Math.random() * 0.7;

            const localPos = new THREE.Vector3(
                Math.cos(angle) * radius,
                height,
                Math.sin(angle) * radius
            );
            
            addTanzakuToBamboo(bamboo, localPos, randomText, randomColor);
        }
    });
}

function createSingleBamboo(scaleFactor) {
    const bamboo = new THREE.Group();
    bamboo.userData = { 
        windOffset: Math.random() * 100, 
        scaleFactor: scaleFactor,
        leafNodes: [] 
    };

    const stalkMat = new THREE.MeshStandardMaterial({
        color: COLORS.bambooGreen,
        roughness: 0.45,
        metalness: 0.05
    });

    const leafMat = new THREE.MeshStandardMaterial({
        color: COLORS.bambooLeaf,
        roughness: 0.6,
        side: THREE.DoubleSide
    });

    const numSections = 8;
    const sectionHeight = 1.0 * scaleFactor;
    let currentY = 0;
    let currentRadius = 0.15 * scaleFactor;

    for (let i = 0; i < numSections; i++) {
        const segGeo = new THREE.CylinderGeometry(currentRadius * 0.92, currentRadius, sectionHeight, 8);
        const segment = new THREE.Mesh(segGeo, stalkMat);
        segment.position.set(0, currentY + sectionHeight / 2, 0);
        segment.castShadow = true;
        segment.receiveShadow = true;
        bamboo.add(segment);

        const ringGeo = new THREE.CylinderGeometry(currentRadius * 1.08, currentRadius * 1.08, 0.04, 8);
        const ring = new THREE.Mesh(ringGeo, stalkMat);
        ring.position.set(0, currentY + sectionHeight, 0);
        bamboo.add(ring);

        if (i >= 2) {
            const numBranches = 2 + Math.floor(Math.random() * 2);
            for (let b = 0; b < numBranches; b++) {
                const branchAngle = (Math.PI * 2 / numBranches) * b + (Math.random() * 0.4);
                const branchLength = (1.4 + Math.random() * 0.9) * scaleFactor;

                const branchGroup = new THREE.Group();
                branchGroup.position.set(0, currentY + sectionHeight / 2, 0);
                branchGroup.rotation.y = branchAngle;
                branchGroup.rotation.z = (Math.PI / 6.5) + (Math.random() * 0.15); 

                const brGeo = new THREE.CylinderGeometry(0.014, 0.026, branchLength, 6);
                const brMesh = new THREE.Mesh(brGeo, stalkMat);
                brMesh.position.y = branchLength / 2;
                branchGroup.add(brMesh);

                const leafCount = 4 + Math.floor(Math.random() * 4);
                for (let lf = 0; lf < leafCount; lf++) {
                    const leafGeo = new THREE.ConeGeometry(0.07, 0.42, 4);
                    const leaf = new THREE.Mesh(leafGeo, leafMat);
                    const progress = 0.45 + (lf / leafCount) * 0.55;
                    leaf.position.set(0, branchLength * progress, 0.04 * (lf % 2 === 0 ? 1 : -1));
                    leaf.rotation.x = Math.PI / 4.5 + Math.random() * 0.25;
                    leaf.rotation.z = (Math.random() - 0.5) * 0.4;
                    leaf.scale.set(1.2, 1.2, 0.08);
                    
                    branchGroup.add(leaf);
                    
                    bamboo.userData.leafNodes.push({
                        mesh: leaf,
                        baseRotX: leaf.rotation.x,
                        baseRotZ: leaf.rotation.z,
                        speed: 3 + Math.random() * 5,
                        offset: Math.random() * 10
                    });
                }

                bamboo.add(branchGroup);
            }
        }

        currentY += sectionHeight;
        currentRadius *= 0.92;
    }

    // ★竹の根元を支える木製の「三脚支柱」をモデリングして追加
    const woodSupportMat = new THREE.MeshStandardMaterial({ color: 0x3d2010, roughness: 0.95 });
    const logLength = 1.35 * scaleFactor;
    const logGeo = new THREE.CylinderGeometry(0.025 * scaleFactor, 0.025 * scaleFactor, logLength, 6);
    
    // 3本の支え丸太を120度ずつ交差配置
    for (let i = 0; i < 3; i++) {
        const supportGroup = new THREE.Group();
        const rotY = (Math.PI * 2 / 3) * i;
        supportGroup.rotation.y = rotY;
        
        const log = new THREE.Mesh(logGeo, woodSupportMat);
        log.rotation.z = -0.32; // 竹から外側へ少し傾ける
        log.position.set(0.18 * scaleFactor, logLength / 2 * 0.88, 0);
        log.castShadow = true;
        log.receiveShadow = true;
        supportGroup.add(log);
        
        bamboo.add(supportGroup);
    }
    
    // 丸太を縛る黒ロープ
    const ropeGeo = new THREE.CylinderGeometry(0.065 * scaleFactor, 0.065 * scaleFactor, 0.05 * scaleFactor, 8);
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const rope = new THREE.Mesh(ropeGeo, ropeMat);
    rope.position.y = 0.92 * scaleFactor;
    bamboo.add(rope);

    return bamboo;
}

// 6. 屋台 (小物を大幅追加して超リアル化)
function createStalls() {
    const woodColor = 0x3d2516;
    const woodMat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.8, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25,
        roughness: 0.05,
        metalness: 0.1
    });
    // カラーテーマ用マテリアル
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd32f2f, roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.9, roughness: 0.3 });

    const stallPositions = [
        { x: -5.5, z: 3, rot: Math.PI / 2, type: "かき氷", bannerColor: "#1d4ed8" },
        { x: 5.5, z: -3, rot: -Math.PI / 2, type: "わたあめ", bannerColor: "#c026d3" },
        { x: -5.5, z: -12, rot: Math.PI / 2, type: "焼そば", bannerColor: "#dc2626" },
        { x: 0, z: -6, rot: 0, type: "たこ焼き", bannerColor: "#b91c1c" },
        { x: 6, z: 6, rot: Math.PI, type: "金魚すくい", bannerColor: "#d4af37" }
    ];

    stallPositions.forEach((pos) => {
        const stall = new THREE.Group();
        stall.position.set(pos.x, 0, pos.z);
        stall.rotation.y = pos.rot;

        // テーブル
        const tableGeo = new THREE.BoxGeometry(3.2, 0.8, 1.3);
        const table = new THREE.Mesh(tableGeo, woodMat);
        table.position.y = 0.4;
        table.castShadow = true;
        table.receiveShadow = true;
        stall.add(table);

        // 柱
        const pillarGeo = new THREE.BoxGeometry(0.07, 2.2, 0.07);
        const p1 = new THREE.Mesh(pillarGeo, woodMat);
        p1.position.set(-1.45, 1.1, -0.55);
        p1.castShadow = true;
        stall.add(p1);

        const p2 = p1.clone(); p2.position.set(1.45, 1.1, -0.55); stall.add(p2);
        const p3 = p1.clone(); p3.position.set(-1.45, 1.1, 0.55); stall.add(p3);
        const p4 = p1.clone(); p4.position.set(1.45, 1.1, 0.55); stall.add(p4);

        // 屋根
        const roofGroup = new THREE.Group();
        roofGroup.position.set(0, 2.15, 0);
        const roofW = 3.5;
        const roofD = 1.45;
        const stripes = 12;
        const stripeW = roofW / stripes;
        const stripeMatRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
        const stripeMatWhite = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });

        // 風鈴（共通）
        for (let i = 0; i < stripes; i++) {
            const stGeo = new THREE.BoxGeometry(stripeW * 0.98, 0.05, roofD);
            const stMesh = new THREE.Mesh(stGeo, i % 2 === 0 ? stripeMatRed : stripeMatWhite);
            stMesh.position.x = -roofW / 2 + stripeW * i + stripeW / 2;
            stMesh.castShadow = true;
            roofGroup.add(stMesh);
        }
        roofGroup.rotation.x = 0.12; 
        stall.add(roofGroup);

        // 看板
        const bannerTexture = createTextTexture(pos.type, 256, 64, pos.bannerColor, "#ffffff", true);
        const bannerGeo = new THREE.PlaneGeometry(2.2, 0.42);
        const bannerMat = new THREE.MeshStandardMaterial({
            map: bannerTexture,
            roughness: 0.8,
            side: THREE.DoubleSide
        });
        const banner = new THREE.Mesh(bannerGeo, bannerMat);
        banner.position.set(0, 1.82, 0.56);
        stall.add(banner);

        // 電球
        const bulbGeo = new THREE.SphereGeometry(0.07, 8, 8);
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(0, 1.82, 0);
        stall.add(bulb);

        const bulbLight = new THREE.PointLight(0xffae66, 0.25, 7, 1.8);
        bulbLight.position.set(0, 1.82, 0);
        bulbLight.castShadow = false;
        stall.add(bulbLight);
        pointLightsToFlicker.push(bulbLight);


        // 提灯
        const frontLanternL = createSmallStallLantern();
        frontLanternL.position.set(-1.4, 1.7, 0.6);
        stall.add(frontLanternL);

        const frontLanternR = frontLanternL.clone();
        frontLanternR.position.x = 1.4;
        stall.add(frontLanternR);

        // 風鈴
        const stallChime = createWindChimeMesh(pos.bannerColor);
        stallChime.position.set(-1.0, 1.85, 0.5); 
        stallChime.scale.set(0.8, 0.8, 0.8); 
        stall.add(stallChime);
        windChimes.push(stallChime);

        // ----------------------------------------------------
        // 屋台ごとの特化オブジェクト（超ディテールアップ）
        // ----------------------------------------------------
        if (pos.type === "焼そば") {
            // のれんの追加
            const norenTex = createTextTexture("焼そば", 256, 64, "#b91c1c", "#ffffff", true);
            const norenGeo = new THREE.PlaneGeometry(1.6, 0.32);
            const norenMat = new THREE.MeshStandardMaterial({ map: norenTex, side: THREE.DoubleSide });
            const noren = new THREE.Mesh(norenGeo, norenMat);
            noren.position.set(0, 1.62, 0.58);
            stall.add(noren);

            // 鉄板
            const griddleGeo = new THREE.BoxGeometry(1.6, 0.08, 0.85);
            const griddle = new THREE.Mesh(griddleGeo, metalMat);
            griddle.position.set(0, 0.84, 0);
            griddle.castShadow = true;
            griddle.receiveShadow = true;
                const yakisobaGeo = new THREE.SphereGeometry(0.35, 12, 8);
            yakisobaGeo.scale(2.0, 0.35, 1.2); 
            const yakisobaMat = new THREE.MeshStandardMaterial({ color: 0x472f22, roughness: 0.6 });
            const yakisoba = new THREE.Mesh(yakisobaGeo, yakisobaMat);
            yakisoba.position.set(0, 0.98, 0);
            yakisoba.castShadow = true;
            stall.add(yakisoba);

            // 紅ショウガ
            const gingerGeo = new THREE.BoxGeometry(0.12, 0.03, 0.2);
            const gingerMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
            const ginger = new THREE.Mesh(gingerGeo, gingerMat);
            ginger.position.set(0.15, 1.12, 0.1);
            stall.add(ginger);

            // 湯気システム
            setupSteamSystem(stall, new THREE.Vector3(0, 1.1, 0));

            // ★調味料ボトル (マヨネーズ:黄キャップ/乳白、青のり:緑)
            const mayoBodyGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.16, 8);
            const mayoBodyMat = new THREE.MeshStandardMaterial({ color: 0xfffcf0, roughness: 0.6 });
            const mayoBody = new THREE.Mesh(mayoBodyGeo, mayoBodyMat);
            mayoBody.position.set(-0.7, 0.92, 0.25);
            mayoBody.castShadow = true;
            stall.add(mayoBody);

            const mayoCapGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.03, 8);
            const mayoCapMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 }); // 黄色キャップ
            const mayoCap = new THREE.Mesh(mayoCapGeo, mayoCapMat);
            mayoCap.position.set(-0.7, 1.015, 0.25);
            stall.add(mayoCap);

            // 青のり缶
            const noriGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.12, 8);
            const noriMat = new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.3 }); // 緑の缶
            const nori = new THREE.Mesh(noriGeo, noriMat);
            nori.position.set(-0.7, 0.90, 0.1);
            nori.castShadow = true;
            stall.add(nori);

            // ★お持ち帰り用焼きそばパックの山積み
            const packGroup = new THREE.Group();
            packGroup.position.set(0.9, 0.82, 0.2);
            
            const packBottomGeo = new THREE.BoxGeometry(0.26, 0.04, 0.18);
            const packBottomMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }); // 発砲スチロール底
            
            const packCoverGeo = new THREE.BoxGeometry(0.27, 0.03, 0.19);
            const packCoverMat = new THREE.MeshStandardMaterial({
                color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0.1
            }); // 透明蓋
            
            for (let i = 0; i < 3; i++) {
                const singlePack = new THREE.Group();
                
                const bottom = new THREE.Mesh(packBottomGeo, packBottomMat);
                bottom.position.y = 0.02;
                bottom.castShadow = true;
                singlePack.add(bottom);
                
                const cover = new THREE.Mesh(packCoverGeo, packCoverMat);
                cover.position.y = 0.055;
                singlePack.add(cover);
                
                // 輪ゴム（ピンク色の細いリング）
                const bandGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.2, 4);
                bandGeo.scale(1.0, 1.0, 0.95); 
                const bandMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
                const band = new THREE.Mesh(bandGeo, bandMat);
                band.rotation.x = Math.PI / 2;
                band.position.y = 0.04;
                singlePack.add(band);
                
                // 少しずつずらして積む
                singlePack.position.set(
                    (Math.random() - 0.5) * 0.05,
                    i * 0.075,
                    (Math.random() - 0.5) * 0.05
                );
                singlePack.rotation.y = (Math.random() - 0.5) * 0.2;
                packGroup.add(singlePack);
            }
            stall.add(packGroup);

        // たこ焼き屋台の追加
        } else if (pos.type === "たこ焼き") {
            // 赤系マテリアルでたこ焼き球体を配置
            const takoyakiGroup = new THREE.Group();
            const takoyakiGeo = new THREE.SphereGeometry(0.07, 12, 12);
            for (let i = 0; i < 6; i++) {
                const ball = new THREE.Mesh(takoyakiGeo, redMat);
                ball.position.set(
                    (Math.random() - 0.5) * 0.3,
                    0.9 + Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.3
                );
                takoyakiGroup.add(ball);
            }
            // たこ焼き器（金属の平板）
            const ironPlateGeo = new THREE.BoxGeometry(0.5, 0.02, 0.3);
            const ironPlate = new THREE.Mesh(ironPlateGeo, metalMat);
            ironPlate.position.set(0, 0.85, 0);
            takoyakiGroup.add(ironPlate);
            stall.add(takoyakiGroup);

        // 金魚すくい屋台の追加
        } else if (pos.type === "金魚すくい") {
            // 金系マテリアルで水槽と金魚を配置
            const bowlGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16);
            const bowl = new THREE.Mesh(bowlGeo, glassMat);
            bowl.position.set(0, 0.85, 0);
            stall.add(bowl);
            // 金魚（小さな球）
            const fishGeo = new THREE.SphereGeometry(0.04, 8, 8);
            for (let i = 0; i < 4; i++) {
                const fish = new THREE.Mesh(fishGeo, goldMat);
                fish.position.set(
                    (Math.random() - 0.5) * 0.4,
                    0.85 + Math.random() * 0.2,
                    (Math.random() - 0.5) * 0.4
                );
                stall.add(fish);
            }
            // すくい棒
            const poleGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.5, 6);
            const pole = new THREE.Mesh(poleGeo, woodMat);
            pole.position.set(-0.4, 1.1, 0);
            stall.add(pole);

        } else if (pos.type === "かき氷") {
            // のれんの追加
            const norenTex = createTextTexture("氷", 128, 128, "#0284c7", "#ffffff", true);
            const norenGeo = new THREE.PlaneGeometry(0.48, 0.48);
            const norenMat = new THREE.MeshStandardMaterial({ map: norenTex, side: THREE.DoubleSide });
            const noren = new THREE.Mesh(norenGeo, norenMat);
            noren.position.set(0, 1.62, 0.58);
            stall.add(noren);

            // 手書きメニュー木札
            const menuWords = ["いちご", "メロン", "レモン", "ハワイ"];
            const menuColors = ["#ef4444", "#22c55e", "#eab308", "#06b6d4"];
            
            menuWords.forEach((word, index) => {
                const woodBoardGeo = new THREE.BoxGeometry(0.12, 0.38, 0.008);
                const boardTex = createTextTexture(word, 64, 256, "#fdf6e2", menuColors[index], false);
                const woodBoardMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 });
                const board = new THREE.Mesh(woodBoardGeo, woodBoardMat);
                
                // 後方の柱付近に一列に吊り下げる
                board.position.set(-0.8 + index * 0.52, 1.48, -0.5);
                board.castShadow = true;
                stall.add(board);
            });

            // かき氷機
            const machineGroup = createRetroIceShaver();
            machineGroup.position.set(0, 0.8, 0);
            stall.add(machineGroup);

            // シロップ瓶
            const bottleColors = ["#ff2222", "#22c55e", "#2282f6", "#eab308"]; 
            bottleColors.forEach((bColor, index) => {
                const bottle = createSyrupBottle(bColor);
                const xOffset = -1.1 + index * 0.28;
                bottle.position.set(xOffset, 0.8, 0.35);
                stall.add(bottle);
            });

            // カップと氷
            const cupGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.12, 8);
            const cup = new THREE.Mesh(cupGeo, glassMat);
            cup.position.set(0.4, 0.86, 0.2);
            stall.add(cup);

            const iceGeo = new THREE.SphereGeometry(0.08, 8, 8);
            const iceMat = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.9,
                emissive: 0x3b82f6,
                emissiveIntensity: 0.2
            });
            const ice = new THREE.Mesh(iceGeo, iceMat);
            ice.position.set(0.4, 0.96, 0.2);
            ice.scale.set(1, 1.2, 1);
            stall.add(ice);

            // ★スプーンストロー入れ (円筒にカラフルな細い棒)
            const cupHolderGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8);
            const cupHolderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
            const holder = new THREE.Mesh(cupHolderGeo, cupHolderMat);
            holder.position.set(0.75, 0.87, 0.2);
            holder.castShadow = true;
            stall.add(holder);

            const strawGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.22, 4);
            const strawColors = [0xff4b4b, 0x3b82f6, 0xeab308, 0x10b981];
            for (let s = 0; s < 12; s++) {
                const sMat = new THREE.MeshBasicMaterial({ color: strawColors[s % 4] });
                const straw = new THREE.Mesh(strawGeo, sMat);
                
                // バラバラに傾ける
                const angle = Math.random() * Math.PI * 2;
                const tilt = 0.08 + Math.random() * 0.15;
                straw.position.set(
                    0.75 + Math.cos(angle) * 0.02,
                    0.96,
                    0.2 + Math.sin(angle) * 0.02
                );
                straw.rotation.x = Math.sin(angle) * tilt;
                straw.rotation.z = Math.cos(angle) * tilt;
                stall.add(straw);
            }

            // ★巨大な氷ブロック (木製クーラーボックスに入った透明氷)
            const boxGeo = new THREE.BoxGeometry(0.5, 0.35, 0.4);
            const box = new THREE.Mesh(boxGeo, woodMat);
            box.position.set(-1.0, 0.975, -0.2);
            box.castShadow = true;
            stall.add(box);

            const iceBlockGeo = new THREE.BoxGeometry(0.32, 0.24, 0.24);
            const iceBlock = new THREE.Mesh(iceBlockGeo, glassMat);
            iceBlock.position.set(-1.0, 1.15, -0.2);
            stall.add(iceBlock);

        } else if (pos.type === "わたあめ") {
            // のれんの追加
            const norenTex = createTextTexture("わたあめ", 256, 64, "#a21caf", "#ffffff", true);
            const norenGeo = new THREE.PlaneGeometry(1.6, 0.32);
            const norenMat = new THREE.MeshStandardMaterial({ map: norenTex, side: THREE.DoubleSide });
            const noren = new THREE.Mesh(norenGeo, norenMat);
            noren.position.set(0, 1.62, 0.58);
            stall.add(noren);

            // 釜
            const potGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12);
            const pot = new THREE.Mesh(potGeo, metalMat);
            pot.position.set(0, 0.92, 0);
            stall.add(pot);

            const stickGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.4, 4);
            const stickMat = new THREE.MeshStandardMaterial({ color: 0xddb688 });
            const stick = new THREE.Mesh(stickGeo, stickMat);
            stick.position.set(0.1, 1.05, 0.05);
            stick.rotation.z = 0.3;
            stall.add(stick);

            // ★わたあめ袋の絵柄イラスト化
            const candyColors = ["#ffb7c5", "#b7e5ff"];
            candyColors.forEach((cColor, index) => {
                const cottonCandy = createCottonCandy(cColor, true); // 絵柄テクスチャつき
                const xOffset = -0.8 + index * 1.6;
                cottonCandy.position.set(xOffset, 1.6, 0.2);
                stall.add(cottonCandy);
            });

            // ★カウンターの上のカラフルザラメ瓶 (4本)
            const sugarColors = [0xf43f5e, 0x06b6d4, 0xeab308, 0xa855f7];
            sugarColors.forEach((sColor, index) => {
                const bottle = new THREE.Group();
                
                // 透明ガラス瓶
                const jarGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8);
                const jar = new THREE.Mesh(jarGeo, glassMat);
                jar.position.y = 0.08;
                jar.castShadow = true;
                bottle.add(jar);
                
                // 砂糖 (カラーシリンダー)
                const sugarGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.10, 8);
                const sugarMat = new THREE.MeshStandardMaterial({ color: sColor, roughness: 0.8 });
                const sugar = new THREE.Mesh(sugarGeo, sugarMat);
                sugar.position.y = 0.05;
                bottle.add(sugar);
                
                // 木製のコルク蓋
                const lidGeo = new THREE.CylinderGeometry(0.042, 0.046, 0.02, 8);
                const lid = new THREE.Mesh(lidGeo, woodMat);
                lid.position.y = 0.17;
                bottle.add(lid);
                
                bottle.position.set(0.65 + index * 0.18, 0.8, -0.2);
                stall.add(bottle);
            });

            // お面掛けの追加
            createMaskRack(stall);
        }

        scene.add(stall);
    });
}

function createSmallStallLantern() {
    const group = new THREE.Group();
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f0f14, roughness: 0.8 });
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xff4b4b,
        emissive: 0xff1e1e,
        emissiveIntensity: 1.0,
        roughness: 0.5
    });

    const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 8);
    const bodyGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.26, 8);

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);

    const bodyMidGeo = new THREE.CylinderGeometry(0.12, 0.09, 0.08, 8);
    const bodyMid = new THREE.Mesh(bodyMidGeo, bodyMat);
    bodyMid.position.y = -0.15;
    group.add(bodyMid);

    const topCap = new THREE.Mesh(capGeo, capMat);
    topCap.position.y = 0.14;
    group.add(topCap);

    const bottomCap = topCap.clone();
    bottomCap.position.y = -0.20;
    group.add(bottomCap);

    const wireGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.12, 4);
    const wire = new THREE.Mesh(wireGeo, capMat);
    wire.position.y = 0.2;
    group.add(wire);

    return group;
}

// 湯気のアニメーション
function setupSteamSystem(stall, localPos) {
    const steamGroup = new THREE.Group();
    steamGroup.position.copy(localPos);
    stall.add(steamGroup);

    const steamMat = new THREE.MeshBasicMaterial({
        color: 0xdddddd,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
    });
    
    const count = 12;
    for (let i = 0; i < count; i++) {
        const steamGeo = new THREE.SphereGeometry(0.08 + Math.random() * 0.12, 6, 6);
        const particle = new THREE.Mesh(steamGeo, steamMat.clone());
        
        resetSteamParticle(particle, i / count);
        
        steamGroup.add(particle);
        steamParticles.push({
            mesh: particle,
            speedY: 0.4 + Math.random() * 0.3,
            speedX: (Math.random() - 0.5) * 0.18,
            speedZ: (Math.random() - 0.5) * 0.18,
            age: i / count, 
            maxAge: 1.5 + Math.random() * 1.0,
            baseScale: particle.scale.clone()
        });
    }
}

function resetSteamParticle(particle, offsetFactor = 0) {
    particle.position.set(
        (Math.random() - 0.5) * 1.2,
        offsetFactor * 0.5, 
        (Math.random() - 0.5) * 0.5
    );
    particle.scale.set(0.2, 0.2, 0.2);
}

function updateSteam(delta) {
    steamParticles.forEach(p => {
        p.age += delta;
        if (p.age >= p.maxAge) {
            p.age = 0;
            resetSteamParticle(p.mesh);
        }

        p.mesh.position.y += p.speedY * delta;
        p.mesh.position.x += p.speedX * delta;
        p.mesh.position.z += p.speedZ * delta;

        const lifeRatio = p.age / p.maxAge;
        const scale = 0.2 + lifeRatio * 2.2;
        p.mesh.scale.set(scale, scale, scale);

        let alpha = 0.25;
        if (lifeRatio < 0.2) {
            alpha = (lifeRatio / 0.2) * 0.25; 
        } else {
            alpha = (1.0 - lifeRatio) * 0.25; 
        }
        p.mesh.material.opacity = alpha;
    });
}

// シロップ瓶
function createSyrupBottle(fluidColor) {
    const bottleGroup = new THREE.Group();

    const glassGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8);
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
        metalness: 0.1
    });
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.y = 0.11;
    bottleGroup.add(glass);

    const neckGeo = new THREE.CylinderGeometry(0.015, 0.04, 0.05, 8);
    const neck = new THREE.Mesh(neckGeo, glassMat);
    neck.position.y = 0.245;
    bottleGroup.add(neck);

    const capGeo = new THREE.CylinderGeometry(0.006, 0.015, 0.04, 8);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 0.285;
    bottleGroup.add(cap);

    const liquidGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.16, 8);
    const liquidMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(fluidColor),
        roughness: 0.2,
        metalness: 0.0
    });
    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.position.y = 0.08;
    bottleGroup.add(liquid);

    return bottleGroup;
}

// かき氷機
function createRetroIceShaver() {
    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }); 
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 0.9, roughness: 0.2 });

    const baseGeo = new THREE.BoxGeometry(0.24, 0.04, 0.24);
    const base = new THREE.Mesh(baseGeo, frameMat);
    base.position.y = 0.02;
    group.add(base);

    const pillarGeo = new THREE.BoxGeometry(0.03, 0.44, 0.03);
    const pL = new THREE.Mesh(pillarGeo, frameMat);
    pL.position.set(-0.1, 0.24, 0);
    group.add(pL);

    const pR = pL.clone();
    pR.position.x = 0.1;
    group.add(pR);

    const topGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10);
    const topBox = new THREE.Mesh(topGeo, frameMat);
    topBox.position.y = 0.48;
    group.add(topBox);

    const wheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10);
    const wheel = new THREE.Mesh(wheelGeo, metalMat);
    wheel.position.set(0.12, 0.48, 0);
    wheel.rotation.z = Math.PI / 2;
    group.add(wheel);

    const dishGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.04, 8);
    const dishMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const dish = new THREE.Mesh(dishGeo, dishMat);
    dish.position.y = 0.06;
    group.add(dish);

    const shavedIceGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const shavedIceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    const shavedIce = new THREE.Mesh(shavedIceGeo, shavedIceMat);
    shavedIce.position.y = 0.11;
    shavedIce.scale.set(1.0, 1.3, 1.0);
    group.add(shavedIce);

    return group;
}

// わたあめ袋 (レトロイラスト袋テクスチャの適用)
function createCottonCandy(colorHex, usePattern = false) {
    const group = new THREE.Group();

    const stickGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.5, 4);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xddb688 });
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.y = -0.15;
    group.add(stick);

    const cottonGeo = new THREE.SphereGeometry(0.2, 10, 10);
    let cottonMat;
    
    if (usePattern) {
        // イラスト付きテクスチャを貼り付ける
        const patternTex = createCottonCandyBagTexture(colorHex);
        cottonMat = new THREE.MeshStandardMaterial({
            map: patternTex,
            roughness: 0.90,
            metalness: 0.05
        });
    } else {
        cottonMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(colorHex),
            roughness: 0.98,
            metalness: 0.0
        });
    }
    
    const cotton = new THREE.Mesh(cottonGeo, cottonMat);
    cotton.position.y = 0.1;
    cotton.scale.set(1, 1.3, 1);
    cotton.castShadow = true;
    group.add(cotton);

    const hangerGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.3, 4);
    const hangerMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const hanger = new THREE.Mesh(hangerGeo, hangerMat);
    hanger.position.y = 0.35;
    group.add(hanger);

    return group;
}

// わたあめ袋用のレトロ可愛いイラストテクスチャ生成
function createCottonCandyBagTexture(baseColorHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // ベース色で塗りつぶし (半透明袋感を出す)
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, 256, 256);

    // わずかにグラデーション
    const grad = ctx.createRadialGradient(128, 128, 50, 128, 128, 120);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 星柄、天の川のイラストを描画
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 15; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 2 + Math.random() * 4;
        
        ctx.beginPath();
        // 4芒星を描く
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r*0.3, y - r*0.3);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x + r*0.3, y + r*0.3);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r*0.3, y + r*0.3);
        ctx.lineTo(x - r, y);
        ctx.lineTo(x - r*0.3, y - r*0.3);
        ctx.closePath();
        ctx.fill();
    }

    // レトロな「星」のキャラクターや文字
    ctx.fillStyle = "#facc15"; // ゴールド
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.lineWidth = 3;
    ctx.font = "bold 28px 'Noto Serif JP', serif";
    ctx.textAlign = "center";
    
    ctx.strokeText("わたがし", 128, 140);
    ctx.fillText("わたがし", 128, 140);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

// Canvasを使ったテキストテクスチャ生成
function createTextTexture(text, width = 128, height = 512, bgColor = "#ffffff", textColor = "#000000", isHorizontal = false) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
    ctx.lineWidth = Math.min(width, height) * 0.05;
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, width - ctx.lineWidth, height - ctx.lineWidth);

    ctx.fillStyle = textColor;
    ctx.font = `bold ${Math.min(width, height) * 0.6}px 'Noto Serif JP', serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isHorizontal) {
        ctx.fillText(text, width / 2, height / 2 + 2);
    } else {
        const chars = text.split('');
        const charCount = chars.length;
        const fontSize = Math.min(width, height / charCount) * 0.72;
        ctx.font = `bold ${fontSize}px 'Noto Serif JP', serif`;

        const startY = (height - (fontSize * charCount)) / 2 + fontSize / 2;
        chars.forEach((char, index) => {
            ctx.fillText(char, width / 2, startY + index * fontSize * 1.05);
        });
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
}

// 短冊を竹に追加
function addTanzakuToBamboo(bamboo, localPos, text, colorCode) {
    const tanzakuNode = new THREE.Group();
    tanzakuNode.position.copy(localPos);

    const stringGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.18, 4);
    const stringMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const strMesh = new THREE.Mesh(stringGeo, stringMat);
    strMesh.position.y = 0.09;
    tanzakuNode.add(strMesh);

    const width = 128;
    const height = 512;
    const textTex = createTextTexture(text, width, height, colorCode, "#0f0f15", false);
    
    const paperGeo = new THREE.BoxGeometry(0.12, 0.52, 0.004); 
    const paperMat = new THREE.MeshStandardMaterial({
        map: textTex,
        roughness: 0.7,
        metalness: 0.05
    });

    const paperMesh = new THREE.Mesh(paperGeo, paperMat);
    paperMesh.position.y = -0.26; 
    paperMesh.castShadow = true;
    tanzakuNode.add(paperMesh);

    tanzakuNode.userData = {
        swingSpeedX: 1.5 + Math.random() * 1.8,
        swingSpeedY: 1.0 + Math.random() * 1.2,
        swingSpeedZ: 1.8 + Math.random() * 2.0,
        swingOffsetX: Math.random() * 10,
        swingOffsetY: Math.random() * 10,
        swingOffsetZ: Math.random() * 10,
        swayRange: 0.12 + Math.random() * 0.16,
        paperMesh: paperMesh,
        scaleProgress: 0 
    };

    bamboo.add(tanzakuNode);
    tanzakus.push(tanzakuNode);
    
    return tanzakuNode;
}

// 7. 蛍（ホタル）
function createFireflies() {
    const fireflyCount = 35;
    const fireflyGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const fireflyMat = new THREE.MeshBasicMaterial({
        color: COLORS.fireflyGreen,
        transparent: true,
        opacity: 0.9
    });

    for (let i = 0; i < fireflyCount; i++) {
        const firefly = new THREE.Mesh(fireflyGeo, fireflyMat);
        
        const theta = Math.random() * Math.PI * 2;
        const radius = 3.0 + Math.random() * 12.0;
        const x = Math.cos(theta) * radius + (Math.random() - 0.5) * 4;
        const z = Math.sin(theta) * radius + (Math.random() - 0.5) * 4;
        const y = 0.5 + Math.random() * 3.5; 

        firefly.position.set(x, y, z);
        scene.add(firefly);

        firefly.userData = {
            basePos: new THREE.Vector3(x, y, z),
            noiseOffsetX: Math.random() * 100,
            noiseOffsetY: Math.random() * 100,
            noiseOffsetZ: Math.random() * 100,
            speed: 0.3 + Math.random() * 0.4,
            blinkSpeed: 1.2 + Math.random() * 2.0,
            blinkOffset: Math.random() * Math.PI * 2,
            scaleProgress: 1.0
        };

        fireflies.push(firefly);
    }
}

// 風で舞う笹の葉
function initFallingLeaves() {
    const leafMat = new THREE.MeshStandardMaterial({
        color: COLORS.bambooLeaf,
        roughness: 0.7,
        side: THREE.DoubleSide
    });
    
    const leafGeo = new THREE.ConeGeometry(0.05, 0.22, 4);
    leafGeo.scale(1.0, 1.0, 0.15); 

    const leafCount = 25;
    for (let i = 0; i < leafCount; i++) {
        const mesh = new THREE.Mesh(leafGeo, leafMat);
        mesh.castShadow = true;
        
        const x = (Math.random() - 0.5) * 25;
        const y = 1.0 + Math.random() * 6.0;
        const z = (Math.random() - 0.5) * 35;
        mesh.position.set(x, y, z);
        
        mesh.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );
        scene.add(mesh);

        activeFallingLeaves.push({
            mesh: mesh,
            wobbleSpeed: 2.0 + Math.random() * 3.0,
            wobbleOffset: Math.random() * 10,
            rotSpeedX: 1.0 + Math.random() * 2.0,
            rotSpeedY: 1.5 + Math.random() * 3.0,
            rotSpeedZ: 0.8 + Math.random() * 2.0,
            fallSpeed: 0.6 + Math.random() * 0.5,
            driftSpeedX: (Math.random() - 0.5) * 0.4
        });
    }
}

function updateFallingLeaves(delta) {
    const time = clock.getElapsedTime();
    
    activeFallingLeaves.forEach(p => {
        const windDriftZ = -windStrength * 2.8; 
        const driftX = p.driftSpeedX + Math.sin(time * p.wobbleSpeed + p.wobbleOffset) * 0.5;

        p.mesh.position.y -= p.fallSpeed * delta;
        p.mesh.position.z += windDriftZ * delta;
        p.mesh.position.x += driftX * delta;

        p.mesh.rotation.x += p.rotSpeedX * delta;
        p.mesh.rotation.y += p.rotSpeedY * delta;
        p.mesh.rotation.z += p.rotSpeedZ * delta;

        if (p.mesh.position.y <= 0.05 || Math.abs(p.mesh.position.z) > 40 || Math.abs(p.mesh.position.x) > 30) {
            const targetBamboo = bambooGroup[Math.floor(Math.random() * bambooGroup.length)];
            if (targetBamboo) {
                p.mesh.position.set(
                    targetBamboo.position.x + (Math.random() - 0.5) * 3.0,
                    4.0 + Math.random() * 2.5, 
                    targetBamboo.position.z + (Math.random() - 0.5) * 3.0
                );
                p.mesh.rotation.set(
                    Math.random() * Math.PI,
                    Math.random() * Math.PI,
                    Math.random() * Math.PI
                );
            }
        }
    });
}

// 参道の和風行灯
function createAndonLights() {
    const andonSpacing = 6.0;
    const startZ = -24;
    const endZ = 24;
    const andonOffsetOffset = 2.2; 

    for (let z = startZ; z <= endZ; z += andonSpacing) {
        const side = (Math.round((z - startZ) / andonSpacing) % 2 === 0) ? -1 : 1;
        const x = andonOffsetOffset * side;

        const andon = createSingleAndon();
        andon.position.set(x, 0, z);
        scene.add(andon);
    }
}

function createSingleAndon() {
    const group = new THREE.Group();
    
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x22150d, roughness: 0.9 }); 
    const paperMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(COLORS.andonPaper),
        emissive: new THREE.Color(0xffaa55),
        emissiveIntensity: 0.75, 
        roughness: 0.95,
        transparent: true,
        opacity: 0.88
    });

    const baseGeo = new THREE.BoxGeometry(0.24, 0.03, 0.24);
    const base = new THREE.Mesh(baseGeo, woodMat);
    base.position.y = 0.015;
    base.receiveShadow = true;
    group.add(base);

    const topCoverGeo = new THREE.BoxGeometry(0.24, 0.02, 0.24);
    const topCover = new THREE.Mesh(topCoverGeo, woodMat);
    topCover.position.y = 0.44;
    topCover.castShadow = true;
    group.add(topCover);

    const pillarGeo = new THREE.BoxGeometry(0.015, 0.42, 0.015);
    const offset = 0.105;
    
    const p1 = new THREE.Mesh(pillarGeo, woodMat);
    p1.position.set(-offset, 0.22, -offset);
    p1.castShadow = true;
    group.add(p1);

    const p2 = p1.clone(); p2.position.set(offset, 0.22, -offset); group.add(p2);
    const p3 = p1.clone(); p3.position.set(-offset, 0.22, offset); group.add(p3);
    const p4 = p1.clone(); p4.position.set(offset, 0.22, offset); group.add(p4);

    const paperBodyGeo = new THREE.BoxGeometry(0.20, 0.38, 0.20);
    const paperBody = new THREE.Mesh(paperBodyGeo, paperMat);
    paperBody.position.y = 0.22;
    paperBody.castShadow = true;
    paperBody.receiveShadow = true;
    group.add(paperBody);

    const andonLight = new THREE.PointLight(0xffaa44, 0.9, 5, 1.8);
    andonLight.position.set(0, 0.22, 0);
    andonLight.castShadow = false;
    group.add(andonLight);

    pointLightsToFlicker.push(andonLight);

    return group;
}

// 石灯籠の配置と作成
function createStoneLanterns() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5a5d64, roughness: 0.95, metalness: 0.05 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb044 });

    const coords = [
        // 鳥居の手前左右
        { x: -2.3, z: -15.5, scale: 0.82 },
        { x: 2.3, z: -15.5, scale: 0.82 },
        // 参道の途中（左右に点在）
        { x: -2.8, z: -5.0, scale: 0.75 },
        { x: 2.8, z: 5.0, scale: 0.75 },
        { x: -2.8, z: 12.0, scale: 0.75 }
    ];

    coords.forEach(c => {
        const lantern = createSingleStoneLantern(stoneMat, glowMat);
        lantern.position.set(c.x, 0, c.z);
        lantern.scale.set(c.scale, c.scale, c.scale);
        scene.add(lantern);
    });
}

function createSingleStoneLantern(stoneMat, glowMat) {
    const lantern = new THREE.Group();

    // 1. 基礎 (台座)
    const baseGeo = new THREE.CylinderGeometry(0.35, 0.38, 0.16, 6);
    const base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 0.08;
    base.castShadow = true;
    base.receiveShadow = true;
    lantern.add(base);

    // 2. 竿 (支柱)
    const pillarGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.7, 6);
    const pillar = new THREE.Mesh(pillarGeo, stoneMat);
    pillar.position.y = 0.51;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    lantern.add(pillar);

    // 3. 中台
    const platformGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.12, 6);
    const platform = new THREE.Mesh(platformGeo, stoneMat);
    platform.position.y = 0.92;
    platform.castShadow = true;
    platform.receiveShadow = true;
    lantern.add(platform);

    // 4. 火袋
    const fireBox = new THREE.Group();
    fireBox.position.y = 1.16;

    const fbFloorGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.04, 6);
    const fbFloor = new THREE.Mesh(fbFloorGeo, stoneMat);
    fbFloor.position.y = -0.16;
    fireBox.add(fbFloor);

    const fbCeilGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.04, 6);
    const fbCeil = new THREE.Mesh(fbCeilGeo, stoneMat);
    fbCeil.position.y = 0.16;
    fireBox.add(fbCeil);

    // 窓枠柱 (六角の四隅に配置)
    const pillarGeoFB = new THREE.BoxGeometry(0.04, 0.28, 0.04);
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 / 6) * i;
        const fPillar = new THREE.Mesh(pillarGeoFB, stoneMat);
        fPillar.position.set(Math.cos(angle) * 0.22, 0, Math.sin(angle) * 0.22);
        fPillar.rotation.y = -angle;
        fireBox.add(fPillar);
    }

    // 内側の明かり (発光球体)
    const fireGlowGeo = new THREE.SphereGeometry(0.07, 8, 8);
    const fireGlow = new THREE.Mesh(fireGlowGeo, glowMat);
    fireGlow.position.y = 0;
    fireBox.add(fireGlow);

    // PointLight (影なし、パフォーマンス優先)
    const light = new THREE.PointLight(0xffb044, 1.4, 6, 1.5);
    light.position.set(0, 0, 0);
    light.castShadow = false;
    fireBox.add(light);
    pointLightsToFlicker.push(light);

    lantern.add(fireBox);

    // 5. 笠 (屋根)
    const roofGeo = new THREE.CylinderGeometry(0.06, 0.42, 0.16, 6);
    const roof = new THREE.Mesh(roofGeo, stoneMat);
    roof.position.y = 1.42;
    roof.castShadow = true;
    lantern.add(roof);

    // 6. 宝珠 (頂部飾り)
    const jewelGeo = new THREE.ConeGeometry(0.07, 0.16, 6);
    const jewel = new THREE.Mesh(jewelGeo, stoneMat);
    jewel.position.y = 1.58;
    jewel.castShadow = true;
    lantern.add(jewel);

    return lantern;
}

// 苔むした岩の作成
function createMossyRocks() {
    const coords = [
        // 小川のほとり
        { x: 2.4, z: 8.0, radius: 0.65, scaleY: 0.7 },
        { x: 4.8, z: 4.0, radius: 0.45, scaleY: 1.0 },
        { x: 2.5, z: -2.0, radius: 0.8, scaleY: 0.55 },
        { x: 4.9, z: -8.0, radius: 0.55, scaleY: 0.8 },
        { x: 2.6, z: -14.0, radius: 0.7, scaleY: 0.6 },
        // 竹の根元付近
        { x: -6.5, z: 10.0, radius: 0.5, scaleY: 0.85 },
        { x: 6.8, z: 6.0, radius: 0.45, scaleY: 0.75 },
        { x: -7.0, z: -6.0, radius: 0.6, scaleY: 0.7 },
        // 鳥居の脇
        { x: -3.8, z: -19.0, radius: 0.75, scaleY: 0.8 },
        { x: 3.8, z: -19.0, radius: 0.75, scaleY: 0.8 }
    ];

    coords.forEach(c => {
        const geom = new THREE.DodecahedronGeometry(c.radius, 1);
        
        // 頂点にノイズ変位を加えてゴツゴツ感を出す
        const pos = geom.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            
            pos.setXYZ(
                i,
                x + (Math.random() - 0.5) * c.radius * 0.18,
                y + (Math.random() - 0.5) * c.radius * 0.18,
                z + (Math.random() - 0.5) * c.radius * 0.18
            );
        }
        geom.computeVertexNormals();

        // 頂点カラー：法線が上向き(Y > 0.15)なら苔の深緑、それ以外は岩のグレー
        const colors = [];
        const posUpdated = geom.attributes.position;
        const norm = geom.attributes.normal;
        
        for (let i = 0; i < posUpdated.count; i++) {
            const ny = norm.getY(i);
            
            if (ny > 0.15) {
                // 苔の緑 (明暗バリエーション付き)
                const greenVari = 0.08 * Math.random();
                colors.push(0.08 + greenVari, 0.28 + greenVari, 0.10 + greenVari);
            } else {
                // 石のグレー (明暗バリエーション付き)
                const greyVari = 0.05 * Math.random();
                colors.push(0.35 + greyVari, 0.36 + greyVari, 0.38 + greyVari);
            }
        }
        geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        const mat = new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.96,
            metalness: 0.04
        });

        const rock = new THREE.Mesh(geom, mat);
        rock.position.set(c.x, c.radius * c.scaleY * 0.4, c.z); // 少し地面に埋める
        rock.scale.set(1.0, c.scaleY, 1.0);
        rock.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );
        rock.castShadow = true;
        rock.receiveShadow = true;

        scene.add(rock);
    });
}

// 1. お休み処（赤い和傘と縁台ベンチ）
function createRestArea() {
    const group = new THREE.Group();
    // 参道脇の座標
    group.position.set(-3.5, 0, 4.0);
    group.rotation.y = Math.PI / 6; // 参道に向けて少し斜めにする

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x22150c, roughness: 0.85 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xa81c1c, roughness: 0.9 }); // 赤い毛氈
    const umbrellaRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8, side: THREE.DoubleSide });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xddb688, roughness: 0.7 }); // 竹の骨組み

    // --- 縁台（ベンチ） ---
    const benchGroup = new THREE.Group();
    
    // 天板 (赤い毛氈カバー)
    const boardGeo = new THREE.BoxGeometry(1.8, 0.08, 0.75);
    const board = new THREE.Mesh(boardGeo, redMat);
    board.position.y = 0.42;
    board.castShadow = true;
    board.receiveShadow = true;
    benchGroup.add(board);

    // 足 (4本、黒っぽい木)
    const legGeo = new THREE.BoxGeometry(0.08, 0.42, 0.08);
    const legs = [
        { x: -0.8, z: -0.28 },
        { x: 0.8, z: -0.28 },
        { x: -0.8, z: 0.28 },
        { x: 0.8, z: 0.28 }
    ];
    legs.forEach(pos => {
        const leg = new THREE.Mesh(legGeo, woodMat);
        leg.position.set(pos.x, 0.21, pos.z);
        leg.castShadow = true;
        leg.receiveShadow = true;
        benchGroup.add(leg);
    });
    group.add(benchGroup);

    // --- 野点傘（赤い和傘） ---
    const umbrellaGroup = new THREE.Group();
    // ベンチの後ろから斜めに立てかけるように配置
    umbrellaGroup.position.set(-0.2, 0, -0.45);
    umbrellaGroup.rotation.z = -0.08; // わずかに傾ける
    umbrellaGroup.rotation.x = -0.06;

    // 傘の柄（棒）
    const poleGeo = new THREE.CylinderGeometry(0.015, 0.015, 2.6, 8);
    const pole = new THREE.Mesh(poleGeo, woodMat);
    pole.position.y = 1.3;
    pole.castShadow = true;
    umbrellaGroup.add(pole);

    // 傘布 (平たい円錐)
    const coneGeo = new THREE.ConeGeometry(0.9, 0.25, 20, 1, true); // オープンコーンにして裏が見えるように
    const cone = new THREE.Mesh(coneGeo, umbrellaRedMat);
    cone.position.y = 2.45;
    cone.castShadow = true;
    umbrellaGroup.add(cone);

    // 傘の中央の頂部飾り
    const capGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8);
    const cap = new THREE.Mesh(capGeo, woodMat);
    cap.position.y = 2.6;
    umbrellaGroup.add(cap);

    // 竹の骨組み (見上げクオリティ用、裏側に放射状のスポーク)
    const boneCount = 18;
    const boneGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.92, 4);
    for (let i = 0; i < boneCount; i++) {
        const angle = (Math.PI * 2 / boneCount) * i;
        const bone = new THREE.Mesh(boneGeo, boneMat);
        
        // 放射状に配置し、少し斜めに傾けて傘の内側に沿わせる
        bone.position.set(Math.cos(angle) * 0.44, 2.38, Math.sin(angle) * 0.44);
        bone.rotation.y = -angle;
        bone.rotation.z = 0.26; // 傘の傾斜に合わせる
        
        umbrellaGroup.add(bone);
    }
    group.add(umbrellaGroup);

    scene.add(group);
}

// 2. おみくじ結び所
function createOmikujiStation() {
    const group = new THREE.Group();
    group.position.set(-4.8, 0, -14.0);
    group.rotation.y = Math.PI / 2; // 参道に面するように回転

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x472f22, roughness: 0.85 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }); // おみくじ紙
    const stringMat = new THREE.MeshBasicMaterial({ color: 0x888888 }); // 横糸

    // --- 木製フレーム ---
    // 左右の柱
    const pillarGeo = new THREE.BoxGeometry(0.08, 1.7, 0.08);
    const pillarL = new THREE.Mesh(pillarGeo, woodMat);
    pillarL.position.set(-0.8, 0.85, 0);
    pillarL.castShadow = true;
    pillarL.receiveShadow = true;
    group.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 0.8;
    group.add(pillarR);

    // 横梁 (上中下の3本)
    const beamGeo = new THREE.BoxGeometry(1.68, 0.05, 0.05);
    const beamT = new THREE.Mesh(beamGeo, woodMat);
    beamT.position.set(0, 1.6, 0);
    beamT.castShadow = true;
    group.add(beamT);

    const beamM = beamT.clone(); beamM.position.y = 1.0; group.add(beamM);
    const beamB = beamT.clone(); beamB.position.y = 0.4; group.add(beamB);

    // 和風の三角屋根
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 1.68, 0);

    const roofBoardGeo = new THREE.BoxGeometry(1.0, 0.02, 0.22);
    
    const roofL = new THREE.Mesh(roofBoardGeo, woodMat);
    roofL.position.set(-0.4, 0.1, 0);
    roofL.rotation.z = 0.28; // 傾斜
    roofGroup.add(roofL);

    const roofR = new THREE.Mesh(roofBoardGeo, woodMat);
    roofR.position.set(0.4, 0.1, 0);
    roofR.rotation.z = -0.28;
    roofGroup.add(roofR);

    group.add(roofGroup);

    // --- 横紐 (おみくじを結びつけるライン。梁の間に配置)
    const stringGeo = new THREE.CylinderGeometry(0.002, 0.002, 1.58, 4);
    const heights = [0.55, 0.7, 0.85, 1.15, 1.3, 1.45];
    
    heights.forEach(h => {
        const str = new THREE.Mesh(stringGeo, stringMat);
        str.position.set(0, h, 0);
        str.rotation.z = Math.PI / 2; // 横向きにする
        group.add(str);

        // 各紐におみくじをランダムに配置 (合計60本ほど配置)
        const paperCount = 8 + Math.floor(Math.random() * 5);
        const paperGeo = new THREE.BoxGeometry(0.015, 0.08, 0.015);
        for (let i = 0; i < paperCount; i++) {
            const paper = new THREE.Mesh(paperGeo, paperMat);
            
            // 紐沿いの位置
            const xPos = -0.7 + (1.4 * (i / (paperCount - 1))) + (Math.random() - 0.5) * 0.08;
            // 結ばれて折れ曲がったり、垂れ下がったりした表現
            const rotX = (Math.random() - 0.5) * 1.5;
            const rotY = Math.random() * Math.PI;
            const rotZ = Math.PI / 4 + (Math.random() - 0.5) * 0.8;
            
            paper.position.set(xPos, h + (Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02);
            paper.rotation.set(rotX, rotY, rotZ);
            
            group.add(paper);
        }
    });

    scene.add(group);
}

// 3. 絵馬掛け
function createEmaBoard() {
    const group = new THREE.Group();
    group.position.set(4.8, 0, -14.0);
    group.rotation.y = -Math.PI / 2; // 参道に面するように回転

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3c27, roughness: 0.85 });
    const stringMat = new THREE.MeshStandardMaterial({ color: 0xaa2222 }); // 赤い紐

    // --- 木製フレーム ---
    const pillarGeo = new THREE.BoxGeometry(0.08, 1.7, 0.08);
    const pillarL = new THREE.Mesh(pillarGeo, woodMat);
    pillarL.position.set(-0.8, 0.85, 0);
    pillarL.castShadow = true;
    pillarL.receiveShadow = true;
    group.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 0.8;
    group.add(pillarR);

    // 絵馬ぶら下げ用の横棒
    const beamGeo = new THREE.BoxGeometry(1.68, 0.05, 0.05);
    const beamTop = new THREE.Mesh(beamGeo, woodMat);
    beamTop.position.set(0, 1.5, 0);
    beamTop.castShadow = true;
    group.add(beamTop);

    const beamMid = beamTop.clone();
    beamMid.position.y = 0.95;
    group.add(beamMid);

    // 和風の三角屋根
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 1.68, 0);
    const roofBoardGeo = new THREE.BoxGeometry(1.0, 0.02, 0.22);
    
    const roofL = new THREE.Mesh(roofBoardGeo, woodMat);
    roofL.position.set(-0.4, 0.1, 0);
    roofL.rotation.z = 0.28;
    roofGroup.add(roofL);

    const roofR = new THREE.Mesh(roofBoardGeo, woodMat);
    roofR.position.set(0.4, 0.1, 0);
    roofR.rotation.z = -0.28;
    roofGroup.add(roofR);

    group.add(roofGroup);

    // --- 絵馬（木札）の作成と配置 ---
    const emaWords = ["家内安全", "身体健全", "商売繁盛", "合格祈願", "縁結び", "心願成就"];
    const hangHeights = [1.32, 0.77]; // 横棒の下に吊るす高さ

    // 絵馬の五角形 Shape
    const w = 0.14; // 絵馬幅
    const h = 0.095; // 絵馬高さ
    const pt = 0.03; // 屋根の頂点の高さ
    
    const shape = new THREE.Shape();
    shape.moveTo(-w/2, -h/2);
    shape.lineTo(w/2, -h/2);
    shape.lineTo(w/2, h/2);
    shape.lineTo(0, h/2 + pt);
    shape.lineTo(-w/2, h/2);
    shape.closePath();

    // 立体的にするために少し厚みを持たせる
    const extrudeSettings = { depth: 0.008, bevelEnabled: false };
    const emaGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // 中心を調整
    emaGeo.center();

    hangHeights.forEach((hPos, hIdx) => {
        const count = 5; // 各段に5枚
        for (let i = 0; i < count; i++) {
            const word = emaWords[(hIdx * count + i) % emaWords.length];
            const emaTex = createEmaTexture(word);
            const emaMat = new THREE.MeshStandardMaterial({
                map: emaTex,
                roughness: 0.8,
                metalness: 0.05
            });

            // 絵馬グループ（吊り紐と木札 of Ema）
            const singleEma = new THREE.Group();
            
            // 木札
            const board = new THREE.Mesh(emaGeo, emaMat);
            board.position.y = -0.065; // 紐の分だけ下げる
            board.castShadow = true;
            singleEma.add(board);

            // 吊り紐 (赤い細い糸)
            const stringGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.06, 4);
            const stringMesh = new THREE.Mesh(stringGeo, stringMat);
            stringMesh.position.y = -0.015;
            singleEma.add(stringMesh);

            // 位置設定
            const xOffset = -0.55 + (1.1 * (i / (count - 1))) + (Math.random() - 0.5) * 0.04;
            singleEma.position.set(xOffset, hPos, (Math.random() - 0.5) * 0.01);
            
            // 短冊と同じなびきロジックを使って風で揺らすために、userDataをセット
            singleEma.userData = {
                swingOffsetX: Math.random() * 100,
                swingOffsetY: Math.random() * 100,
                swingOffsetZ: Math.random() * 100,
                swingSpeedX: 1.2 + Math.random() * 1.0,
                swingSpeedY: 1.0 + Math.random() * 0.8,
                swingSpeedZ: 1.5 + Math.random() * 1.2,
                swayRange: 0.08 + Math.random() * 0.06, // 重みがあるため短冊より揺れを小さく
                scaleProgress: 1.0 // 最初から出現した状態
            };

            group.add(singleEma);
            // 風揺れシステム（tanzakus）に追加して自動でなびかせる！
            tanzakus.push(singleEma);
        }
    });

    scene.add(group);
}

// 絵馬用 Canvas テクスチャ
function createEmaTexture(word) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    
    // 木目調のベージュ色で塗りつぶし
    ctx.fillStyle = "#e8cba0";
    ctx.fillRect(0, 0, 128, 128);
    
    // わずかにグラデーションで木目の陰影感を出す
    const grad = ctx.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    
    // 赤い額縁枠
    ctx.strokeStyle = "#991b1b";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 116, 116);
    
    // 手書き風文字を描画
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 22px 'Noto Serif JP', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // 縦書きにするため、一文字ずつ描画
    const chars = word.split("");
    const charSpacing = 24;
    const startY = 64 - ((chars.length - 1) * charSpacing) / 2;
    
    chars.forEach((char, idx) => {
        ctx.fillText(char, 64, startY + idx * charSpacing);
    });
    
    // 朱色の「祈願」スタンプを押す
    ctx.fillStyle = "rgba(185, 28, 28, 0.65)";
    ctx.beginPath();
    ctx.arc(95, 95, 12, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("叶", 95, 95);
    
    return new THREE.CanvasTexture(canvas);
}

// 流れ星のきらめく火花トレイル用配列
let starSparks = [];

// 流れ星の軌跡に沿ってきらめく火花を生成
function createStarSpark(pos) {
    // わずかにランダムな大きさの球体
    const size = 0.05 + Math.random() * 0.07;
    const geom = new THREE.SphereGeometry(size, 4, 4);
    const mat = new THREE.MeshBasicMaterial({
        color: 0xfff3cc, // 温かみのあるゴールド
        transparent: true,
        opacity: 0.95
    });
    const spark = new THREE.Mesh(geom, mat);
    spark.position.copy(pos);
    scene.add(spark);

    starSparks.push({
        mesh: spark,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.3, // 短い寿命
        velocity: new THREE.Vector3(
            (Math.random() - 0.5) * 0.25,
            -0.45 - Math.random() * 0.45, // 重力で少し落下する
            (Math.random() - 0.5) * 0.25
        )
    });
}

// 流れ星のトレイルの更新
function updateStarSparks(delta) {
    for (let i = starSparks.length - 1; i >= 0; i--) {
        const sp = starSparks[i];
        sp.age += delta;

        if (sp.age >= sp.maxAge) {
            scene.remove(sp.mesh);
            sp.mesh.geometry.dispose();
            sp.mesh.material.dispose();
            starSparks.splice(i, 1);
            continue;
        }

        // 移動と落下
        sp.mesh.position.addScaledVector(sp.velocity, delta);
        // 減速
        sp.velocity.multiplyScalar(0.96);

        // フェードアウトと縮小
        const lifeRatio = sp.age / sp.maxAge;
        sp.mesh.material.opacity = (1.0 - lifeRatio) * 0.95;
        const scale = 1.0 - lifeRatio;
        sp.mesh.scale.set(scale, scale, scale);
    }
}

// 狛犬（こまいぬ）の配置と作成
function createKomainu() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5a5d64, roughness: 0.95, metalness: 0.05 });

    // 鳥居の左右手前（石灯籠の横）に配置
    const coords = [
        { x: -2.3, z: -13.5, rot: Math.PI / 12, isOpen: true }, // 左側: 阿形(口を開く)
        { x: 2.3, z: -13.5, rot: -Math.PI / 12, isOpen: false } // 右側: 吽形(口を閉じる)
    ];

    coords.forEach(c => {
        const komainu = createSingleKomainu(stoneMat, c.isOpen);
        komainu.position.set(c.x, 0, c.z);
        komainu.rotation.y = c.rot;
        komainu.scale.set(0.68, 0.68, 0.68);
        scene.add(komainu);
    });
}

function createSingleKomainu(stoneMat, isOpen) {
    const group = new THREE.Group();

    // 1. 台座
    const pedestalGeo = new THREE.BoxGeometry(0.6, 0.35, 0.6);
    const pedestal = new THREE.Mesh(pedestalGeo, stoneMat);
    pedestal.position.y = 0.175;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    group.add(pedestal);

    // 2. 胴体
    const bodyGeo = new THREE.BoxGeometry(0.32, 0.38, 0.45);
    const body = new THREE.Mesh(bodyGeo, stoneMat);
    body.position.set(0, 0.54, -0.05);
    body.castShadow = true;
    group.add(body);

    // 胸・前足
    const chestGeo = new THREE.BoxGeometry(0.32, 0.4, 0.2);
    const chest = new THREE.Mesh(chestGeo, stoneMat);
    chest.position.set(0, 0.55, 0.12);
    group.add(chest);

    const legGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.42, 6);
    const legFL = new THREE.Mesh(legGeo, stoneMat);
    legFL.position.set(-0.11, 0.21, 0.15);
    legFL.castShadow = true;
    group.add(legFL);

    const legFR = legFL.clone();
    legFR.position.x = 0.11;
    group.add(legFR);

    // 後ろ足 (座りポーズ用に曲げる)
    const legBGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const legBL = new THREE.Mesh(legBGeo, stoneMat);
    legBL.position.set(-0.15, 0.4, -0.16);
    legBL.scale.set(1, 1.4, 1.4);
    group.add(legBL);

    const legBR = legBL.clone();
    legBR.position.x = 0.15;
    group.add(legBR);

    // 3. 頭部
    const headGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const head = new THREE.Mesh(headGeo, stoneMat);
    head.position.set(0, 0.82, 0.1);
    head.castShadow = true;
    group.add(head);

    // 鼻・顎
    const snoutGeo = new THREE.BoxGeometry(0.2, 0.12, 0.12);
    const snout = new THREE.Mesh(snoutGeo, stoneMat);
    snout.position.set(0, 0.80, 0.23);
    group.add(snout);

    if (isOpen) {
        // 阿形: 口を開ける (黒い凹み)
        const mouthGeo = new THREE.BoxGeometry(0.14, 0.05, 0.04);
        const mouthMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        const mouth = new THREE.Mesh(mouthGeo, mouthMat);
        mouth.position.set(0, 0.76, 0.26);
        group.add(mouth);
    }

    // 耳 (左右)
    const earGeo = new THREE.ConeGeometry(0.05, 0.1, 4);
    const earL = new THREE.Mesh(earGeo, stoneMat);
    earL.position.set(-0.12, 0.98, 0.08);
    earL.rotation.z = 0.3;
    group.add(earL);

    const earR = earL.clone();
    earR.position.x = 0.12;
    earR.rotation.z = -0.3;
    group.add(earR);

    // たてがみの巻き毛 (球体を体にちりばめてゴツゴツ感を表現)
    const hairGeo = new THREE.SphereGeometry(0.05, 5, 5);
    const hairPositions = [
        { x: -0.15, y: 0.75, z: 0.02 },
        { x: 0.15, y: 0.75, z: 0.02 },
        { x: -0.16, y: 0.65, z: -0.1 },
        { x: 0.16, y: 0.65, z: -0.1 },
        { x: 0, y: 0.92, z: 0.0 }, // 頭のてっぺん
        { x: 0, y: 0.70, z: -0.18 } // 背中のたてがみ
    ];
    hairPositions.forEach(p => {
        const hair = new THREE.Mesh(hairGeo, stoneMat);
        hair.position.set(p.x, p.y, p.z);
        group.add(hair);
    });

    // 尻尾 (上に巻き上げるような形状)
    const tailGeo = new THREE.SphereGeometry(0.08, 6, 6);
    tailGeo.scale(0.8, 2.2, 1.0);
    const tail = new THREE.Mesh(tailGeo, stoneMat);
    tail.position.set(0, 0.68, -0.26);
    tail.rotation.x = -0.4;
    tail.castShadow = true;
    group.add(tail);

    return group;
}

// --- 新設：わたあめ屋台のお面掛け ---
function createMaskRack(stall) {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(1.22, 1.05, 0.42);
    rackGroup.rotation.y = -Math.PI / 4.5;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3d2010, roughness: 0.85 });
    const plasticMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.1 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

    // 格子網フレーム
    const frameGeo = new THREE.BoxGeometry(0.5, 0.75, 0.02);
    const frame = new THREE.Mesh(frameGeo, woodMat);
    frame.castShadow = true;
    rackGroup.add(frame);

    // 1. きつね面
    const foxGroup = new THREE.Group();
    foxGroup.position.set(-0.13, 0.14, 0.025);
    
    const foxFaceGeo = new THREE.SphereGeometry(0.075, 10, 10);
    foxFaceGeo.scale(0.8, 1.15, 0.45);
    const foxFace = new THREE.Mesh(foxFaceGeo, plasticMat);
    foxGroup.add(foxFace);

    const earGeo = new THREE.ConeGeometry(0.02, 0.05, 4);
    const earL = new THREE.Mesh(earGeo, redMat);
    earL.position.set(-0.035, 0.08, 0.01);
    earL.rotation.z = 0.2;
    foxGroup.add(earL);

    const earR = earL.clone();
    earR.position.x = 0.035;
    earR.rotation.z = -0.2;
    foxGroup.add(earR);

    const noseGeo = new THREE.SphereGeometry(0.008, 4, 4);
    const nose = new THREE.Mesh(noseGeo, blackMat);
    nose.position.set(0, -0.035, 0.042);
    foxGroup.add(nose);
    rackGroup.add(foxGroup);

    // 2. 天狗面
    const tenguGroup = new THREE.Group();
    tenguGroup.position.set(0.13, 0.14, 0.025);

    const tenguFaceMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.35 });
    const tenguFaceGeo = new THREE.SphereGeometry(0.075, 10, 10);
    tenguFaceGeo.scale(0.8, 1.15, 0.45);
    const tenguFace = new THREE.Mesh(tenguFaceGeo, tenguFaceMat);
    tenguGroup.add(tenguFace);

    const noseLongGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.11, 6);
    const noseLong = new THREE.Mesh(noseLongGeo, tenguFaceMat);
    noseLong.position.set(0, 0, 0.075);
    noseLong.rotation.x = Math.PI / 2;
    tenguGroup.add(noseLong);
    rackGroup.add(tenguGroup);

    // 3. ひょっとこ面
    const hyotGroup = new THREE.Group();
    hyotGroup.position.set(0, -0.15, 0.025);

    const hyotFaceGeo = new THREE.SphereGeometry(0.075, 10, 10);
    hyotFaceGeo.scale(0.85, 1.08, 0.45);
    const hyotFace = new THREE.Mesh(hyotFaceGeo, plasticMat);
    hyotGroup.add(hyotFace);

    const mouthGeo = new THREE.SphereGeometry(0.015, 6, 6);
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(-0.015, -0.04, 0.042);
    hyotGroup.add(mouth);

    const eyeGeo = new THREE.SphereGeometry(0.007, 4, 4);
    const eyeL = new THREE.Mesh(eyeGeo, blackMat);
    eyeL.position.set(-0.026, 0.02, 0.04);
    hyotGroup.add(eyeL);
    const eyeR = eyeL.clone();
    eyeR.position.set(0.026, 0.02, 0.04);
    hyotGroup.add(eyeR);
    rackGroup.add(hyotGroup);

    stall.add(rackGroup);
}

// --- 新設：拝殿（神殿）と賽銭箱 ---
let saisenBoxMesh; // プレイヤーの距離測定用
let isWorshiping = false; // 重複インタラクション防止

function createShrineHall() {
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(0, 0, -34.0); // 鳥居(z=-28)の奥

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.95 });
    const redMat = new THREE.MeshStandardMaterial({ color: COLORS.toriiRed, roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.25 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3d2010, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1d3d2c, roughness: 0.8 }); // 銅板葺き屋根風(深緑)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

    // 1. 基壇 (石造りの土台)
    const baseGeo = new THREE.BoxGeometry(4.8, 0.4, 3.8);
    const base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 0.2;
    base.receiveShadow = true;
    shrineGroup.add(base);

    // 石段 (階段)
    const stepGeo = new THREE.BoxGeometry(1.6, 0.2, 0.5);
    const step = new THREE.Mesh(stepGeo, stoneMat);
    step.position.set(0, 0.1, 2.15);
    step.receiveShadow = true;
    shrineGroup.add(step);

    // 2. 本殿正面壁
    const wallGeo = new THREE.BoxGeometry(4.0, 2.5, 0.08);
    const wall = new THREE.Mesh(wallGeo, redMat);
    wall.position.set(0, 1.65, -0.6);
    wall.castShadow = true;
    shrineGroup.add(wall);

    // 和風の引き戸 (格子戸の表現、白い面に細い木枠を配置)
    const doorBackGeo = new THREE.BoxGeometry(2.0, 1.8, 0.02);
    const doorBack = new THREE.Mesh(doorBackGeo, whiteMat);
    doorBack.position.set(0, 1.3, -0.54);
    shrineGroup.add(doorBack);

    // 引き戸の格子 (縦横の格子)
    const gridCount = 5;
    const gridGeoV = new THREE.BoxGeometry(0.015, 1.8, 0.01);
    for (let i = 0; i < gridCount; i++) {
        const xOffset = -0.9 + 1.8 * (i / (gridCount - 1));
        const gridBar = new THREE.Mesh(gridGeoV, woodMat);
        gridBar.position.set(xOffset, 1.3, -0.52);
        shrineGroup.add(gridBar);
    }
    const gridGeoH = new THREE.BoxGeometry(2.0, 0.015, 0.01);
    for (let i = 0; i < 5; i++) {
        const yOffset = 0.4 + 1.8 * (i / 4);
        const gridBar = new THREE.Mesh(gridGeoH, woodMat);
        gridBar.position.set(0, yOffset, -0.52);
        shrineGroup.add(gridBar);
    }

    // 3. 朱い丸柱 (左右2本)
    const pillarGeo = new THREE.CylinderGeometry(0.14, 0.14, 2.5, 10);
    const pillarL = new THREE.Mesh(pillarGeo, redMat);
    pillarL.position.set(-1.8, 1.65, 0.8);
    pillarL.castShadow = true;
    shrineGroup.add(pillarL);

    const pillarR = pillarL.clone();
    pillarR.position.x = 1.8;
    shrineGroup.add(pillarR);

    // 4. 大屋根 (反りのある拝殿屋根)
    const roofGroup = new THREE.Group();
    roofGroup.position.set(0, 2.9, 0.6);

    const mainRoofGeo = new THREE.BoxGeometry(5.4, 0.15, 4.4);
    const mainRoof = new THREE.Mesh(mainRoofGeo, roofMat);
    mainRoof.rotation.x = 0.16; // 前傾
    mainRoof.castShadow = true;
    roofGroup.add(mainRoof);

    // 屋根の上の装飾 (千木・鰹木風)
    const ridgeGeo = new THREE.BoxGeometry(4.2, 0.22, 0.22);
    const ridge = new THREE.Mesh(ridgeGeo, goldMat);
    ridge.position.set(0, 0.45, -1.2);
    roofGroup.add(ridge);

    shrineGroup.add(roofGroup);

    // 5. 大きな鈴（本坪鈴）と紅白の鈴紐
    const bellGroup = new THREE.Group();
    bellGroup.position.set(0, 2.65, 1.0); // 軒下中央

    // 本坪鈴 (金色の球体)
    const bellGeo = new THREE.SphereGeometry(0.15, 10, 10);
    const bell = new THREE.Mesh(bellGeo, goldMat);
    bell.castShadow = true;
    bellGroup.add(bell);

    // 紅白の鈴紐 (細長い円柱)
    const ropeGeo = new THREE.CylinderGeometry(0.016, 0.016, 1.6, 6);
    const ropeMat2 = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.95 }); // 赤い紐
    const rope = new THREE.Mesh(ropeGeo, ropeMat2);
    rope.position.y = -0.8;
    bellGroup.add(rope);

    shrineGroup.add(bellGroup);

    // --- 6. 賽銭箱（さいせんばこ）の作成 ---
    const saisenGroup = new THREE.Group();
    saisenGroup.position.set(0, 0.4, 1.5); // 基壇の正面中央

    // 賽銭箱本体 (濃い木目)
    const saisenBoxGeo = new THREE.BoxGeometry(0.9, 0.56, 0.55);
    saisenBoxMesh = new THREE.Mesh(saisenBoxGeo, woodMat);
    saisenBoxMesh.castShadow = true;
    saisenBoxMesh.receiveShadow = true;
    saisenGroup.add(saisenBoxMesh);

    // 前面「奉納」プレート
    const plateGeo = new THREE.PlaneGeometry(0.5, 0.24);
    const saisenTex = createSaisenTextTexture();
    const plateMat = new THREE.MeshStandardMaterial({ map: saisenTex, roughness: 0.8 });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, 0.05, 0.28);
    saisenGroup.add(plate);

    // 上部スノコ格子 (木製の細長い棒)
    const slatGeo = new THREE.BoxGeometry(0.82, 0.02, 0.02);
    for (let i = 0; i < 7; i++) {
        const zOffset = -0.22 + 0.44 * (i / 6);
        const slat = new THREE.Mesh(slatGeo, woodMat);
        slat.position.set(0, 0.285, zOffset);
        saisenGroup.add(slat);
    }

    shrineGroup.add(saisenGroup);
    scene.add(shrineGroup);

    // イベントリスナー登録 (お賽銭ボタンクリック)
    document.getElementById('saisen-btn').addEventListener('click', performWorship);
}

// 賽銭箱文字「奉納」 Canvas
function createSaisenTextTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // 賽銭箱と親和性の高い暗い木目色背景
    ctx.fillStyle = "#3d2010";
    ctx.fillRect(0, 0, 256, 128);

    // 木目風のグラデーション
    const grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // 金色の太枠
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 236, 108);

    // 白字で「奉納」
    ctx.fillStyle = "#fdf6e2";
    ctx.font = "bold 56px 'Noto Serif JP', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("奉納", 128, 64);

    return new THREE.CanvasTexture(canvas);
}

// --- 参拝インタラクション処理 ---
function performWorship() {
    if (isWorshiping) return;
    isWorshiping = true;

    // UIプロンプトを隠す
    document.getElementById('saisen-prompt').classList.add('hidden');

    // Web Audio SEの再生
    playSaisenSounds();
}

function playSaisenSounds() {
    if (!audioCtx || audioCtx.state !== 'running') {
        // 音声が使えない場合は視覚演出のみ即座に開始
        startWorshipVisuals();
        return;
    }

    const now = audioCtx.currentTime;

    // 1. お賽銭の投入音
    const coinGain = audioCtx.createGain();
    coinGain.gain.setValueAtTime(0.0, now);
    coinGain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    coinGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    coinGain.connect(audioCtx.destination);

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1900, now);
    osc1.frequency.exponentialRampToValueAtTime(1400, now + 0.25);
    osc1.connect(coinGain);
    osc1.start(now);
    osc1.stop(now + 0.3);

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(900, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(300, now + 0.35);
    osc2.connect(coinGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.4);

    // 2. 本坪鈴の音 (ガラガラ…)
    setTimeout(() => {
        const bellGain = audioCtx.createGain();
        bellGain.gain.setValueAtTime(0.0, audioCtx.currentTime);
        bellGain.gain.linearRampToValueAtTime(0.24, audioCtx.currentTime + 0.08);
        bellGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.6);
        bellGain.connect(audioCtx.destination);

        const bellFrequencies = [280, 420, 560, 840];
        bellFrequencies.forEach((f, idx) => {
            const bellOsc = audioCtx.createOscillator();
            bellOsc.type = 'sine';
            bellOsc.frequency.setValueAtTime(f, audioCtx.currentTime);
            
            const lfo = audioCtx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(12, audioCtx.currentTime);
            const lfoGain = audioCtx.createGain();
            lfoGain.gain.setValueAtTime(15, audioCtx.currentTime);
            
            lfo.connect(lfoGain);
            lfoGain.connect(bellOsc.frequency);
            
            bellOsc.connect(bellGain);
            
            lfo.start(audioCtx.currentTime);
            bellOsc.start(audioCtx.currentTime);
            
            lfo.stop(audioCtx.currentTime + 1.6);
            bellOsc.stop(audioCtx.currentTime + 1.6);
        });
    }, 450);

    // 3. 視覚演出の開始
    setTimeout(startWorshipVisuals, 600);
}

function startWorshipVisuals() {
    const overlay = document.getElementById('worship-overlay');
    const stepsText = document.getElementById('worship-steps');
    const wishText = document.getElementById('worship-wish');

    overlay.classList.remove('hidden');
    void overlay.offsetWidth; 
    overlay.classList.add('visible');

    // 1. 二礼
    stepsText.innerText = "二礼 (お辞儀)...";
    
    // 2. 二拍手
    setTimeout(() => {
        stepsText.innerText = "二拍手 (パン、パン)...";
        if (audioCtx && audioCtx.state === 'running') {
            playClapSound();
            setTimeout(playClapSound, 320);
        }
    }, 1800);

    // 3. 一礼・祈願
    setTimeout(() => {
        stepsText.innerText = "一礼 (お祈り)...";
        wishText.innerText = "「大切な人が健康で幸せでありますように」";
    }, 3600);

    // 4. 明転 ＆ お祝い花火
    setTimeout(() => {
        overlay.classList.remove('visible');
        setTimeout(() => {
            overlay.classList.add('hidden');
            wishText.innerText = "願いが天の川へ届きますように...";
            isWorshiping = false;

            // お祝い花火
            triggerCelebrationFirework();
        }, 1000);
    }, 5800);
}

function playClapSound() {
    const now = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    gain.connect(audioCtx.destination);

    const bufferSize = audioCtx.sampleRate * 0.12;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.Q.setValueAtTime(3.0, now);

    noise.connect(filter);
    filter.connect(gain);
    noise.start(now);
    noise.stop(now + 0.15);
}

function triggerCelebrationFirework() {
    const fColors = [0xffd700, 0xff77ff, 0x00ffff, 0xff4b4b, 0x55ff55];
    const fw = {
        id: Math.random().toString(36).substr(2, 9),
        type: "peony",
        phase: "rising",
        position: new THREE.Vector3((Math.random() - 0.5) * 8.0, 0, -22), 
        velocity: new THREE.Vector3((Math.random() - 0.5) * 4.0, 36.0 + Math.random() * 8.0, 0),
        targetY: 28 + Math.random() * 6,
        color: new THREE.Color(fColors[Math.floor(Math.random() * fColors.length)]),
        age: 0,
        maxAge: 1.8 + Math.random() * 0.4,
        shellMesh: null,
        sparkPoints: null,
        sparksGeometry: null,
        sparkPositions: [],
        sparkVelocities: [],
        sparkAlphas: [],
        isSubShell: false
    };

    play3DFireworkLaunch(fw.position);
    activeFireworks.push(fw);
}

// 流れ星のトリガー
function triggerShootingStar() {
    const startAngle = Math.random() * Math.PI * 2;
    const startRadius = 100 + Math.random() * 20;
    
    const startX = Math.cos(startAngle) * startRadius;
    const startZ = Math.sin(startAngle) * startRadius;
    const startY = 55 + Math.random() * 15;

    const dirX = -0.6 - Math.random() * 0.4; 
    const dirY = -0.15 - Math.random() * 0.15; 
    const dirZ = -0.5 - Math.random() * 0.5;

    const startPos = new THREE.Vector3(startX, startY, startZ);
    const direction = new THREE.Vector3(dirX, dirY, dirZ).normalize();

    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(6); 
    
    positions[0] = startX; positions[1] = startY; positions[2] = startZ;
    positions[3] = startX; positions[4] = startY; positions[5] = startZ;
    
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        linewidth: 2, 
        fog: false
    });

    const line = new THREE.Line(geom, mat);
    scene.add(line);

    activeShootingStars.push({
        line: line,
        geometry: geom,
        startPos: startPos,
        direction: direction,
        length: 8.0 + Math.random() * 6.0, 
        speed: 90 + Math.random() * 40, 
        progress: 0,
        maxDuration: 0.4 + Math.random() * 0.35 
    });
}

function updateShootingStars(delta) {
    for (let i = activeShootingStars.length - 1; i >= 0; i--) {
        const star = activeShootingStars[i];
        star.progress += delta;

        const ratio = star.progress / star.maxDuration;

        if (ratio >= 1.0) {
            scene.remove(star.line);
            star.geometry.dispose();
            activeShootingStars.splice(i, 1);
            continue;
        }

        const currentDistance = star.speed * star.progress;
        const tailDistance = Math.max(0, currentDistance - star.length);

        const headPos = star.startPos.clone().addScaledVector(star.direction, currentDistance);
        const tailPos = star.startPos.clone().addScaledVector(star.direction, tailDistance);

        const posAttr = star.geometry.attributes.position;
        const positions = posAttr.array;

        positions[0] = tailPos.x; positions[1] = tailPos.y; positions[2] = tailPos.z;
        positions[3] = headPos.x; positions[4] = headPos.y; positions[5] = headPos.z;
        posAttr.needsUpdate = true;

        // 流れ星の頭からきらめくトレイル火花を生成
        createStarSpark(headPos);

        let alpha = 1.0;
        if (ratio < 0.2) {
            alpha = ratio / 0.2; 
        } else {
            alpha = 1.0 - (ratio - 0.2) / 0.8;
        }
        
        star.line.material.opacity = alpha * 0.95;
    }
}

// 鏡面反射する水面（小川）
function createRiver() {
    try {
        const mirrorGeo = new THREE.PlaneGeometry(2.4, 60);
        
        riverMirror = new THREE.Reflector(mirrorGeo, {
            clipBias: 0.003,
            textureWidth: window.innerWidth * window.devicePixelRatio * 0.75, 
            textureHeight: window.innerHeight * window.devicePixelRatio * 0.75,
            color: 0x8899aa
        });
        
        riverMirror.rotateX(-Math.PI / 2);
        riverMirror.position.set(3.8, 0.05, 0);

        riverMaterial = new THREE.ShaderMaterial({
            uniforms: {
                color: { value: new THREE.Color(0x0e1b30) }, 
                tDiffuse: { value: riverMirror.getRenderTarget().texture },
                textureMatrix: { value: riverMirror.material.uniforms[ 'textureMatrix' ].value },
                uTime: { value: 0 }
            },
            vertexShader: `
                uniform mat4 textureMatrix;
                varying vec4 vUv;
                varying vec2 vLocalUv;
                void main() {
                    vUv = textureMatrix * vec4(position, 1.0);
                    vLocalUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 color;
                uniform sampler2D tDiffuse;
                uniform float uTime;
                varying vec4 vUv;
                varying vec2 vLocalUv;

                void main() {
                    float waveX = sin(vLocalUv.y * 35.0 + uTime * 1.6) * 0.0035;
                    float waveY = cos(vLocalUv.x * 25.0 - uTime * 2.2) * 0.0035;
                    float flow = sin(vLocalUv.y * 8.0 + uTime * 0.5) * 0.004;

                    vec4 distortedUv = vUv;
                    distortedUv.x += waveX + flow;
                    distortedUv.y += waveY + flow;

                    vec4 reflectCol = texture2DProj(tDiffuse, distortedUv);
                    vec3 finalColor = mix(color, reflectCol.rgb, 0.65);

                    float glint = sin(vLocalUv.y * 140.0 + uTime * 3.5) * cos(vLocalUv.x * 140.0 - uTime * 2.8);
                    if (glint > 0.97) {
                        finalColor += vec3(0.1, 0.14, 0.16) * (glint - 0.97) * 33.0;
                    }

                    gl_FragColor = vec4(finalColor, 0.95);
                }
            `,
            transparent: true
        });

        riverMirror.material = riverMaterial;
        scene.add(riverMirror);

        // --- 新設：睡蓮（スイレン）の葉と花の配置 ---
        const leafGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.005, 14, 1, false, 0, Math.PI * 1.85); // V字カット
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.82 });
        const flowerPetalGeo = new THREE.ConeGeometry(0.02, 0.12, 4);
        const flowerPetalMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.9 }); // ピンクの花びら
        const flowerCenterGeo = new THREE.SphereGeometry(0.025, 6, 6);
        const flowerCenterMat = new THREE.MeshBasicMaterial({ color: 0xeab308 }); // 黄色い葯

        const numLilies = 9;
        for (let i = 0; i < numLilies; i++) {
            const lilyGroup = new THREE.Group();
            
            // 葉
            const leaf = new THREE.Mesh(leafGeo, leafMat);
            leaf.rotation.x = -Math.PI / 2;
            leaf.rotation.z = Math.random() * Math.PI * 2;
            leaf.castShadow = true;
            leaf.receiveShadow = true;
            lilyGroup.add(leaf);

            // 確率で花を咲かせる (60%の確率)
            if (Math.random() > 0.4) {
                const flower = new THREE.Group();
                flower.position.y = 0.02;

                // 花芯
                const center = new THREE.Mesh(flowerCenterGeo, flowerCenterMat);
                center.position.y = 0.01;
                flower.add(center);

                // 花びら（8本の円錐を放射状に少し立てて並べる）
                const petalCount = 8;
                for (let p = 0; p < petalCount; p++) {
                    const angle = (Math.PI * 2 / petalCount) * p;
                    const petal = new THREE.Mesh(flowerPetalGeo, flowerPetalMat);
                    petal.position.set(Math.cos(angle) * 0.06, 0.04, Math.sin(angle) * 0.06);
                    petal.rotation.z = -Math.cos(angle) * 0.42;
                    petal.rotation.x = Math.sin(angle) * 0.42;
                    petal.rotation.y = -angle;
                    flower.add(petal);
                }
                flower.scale.set(0.68, 0.68, 0.68);
                lilyGroup.add(flower);
            }

            // 川の中央（x=3.8）付近のランダムな位置に配置
            const lilyX = 3.3 + Math.random() * 0.9;
            const lilyZ = -22 + 44 * (i / (numLilies - 1)) + (Math.random() - 0.5) * 3;
            lilyGroup.position.set(lilyX, 0.055, lilyZ);
            
            // わずかにランダムなスケール
            const scale = 0.85 + Math.random() * 0.3;
            lilyGroup.scale.set(scale, scale, scale);

            scene.add(lilyGroup);
        }
    } catch (e) {
        console.error("Failed to create mirror reflective river:", e);
    }
}

// 灯籠流し (Floating Lanterns)
function createFloatingLanterns() {
    const numLanterns = 4;
    const spacing = 50 / numLanterns;

    for (let i = 0; i < numLanterns; i++) {
        const lantern = new THREE.Group();
        
        const baseGeo = new THREE.BoxGeometry(0.18, 0.02, 0.18);
        const baseMat = new THREE.MeshStandardMaterial({ color: 0x3d2010, roughness: 0.9 });
        const base = new THREE.Mesh(baseGeo, baseMat);
        base.position.y = 0.01;
        lantern.add(base);

        const paperGeo = new THREE.BoxGeometry(0.14, 0.16, 0.14);
        const paperMat = new THREE.MeshStandardMaterial({
            color: 0xffedd5,
            emissive: 0xff6611,
            emissiveIntensity: 1.0,
            transparent: true,
            opacity: 0.85,
            roughness: 0.9
        });
        const paper = new THREE.Mesh(paperGeo, paperMat);
        paper.position.y = 0.10;
        lantern.add(paper);

        const light = new THREE.PointLight(0xff6611, 1.2, 5, 2.0);
        light.position.set(0, 0.10, 0);
        lantern.add(light);
        pointLightsToFlicker.push(light);

        const x = 3.4 + Math.random() * 0.7;
        const z = -25 + (i * spacing) + (Math.random() - 0.5) * 4;
        
        lantern.position.set(x, 0.05, z);
        scene.add(lantern);

        floatingLanterns.push({
            mesh: lantern,
            light: light,
            speedZ: 0.6 + Math.random() * 0.4, 
            wobbleOffset: Math.random() * 10,
            wobbleSpeed: 1.5 + Math.random() * 1.5,
            baseX: x,
            scaleProgress: 1.0 
        });
    }
}

// ユーザーが小川に放つ「願い灯籠」
function addWishLantern(text, colorCode) {
    const lantern = new THREE.Group();
    
    const baseGeo = new THREE.BoxGeometry(0.18, 0.02, 0.18);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x3d2010, roughness: 0.9 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.01;
    lantern.add(base);

    const paperMat = new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        emissive: new THREE.Color(colorCode),
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.85,
        roughness: 0.9
    });

    const textTex = createTextTexture(text, 128, 256, colorCode, "#0f0f15", false);
    const textMat = new THREE.MeshStandardMaterial({
        map: textTex,
        transparent: true,
        opacity: 0.88,
        emissive: new THREE.Color(colorCode),
        emissiveIntensity: 0.9, 
        roughness: 0.9
    });

    const materials = [paperMat, textMat, paperMat, paperMat, paperMat, paperMat];
    const paperGeo = new THREE.BoxGeometry(0.14, 0.16, 0.14);
    const paperMesh = new THREE.Mesh(paperGeo, materials);
    paperMesh.position.y = 0.10;
    lantern.add(paperMesh);

    const light = new THREE.PointLight(new THREE.Color(colorCode), 1.4, 5, 2.0);
    light.position.set(0, 0.10, 0);
    lantern.add(light);
    pointLightsToFlicker.push(light);

    const targetX = 3.6 + Math.random() * 0.5; 
    const targetZ = Math.max(-25, Math.min(25, playerPosition.z + (Math.random() - 0.5) * 1.5));
    
    lantern.position.set(targetX, 0.05, targetZ);
    lantern.scale.set(0, 0, 0); 
    scene.add(lantern);

    floatingLanterns.push({
        mesh: lantern,
        light: light,
        speedZ: 0.55 + Math.random() * 0.25, 
        wobbleOffset: Math.random() * 10,
        wobbleSpeed: 1.6 + Math.random() * 1.0,
        baseX: targetX,
        scaleProgress: 0.0 
    });

    const worldPos = new THREE.Vector3(targetX, 0.05, targetZ);
    triggerWishLanternEffect(worldPos);
}

function triggerWishLanternEffect(worldPos) {
    const count = 50;
    const positions = [];
    const colors = [];
    
    const geom = new THREE.BufferGeometry();
    const particles = [];
    const goldColor = new THREE.Color(COLORS.fireworkGold);

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const radius = 0.1 + Math.random() * 0.2;
        const x = worldPos.x + Math.cos(theta) * radius;
        const y = worldPos.y + 0.01; 
        const z = worldPos.z + Math.sin(theta) * radius;

        positions.push(x, y, z);
        colors.push(goldColor.r, goldColor.g, goldColor.b);

        particles.push({
            basePos: worldPos.clone(),
            x: x, y: y, z: z,
            angle: theta,
            radius: radius,
            expandSpeed: 1.2 + Math.random() * 1.5, 
            wobbleSpeed: 4 + Math.random() * 3,
            age: 0,
            maxAge: 1.4 + Math.random() * 0.6 
        });
    }

    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 2.2,
        map: wishParticleTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
    });

    const pts = new THREE.Points(geom, mat);
    scene.add(pts);

    activeWishParticles.push({
        points: pts,
        geometry: geom,
        data: particles
    });

    play3DWishAscensionSound(worldPos);
}

function updateFloatingLanterns(delta) {
    const time = clock.getElapsedTime();

    floatingLanterns.forEach(p => {
        p.mesh.position.z -= p.speedZ * delta;

        if (p.mesh.position.z <= -30) {
            p.mesh.position.z = 30;
            p.mesh.position.x = p.baseX + (Math.random() - 0.5) * 0.3; 
        }

        p.mesh.position.y = 0.05 + Math.sin(time * p.wobbleSpeed + p.wobbleOffset) * 0.015;
        p.mesh.rotation.x = Math.sin(time * (p.wobbleSpeed * 0.8) + p.wobbleOffset) * 0.05;
        p.mesh.rotation.z = Math.cos(time * (p.wobbleSpeed * 0.7) + p.wobbleOffset) * 0.05;
        p.mesh.rotation.y = time * 0.06 + p.wobbleOffset;

        if (p.scaleProgress < 1.0) {
            p.scaleProgress += delta * 1.5;
            const ease = easeOutBack(Math.min(1.0, p.scaleProgress));
            p.mesh.scale.set(ease, ease, ease);
        }
    });
}

// 打ち上げ和花火
function triggerFirework() {
    const startX = (Math.random() - 0.5) * 20;
    const startZ = -40 - Math.random() * 15;
    const targetY = 32 + Math.random() * 8; 

    let type = "peony";
    const rand = Math.random();
    if (rand < 0.40) {
        type = "peony";
    } else if (rand < 0.75) {
        type = "willow";
    } else {
        type = "senrin";
    }

    const firework = {
        id: Math.random().toString(36).substr(2, 9),
        type: type,
        phase: "rising",
        position: new THREE.Vector3(startX, 0, startZ),
        velocity: new THREE.Vector3((Math.random() - 0.5) * 2, 23 + Math.random() * 4, (Math.random() - 0.5) * 2),
        targetY: targetY,
        color: (type === "willow") ? new THREE.Color(COLORS.fireworkGold) : getRandomFireworkColor(),
        age: 0,
        maxAge: (type === "willow") ? 3.8 + Math.random() * 0.5 : 1.8 + Math.random() * 0.4, 
        shellMesh: null,
        sparkPoints: null,
        sparksGeometry: null,
        sparkPositions: [],
        sparkVelocities: [],
        sparkAlphas: [],
        isSubShell: false,
        delayTime: 0
    };

    const shellGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const shellMat = new THREE.MeshBasicMaterial({ color: 0xff4b00, fog: false });
    firework.shellMesh = new THREE.Mesh(shellGeo, shellMat);
    firework.shellMesh.position.copy(firework.position);
    scene.add(firework.shellMesh);

    activeFireworks.push(firework);
    play3DFireworkLaunch(firework.position);
}

function getRandomFireworkColor() {
    const rand = Math.random();
    if (rand < 0.25) return new THREE.Color(COLORS.fireworkGold);
    if (rand < 0.50) return new THREE.Color(COLORS.fireworkOrange);
    if (rand < 0.75) return new THREE.Color(COLORS.fireworkPink);
    return new THREE.Color(0x10b981); 
}

function play3DFireworkLaunch(worldPos) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.refDistance = 1;
    panner.maxDistance = 60;
    if (panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
    } else {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(950, now + 1.4);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 1.5);
}

function explodeFirework(fw) {
    fw.phase = "exploded";
    fw.age = 0;

    if (fw.shellMesh) {
        scene.remove(fw.shellMesh);
    }
    
    if (fw.type === "senrin" && !fw.isSubShell) {
        const numSubShells = 4 + Math.floor(Math.random() * 3); 
        const subColors = [COLORS.fireworkPink, COLORS.fireworkGold, COLORS.fireworkOrange, 0x10b981, 0x06b6d4];
        
        for (let i = 0; i < numSubShells; i++) {
            const angle = (Math.PI * 2 / numSubShells) * i + (Math.random() - 0.5) * 0.5;
            const elevation = (Math.random() - 0.5) * 0.8;
            const speed = 2.5 + Math.random() * 2.0;

            const vx = speed * Math.cos(angle);
            const vy = speed * elevation;
            const vz = speed * Math.sin(angle);

            const subFw = {
                id: Math.random().toString(36).substr(2, 9),
                type: "senrin_sub",
                phase: "delay",
                delayTime: 0.15 + (i * (0.35 / numSubShells)) + Math.random() * 0.05,
                position: fw.position.clone(),
                velocity: new THREE.Vector3(vx, vy, vz),
                targetY: 999, 
                color: new THREE.Color(subColors[Math.floor(Math.random() * subColors.length)]),
                age: 0,
                maxAge: 1.1 + Math.random() * 0.3, 
                shellMesh: null,
                sparkPoints: null,
                sparksGeometry: null,
                sparkPositions: [],
                sparkVelocities: [],
                sparkAlphas: [],
                isSubShell: true
            };

            activeFireworks.push(subFw);
        }

        const distance = camera.position.distanceTo(fw.position);
        const soundDelay = distance / 340.0;
        const worldPosCopy = fw.position.clone();
        setTimeout(() => {
            play3DFireworkExplosion(worldPosCopy, "senrin_parent");
        }, soundDelay * 1000);

        fw.maxAge = 0.01;
        return;
    }

    let count = 100;
    let sparkSize = 3.5;
    
    if (fw.type === "willow") {
        count = 120; 
        sparkSize = 2.8;
    } else if (fw.type === "senrin_sub") {
        count = 25; 
        sparkSize = 2.5;
    }

    const positions = [];
    const colors = [];
    
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() - 0.5) * 2);
        
        let speed = 4.0 + Math.random() * 7.0;
        if (fw.type === "willow") {
            speed = 3.0 + Math.random() * 5.0; 
        } else if (fw.type === "senrin_sub") {
            speed = 2.5 + Math.random() * 3.5; 
        }

        const vx = speed * Math.sin(phi) * Math.cos(theta);
        const vy = speed * Math.cos(phi) * (fw.type === "willow" ? 0.4 : 0.8); 
        const vz = speed * Math.sin(phi) * Math.sin(theta);

        fw.sparkVelocities.push(new THREE.Vector3(vx, vy, vz));
        fw.sparkPositions.push(fw.position.clone());
        fw.sparkAlphas.push(1.0);

        positions.push(fw.position.x, fw.position.y, fw.position.z);
        
        const col = fw.color.clone();
        if (fw.type === "peony" && Math.random() > 0.75) {
            col.lerp(new THREE.Color(0xffffff), 0.65);
        }
        colors.push(col.r, col.g, col.b);
    }

    fw.sparksGeometry = new THREE.BufferGeometry();
    fw.sparksGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    fw.sparksGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
        size: sparkSize, 
        map: fireworkTexture,
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
    });

    fw.sparkPoints = new THREE.Points(fw.sparksGeometry, pMat);
    scene.add(fw.sparkPoints);

    if (fw.type !== "senrin_sub") {
        flashColor.copy(fw.color);
        flashIntensity = (fw.type === "willow") ? 0.95 : 1.0; 
    } else {
        flashColor.lerp(fw.color, 0.4);
        flashIntensity = Math.min(1.0, flashIntensity + 0.28); 
    }

    const distance = camera.position.distanceTo(fw.position);
    const soundDelay = distance / 340.0; 
    const worldPosCopy = fw.position.clone();

    setTimeout(() => {
        play3DFireworkExplosion(worldPosCopy, fw.type);
    }, soundDelay * 1000);
}

function play3DFireworkExplosion(worldPos, type) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.refDistance = 1;
    panner.maxDistance = 70;
    if (panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
    } else {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
    }

    if (type === "senrin_sub") {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800 + Math.random() * 400, now);
        
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2200, now);
        filter.Q.setValueAtTime(4, now);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(panner);
        panner.connect(audioCtx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
        return;
    }

    const osc = audioCtx.createOscillator();
    osc.type = 'sine';

    const baseFreq = (type === "willow") ? 48 : 68;
    const decay = (type === "willow") ? 1.6 : 1.1; 
    const volume = (type === "willow") ? 0.55 : 0.42;

    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(10, now + decay);

    const bufferSize = audioCtx.sampleRate * decay;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime((type === "willow") ? 95 : 130, now);
    filter.Q.setValueAtTime(3.5, now);

    const oscGain = audioCtx.createGain();
    oscGain.gain.setValueAtTime(volume, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(volume * 1.2, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + (decay * 0.6));

    osc.connect(oscGain);
    oscGain.connect(panner);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(panner);

    panner.connect(audioCtx.destination);

    osc.start(now);
    noiseSource.start(now);

    osc.stop(now + decay + 0.1);
    noiseSource.stop(now + decay + 0.1);
}

function createFireworkSparkTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.2, 'rgba(255, 240, 200, 0.9)');
    grad.addColorStop(0.5, 'rgba(255, 100, 50, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    
    return new THREE.CanvasTexture(canvas);
}

function updateFireworks(delta) {
    for (let i = activeFireworks.length - 1; i >= 0; i--) {
        const fw = activeFireworks[i];

        if (fw.phase === "delay") {
            fw.delayTime -= delta;
            fw.position.addScaledVector(fw.velocity, delta);
            fw.velocity.multiplyScalar(0.96); 

            if (fw.delayTime <= 0) {
                explodeFirework(fw);
            }
            continue;
        }

        fw.age += delta;

        if (fw.phase === "rising") {
            fw.position.addScaledVector(fw.velocity, delta);
            fw.velocity.y -= 3.0 * delta; 

            if (fw.shellMesh) {
                fw.shellMesh.position.copy(fw.position);
            }

            if (fw.velocity.y <= 0.8 || fw.position.y >= fw.targetY) {
                explodeFirework(fw);
            }
        } 
        else if (fw.phase === "exploded") {
            if (!fw.sparksGeometry) {
                if (fw.age >= fw.maxAge) {
                    activeFireworks.splice(i, 1);
                }
                continue;
            }
            const posAttr = fw.sparksGeometry.attributes.position;
            
            const positions = posAttr.array;
            let allDead = true;

            const count = fw.sparkPositions.length;
            for (let j = 0; j < count; j++) {
                const ageRatio = fw.age / fw.maxAge;
                if (ageRatio >= 1.0) continue;

                allDead = false;

                const vel = fw.sparkVelocities[j];
                const pos = fw.sparkPositions[j];

                if (fw.type === "willow") {
                    vel.y -= 1.15 * delta; 
                    vel.multiplyScalar(0.978); 
                } else if (fw.type === "senrin_sub") {
                    vel.y -= 2.0 * delta; 
                    vel.multiplyScalar(0.94); 
                } else {
                    vel.y -= 2.8 * delta; 
                    vel.multiplyScalar(0.96); 
                }

                vel.x += windStrength * 0.18 * delta;
                pos.addScaledVector(vel, delta);

                positions[j * 3] = pos.x;
                positions[j * 3 + 1] = pos.y;
                positions[j * 3 + 2] = pos.z;
            }

            posAttr.needsUpdate = true;

            const lifeLeft = Math.max(0, 1.0 - (fw.age / fw.maxAge));
            const decayPower = (fw.type === "willow") ? 0.95 : 1.6;
            fw.sparkPoints.material.opacity = Math.pow(lifeLeft, decayPower); 

            if (allDead) {
                scene.remove(fw.sparkPoints);
                fw.sparksGeometry.dispose();
                activeFireworks.splice(i, 1);
            }
        }
    }
}

// 願い事昇天パーティクル
function triggerWishAscension(startWorldPos) {
    const count = 100;
    const positions = [];
    const colors = [];
    
    const geom = new THREE.BufferGeometry();
    const particles = [];
    const goldColor = new THREE.Color(COLORS.fireworkGold);

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const radius = 0.2 + Math.random() * 0.5;
        const x = startWorldPos.x + Math.cos(theta) * radius;
        const y = startWorldPos.y + (Math.random() - 0.5) * 0.3;
        const z = startWorldPos.z + Math.sin(theta) * radius;

        positions.push(x, y, z);
        colors.push(goldColor.r, goldColor.g, goldColor.b);

        particles.push({
            basePos: startWorldPos.clone(),
            x: x, y: y, z: z,
            angle: theta,
            radius: radius,
            riseSpeed: 3.5 + Math.random() * 4.0, 
            spinSpeed: 2.5 + Math.random() * 3.5, 
            spreadSpeed: 0.3 + Math.random() * 0.5, 
            age: 0,
            maxAge: 2.2 + Math.random() * 1.0 
        });
    }

    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 2.8,
        map: wishParticleTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
    });

    const pts = new THREE.Points(geom, mat);
    scene.add(pts);

    activeWishParticles.push({
        points: pts,
        geometry: geom,
        data: particles
    });

    play3DWishAscensionSound(startWorldPos);
}

// 願い灯籠を流した時の水面波紋パーティクルの更新
function updateWishAscension(delta) {
    for (let i = activeWishParticles.length - 1; i >= 0; i--) {
        const wp = activeWishParticles[i];
        const posAttr = wp.geometry.attributes.position;
        const positions = posAttr.array;
        
        let allDead = true;

        const count = wp.data.length;
        for (let j = 0; j < count; j++) {
            const p = wp.data[j];
            p.age += delta;

            const lifeRatio = p.age / p.maxAge;
            if (lifeRatio >= 1.0) continue;

            allDead = false;

            if (p.riseSpeed) {
                p.angle += p.spinSpeed * delta;
                p.radius += p.spreadSpeed * delta; 
                p.x = p.basePos.x + Math.cos(p.angle) * p.radius;
                p.y += p.riseSpeed * delta;
                p.z = p.basePos.z + Math.sin(p.angle) * p.radius;
            } else {
                p.radius += p.expandSpeed * delta;
                p.angle += Math.sin(clock.getElapsedTime() * p.wobbleSpeed) * 0.05 * delta;
                p.x = p.basePos.x + Math.cos(p.angle) * p.radius;
                p.z = p.basePos.z + Math.sin(p.angle) * p.radius;
            }

            positions[j * 3] = p.x;
            positions[j * 3 + 1] = p.y;
            positions[j * 3 + 2] = p.z;
        }

        posAttr.needsUpdate = true;

        let avgAge = 0;
        wp.data.forEach(p => avgAge += (p.age / p.maxAge));
        avgAge /= count;
        
        wp.points.material.opacity = Math.max(0, 1.0 - avgAge);

        if (allDead) {
            scene.remove(wp.points);
            wp.geometry.dispose();
            activeWishParticles.splice(i, 1);
        }
    }
}

function play3DWishAscensionSound(worldPos) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.refDistance = 1;
    panner.maxDistance = 25;
    if (panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
    } else {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
    }

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.04, now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    masterGain.connect(panner);
    panner.connect(audioCtx.destination);

    const freqs = [1200, 1500, 1800, 2200];
    freqs.forEach(f => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        
        const lfo = audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(8, now);
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.setValueAtTime(30, now);
        
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        osc.connect(masterGain);
        lfo.start(now);
        osc.start(now);
        
        lfo.stop(now + 1.8);
        osc.stop(now + 1.8);
    });
}

function createWishParticleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 230, 1)');
    grad.addColorStop(0.3, 'rgba(255, 215, 0, 0.7)');
    grad.addColorStop(0.8, 'rgba(255, 150, 0, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    
    return new THREE.CanvasTexture(canvas);
}

// --- アニメーションループ ---
function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(0.05, clock.getDelta()); 
    const time = clock.getElapsedTime();

    // 1. 移動更新
    updateMovement(delta);

    // 2. 音声リスナーの3D位置更新
    updateAudioListener();

    // 3. 風の強さ
    windStrength = 0.5 + 0.5 * (
        Math.sin(time * 0.15) * Math.cos(time * 0.45) + 
        Math.sin(time * 1.8) * 0.25
    );

    // 4. 花火の発射周期管理
    nextFireworkTimer -= delta;
    if (nextFireworkTimer <= 0) {
        triggerFirework();
        nextFireworkTimer = 16.0 + Math.random() * 9.0;
    }

    // 5. 流れ星の周期管理
    shootingStarTimer -= delta;
    if (shootingStarTimer <= 0) {
        triggerShootingStar();
        shootingStarTimer = 6.0 + Math.random() * 8.0;
    }

    // 6. 天の川と星空の回転 ＆ またたき Uniform 更新
    if (starSystem) {
        starSystem.rotation.y = time * 0.0015;
        starSystem.material.uniforms.uTime.value = time;
    }

    // 7. 天の川の星雲ガス雲の回転
    nebulaMeshes.forEach((mesh, index) => {
        mesh.rotation.z = time * (0.001 + (index % 3) * 0.0005);
    });

    // 8. 織姫・彦星の特別明滅
    if (vegaSprite && altairSprite) {
        const vegaPulse = 1.0 + 0.25 * Math.sin(time * 1.8);
        vegaSprite.scale.set(7.5 * vegaPulse, 7.5 * vegaPulse, 1);
        
        const altairPulse = 1.0 + 0.22 * Math.sin(time * 1.5 + 1.0);
        altairSprite.scale.set(6.8 * altairPulse, 6.8 * altairPulse, 1);

        vegaLabel.quaternion.copy(camera.quaternion);
        altairLabel.quaternion.copy(camera.quaternion);
    }

    // 9. 反射水面(小川)のさざ波 ＆ 花火連動ダイナミックカラー連動 (Color Bleed)
    if (riverMaterial) {
        riverMaterial.uniforms.uTime.value = time;

        if (flashIntensity > 0.0) {
            flashIntensity -= 1.6 * delta; 
            const targetColor = new THREE.Color(0x0e1b30).clone().lerp(flashColor, Math.max(0.0, flashIntensity) * 0.52);
            riverMaterial.uniforms.color.value.copy(targetColor);
        } else {
            riverMaterial.uniforms.color.value.setHex(0x0e1b30);
        }
    }

    // 10. パーティクル・物理・灯籠の更新
    updateFireworks(delta);
    updateWishAscension(delta);
    updateSteam(delta);
    updateFallingLeaves(delta); 
    updateShootingStars(delta); 
    updateFloatingLanterns(delta); 
    updateStarSparks(delta); 

    // 11. 竹と笹の葉の風揺れ
    bambooGroup.forEach(bamboo => {
        const offset = bamboo.userData.windOffset;
        const scale = bamboo.userData.scaleFactor;
        
        const windStrengthScale = windStrength * scale;
        const windStrengthX = Math.sin(time * 0.75 + offset) * 0.014 * windStrengthScale;
        const windStrengthZ = Math.cos(time * 0.42 + offset) * 0.016 * windStrengthScale;
        
        bamboo.rotation.x = windStrengthX;
        bamboo.rotation.z = windStrengthZ;

        bamboo.userData.leafNodes.forEach(leafData => {
            const leafOffset = leafData.offset + time * leafData.speed;
            const shimmerX = Math.sin(leafOffset) * 0.06 * windStrength;
            const shimmerZ = Math.cos(leafOffset * 1.3) * 0.08 * windStrength;
            
            leafData.mesh.rotation.x = leafData.baseRotX + shimmerX;
            leafData.mesh.rotation.z = leafData.baseRotZ + shimmerZ;
        });
    });

    // 12. 短冊の不規則風なびき
    tanzakus.forEach(tanzaku => {
        const uData = tanzaku.userData;
        
        const angleX = Math.sin(time * uData.swingSpeedX + uData.swingOffsetX) * (uData.swayRange * 0.35) * windStrength;
        const angleY = Math.cos(time * uData.swingSpeedY + uData.swingOffsetY) * (uData.swayRange * 0.4) * windStrength;
        const angleZ = Math.sin(time * uData.swingSpeedZ + uData.swingOffsetZ) * uData.swayRange * windStrength;
        
        tanzaku.rotation.x = angleX;
        tanzaku.rotation.y = angleY;
        tanzaku.rotation.z = angleZ;

        if (uData.scaleProgress < 1.0) {
            uData.scaleProgress += delta * 1.6;
            const ease = easeOutBack(Math.min(1.0, uData.scaleProgress));
            tanzaku.scale.set(ease, ease, ease);
        }
    });

    // 13. 提灯・行灯・灯籠の光の細かな揺らぎ (キャンドルエフェクト)
    pointLightsToFlicker.forEach(light => {
        const flicker = Math.sin(time * 7.5 + light.position.x) * 0.16 + (Math.random() - 0.5) * 0.06;
        light.intensity = 1.7 + flicker;
    });

    // 14. 3D風鈴のアニメーションと音同期 (下げ紙の風揺れ連動)
    windChimes.forEach(chime => {
        const uData = chime.userData;
        
        const forceX = Math.sin(time * 2.2 + chime.position.x) * 0.015 * windStrength;
        const forceZ = Math.cos(time * 1.8 + chime.position.z) * 0.02 * windStrength;
        
        uData.angularVelocityX += forceX - uData.swingX * 0.08;
        uData.angularVelocityZ += forceZ - uData.swingZ * 0.08;
        
        uData.angularVelocityX *= 0.96;
        uData.angularVelocityZ *= 0.96;

        uData.swingX += uData.angularVelocityX;
        uData.swingZ += uData.angularVelocityZ;

        uData.paperGroup.rotation.x = uData.swingX * 8.0;
        uData.paperGroup.rotation.z = uData.swingZ * 8.0;

        chime.rotation.x = uData.swingX * 1.5;
        chime.rotation.z = uData.swingZ * 1.5;

        const swingMagnitude = Math.sqrt(uData.swingX * uData.swingX + uData.swingZ * uData.swingZ);
        const swingThreshold = 0.022; 

        if (swingMagnitude > swingThreshold && (time - uData.lastChimeTime) > uData.cooldown) {
            uData.lastChimeTime = time;
            
            const worldPos = new THREE.Vector3();
            chime.getWorldPosition(worldPos);

            play3DWindChime(worldPos);
            flickerClapper(chime); 
        }
    });

    // 15. 蛍（ホタル）の不規則浮遊 ＆ 明滅
    fireflies.forEach(firefly => {
        const uData = firefly.userData;
        const movementSpeed = uData.speed * delta;
        
        const dx = Math.sin(time * 0.8 + uData.noiseOffsetX) * Math.cos(time * 0.3) * movementSpeed * 3;
        const dy = Math.sin(time * 1.2 + uData.noiseOffsetY) * 0.5 * movementSpeed;
        const dz = Math.cos(time * 0.9 + uData.noiseOffsetZ) * Math.sin(time * 0.4) * movementSpeed * 3;

        firefly.position.x += dx;
        firefly.position.y += dy;
        firefly.position.z += dz;

        const distToCenter = firefly.position.distanceTo(uData.basePos);
        if (distToCenter > 6.0) {
            const pullDirection = uData.basePos.clone().sub(firefly.position).normalize();
            firefly.position.addScaledVector(pullDirection, movementSpeed * 1.5);
        }

        const blink = Math.sin(time * uData.blinkSpeed + uData.blinkOffset);
        const intensity = Math.max(0.0, (blink + 1.0) / 2.0); 
        firefly.material.opacity = 0.1 + intensity * 0.9;
        
        const scale = 0.4 + intensity * 0.8;
        firefly.scale.set(scale, scale, scale);
    });

    renderer.render(scene, camera);
}

// --- プレイヤー操作 ＆ UI設定 ---
function setupEventListeners() {
    window.addEventListener('resize', onWindowResize);

    window.addEventListener('mousedown', (e) => {
        if (e.target.closest('#ui-container') || e.target.closest('#welcome-overlay')) return;
        if (e.button === 0) {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;

        const deltaX = e.clientX - previousMousePosition.x;
        const deltaY = e.clientY - previousMousePosition.y;

        cameraRotation.yaw -= deltaX * rotationSpeed;
        cameraRotation.pitch -= deltaY * rotationSpeed;

        const limit = Math.PI / 2.1;
        cameraRotation.pitch = Math.max(-limit, Math.min(limit, cameraRotation.pitch));

        updateCameraRotation();
        previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mouseleave', () => { isDragging = false; });

    let touchStart = { x: 0, y: 0 };
    window.addEventListener('touchstart', (e) => {
        if (e.target.closest('#ui-container') || e.target.closest('#welcome-overlay')) return;
        isDragging = true;
        touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!isDragging || e.touches.length === 0) return;
        const deltaX = e.touches[0].clientX - touchStart.x;
        const deltaY = e.touches[0].clientY - touchStart.y;

        cameraRotation.yaw -= deltaX * rotationSpeed * 1.4;
        cameraRotation.pitch -= deltaY * rotationSpeed * 1.4;

        const limit = Math.PI / 2.1;
        cameraRotation.pitch = Math.max(-limit, Math.min(limit, cameraRotation.pitch));

        updateCameraRotation();
        touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });

    window.addEventListener('touchend', () => { isDragging = false; });

    const handleKey = (e, isPressed) => {
        const key = e.key.toLowerCase();
        if (key === 'w' || e.key === 'ArrowUp') keys.w = isPressed;
        if (key === 'a' || e.key === 'ArrowLeft') keys.a = isPressed;
        if (key === 's' || e.key === 'ArrowDown') keys.s = isPressed;
        if (key === 'd' || e.key === 'ArrowRight') keys.d = isPressed;
        if (e.key === ' ') {
            keys.space = isPressed;
            e.preventDefault();
        }
        if (e.key === 'Shift') keys.shift = isPressed;
    };

    window.addEventListener('keydown', (e) => {
        handleKey(e, true);
        if (e.key.toLowerCase() === 'f') {
            const prompt = document.getElementById('saisen-prompt');
            if (prompt && !prompt.classList.contains('hidden') && !isWorshiping) {
                performWorship();
            }
        }
    });
    window.addEventListener('keyup', (e) => handleKey(e, false));

    const setupMobileBtn = (id, keyName) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('touchstart', (e) => { keys[keyName] = true; e.preventDefault(); });
        btn.addEventListener('touchend', (e) => { keys[keyName] = false; e.preventDefault(); });
    };
    setupMobileBtn('move-forward', 'w');
    setupMobileBtn('move-backward', 's');
    setupMobileBtn('move-left', 'a');
    setupMobileBtn('move-right', 'd');

    document.getElementById('start-btn').addEventListener('click', startExperience);
    document.getElementById('audio-toggle-btn').addEventListener('click', toggleAudio);
    document.getElementById('wish-form').addEventListener('submit', handleWishSubmit);

    // 短冊のカラー選択
    const colorOpts = document.querySelectorAll('.color-opt');
    colorOpts.forEach(opt => {
        opt.addEventListener('click', () => {
            colorOpts.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            const radio = opt.querySelector('input');
            if (radio) radio.checked = true;
        });
    });

    // 届け方選択のUI操作を監視するロジック
    const wishTypeOpts = document.querySelectorAll('.wish-type-opt');
    wishTypeOpts.forEach(opt => {
        opt.addEventListener('click', () => {
            wishTypeOpts.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            const radio = opt.querySelector('input');
            if (radio) {
                radio.checked = true;
                const colorLabel = document.getElementById('color-label');
                if (radio.value === 'lantern') {
                    colorLabel.textContent = "灯籠の光の色";
                } else {
                    colorLabel.textContent = "短冊の色";
                }
            }
        });
    });
}

function updateCameraRotation() {
    const euler = new THREE.Euler(cameraRotation.pitch, cameraRotation.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
}

// プレイヤーの移動
function updateMovement(delta) {
    const moveVector = new THREE.Vector3();

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0; 
    forward.normalize();

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    right.y = 0;
    right.normalize();

    if (keys.w) moveVector.add(forward);
    if (keys.s) moveVector.add(forward.clone().negate());
    if (keys.a) moveVector.add(right.clone().negate());
    if (keys.d) moveVector.add(right);

    if (moveVector.lengthSq() > 0) {
        moveVector.normalize();
        playerPosition.addScaledVector(moveVector, cameraSpeed * delta);
    }

    if (keys.space) playerPosition.y += cameraSpeed * 0.45 * delta;
    if (keys.shift) playerPosition.y -= cameraSpeed * 0.45 * delta;

    playerPosition.y = Math.max(1.6, Math.min(8.0, playerPosition.y));

    const maxRadius = 45;
    const distFromCenter = Math.sqrt(playerPosition.x * playerPosition.x + playerPosition.z * playerPosition.z);
    if (distFromCenter > maxRadius) {
        playerPosition.x = (playerPosition.x / distFromCenter) * maxRadius;
        playerPosition.z = (playerPosition.z / distFromCenter) * maxRadius;
    }

    camera.position.copy(playerPosition);

    // 賽銭箱との距離判定 ＆ UIの表示非表示制御
    if (saisenBoxMesh && !isWorshiping) {
        const saisenWorldPos = new THREE.Vector3();
        saisenBoxMesh.getWorldPosition(saisenWorldPos);
        const dist = playerPosition.distanceTo(saisenWorldPos);
        const prompt = document.getElementById('saisen-prompt');
        if (dist < 2.5) {
            if (prompt) prompt.classList.remove('hidden');
        } else {
            if (prompt) prompt.classList.add('hidden');
        }
    } else {
        const prompt = document.getElementById('saisen-prompt');
        if (prompt) prompt.classList.add('hidden');
    }
}

// --- 開始演出 ---
function startExperience() {
    const welcome = document.getElementById('welcome-overlay');
    const ui = document.getElementById('ui-container');
    
    welcome.classList.add('fade-out');
    ui.classList.remove('hidden');

    initAudio();
    
    setTimeout(() => {
        welcome.style.display = 'none';
        showToast("屋台の小物や笹の和風支柱など、細かなディテールをお楽しみください。");
    }, 800);
}

// --- インタラクティブ：願い事の送信 ---
function handleWishSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('wish-text');
    const wishText = input.value.trim();
    if (!wishText) return;

    const colorOpt = document.querySelector('input[name="tanzaku-color"]:checked');
    const colorCode = colorOpt ? colorOpt.value : "#ff4b4b";

    const wishTypeOpt = document.querySelector('input[name="wish-type"]:checked');
    const wishType = wishTypeOpt ? wishTypeOpt.value : "tanzaku";

    if (wishType === "lantern") {
        addWishLantern(wishText, colorCode);
        showToast("願い灯籠が小川へ放たれ、静かに流れ始めました。");
        input.value = "";
    } else {
        let closestBamboo = null;
        let minDistance = Infinity;

        bambooGroup.forEach(b => {
            const dist = playerPosition.distanceTo(b.position);
            if (dist < minDistance) {
                minDistance = dist;
                closestBamboo = b;
            }
        });

        if (closestBamboo) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.45 + Math.random() * 0.5;
            const height = 2.4 + Math.random() * 1.8;

            const localPos = new THREE.Vector3(
                Math.cos(angle) * radius,
                height,
                Math.sin(angle) * radius
            );

            const newTanzaku = addTanzakuToBamboo(closestBamboo, localPos, wishText, colorCode);
            newTanzaku.scale.set(0, 0, 0);

            const worldPos = new THREE.Vector3();
            newTanzaku.getWorldPosition(worldPos);
            triggerWishAscension(worldPos);

            showToast("願い事が天の川へと昇り始めました。");
            input.value = "";
        } else {
            showToast("短冊を飾る竹が近くにありません。");
        }
    }
}

function showToast(message) {
    const toast = document.getElementById('toast-notification');
    toast.textContent = message;
    toast.classList.remove('hidden');
    
    const newToast = toast.cloneNode(true);
    toast.parentNode.replaceChild(newToast, toast);
    
    setTimeout(() => {
        newToast.classList.add('hidden');
    }, 3200);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (riverMirror) {
        riverMirror.getRenderTarget().setSize(
            window.innerWidth * window.devicePixelRatio * 0.75,
            window.innerHeight * window.devicePixelRatio * 0.75
        );
    }
}

function easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function initAudio() {
    try {
        window.AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
        isAudioEnabled = true;
        
        document.querySelector('.icon-sound-off').classList.add('hidden');
        document.querySelector('.icon-sound-on').classList.remove('hidden');

        listenerNode = audioCtx.listener;

        startInsectSounds();
    } catch (e) {
        console.warn("Web Audio API not supported", e);
    }
}

function updateAudioListener() {
    if (!audioCtx || !listenerNode) return;

    const now = audioCtx.currentTime;

    if (listenerNode.positionX) {
        listenerNode.positionX.setValueAtTime(camera.position.x, now);
        listenerNode.positionY.setValueAtTime(camera.position.y, now);
        listenerNode.positionZ.setValueAtTime(camera.position.z, now);
    } else {
        listenerNode.setPosition(camera.position.x, camera.position.y, camera.position.z);
    }

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    if (listenerNode.forwardX) {
        listenerNode.forwardX.setValueAtTime(forward.x, now);
        listenerNode.forwardY.setValueAtTime(forward.y, now);
        listenerNode.forwardZ.setValueAtTime(forward.z, now);
        listenerNode.upX.setValueAtTime(up.x, now);
        listenerNode.upY.setValueAtTime(up.y, now);
        listenerNode.upZ.setValueAtTime(up.z, now);
    } else {
        listenerNode.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
}

function play3DWindChime(worldPos) {
    if (!audioCtx || audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = 25; 
    panner.rolloffFactor = 1.2;

    if (panner.positionX) {
        panner.positionX.setValueAtTime(worldPos.x, now);
        panner.positionY.setValueAtTime(worldPos.y, now);
        panner.positionZ.setValueAtTime(worldPos.z, now);
    } else {
        panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
    }

    const baseFreq = 1000 + Math.random() * 600;
    const partials = [1.0, 1.35, 1.98, 2.62]; 

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.08 + Math.random() * 0.06, now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    masterGain.connect(panner);
    panner.connect(audioCtx.destination);

    partials.forEach((ratio, index) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * ratio, now);

        const partialVolume = (1 / (index + 1)) * 0.7;
        gain.gain.setValueAtTime(partialVolume, now);
        
        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(now);
        osc.stop(now + 3.5);
    });
}

function toggleAudio() {
    if (!audioCtx) {
        initAudio();
        return;
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
        isAudioEnabled = true;
        document.querySelector('.icon-sound-off').classList.add('hidden');
        document.querySelector('.icon-sound-on').classList.remove('hidden');
        showToast("環境音を有効にしました。");
    } else if (audioCtx.state === 'running') {
        audioCtx.suspend();
        isAudioEnabled = false;
        document.querySelector('.icon-sound-on').classList.add('hidden');
        document.querySelector('.icon-sound-off').classList.remove('hidden');
        showToast("環境音をミュートにしました。");
    }
}

function startInsectSounds() {
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    cricketGain = audioCtx.createGain();
    cricketGain.gain.setValueAtTime(0.004, now); 
    cricketGain.connect(audioCtx.destination);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(4200, now); 
    filter.Q.setValueAtTime(6, now);
    filter.connect(cricketGain);

    const cricketOsc = audioCtx.createOscillator();
    cricketOsc.type = 'sine';
    cricketOsc.frequency.setValueAtTime(3900, now); 

    const modulator = audioCtx.createOscillator();
    modulator.type = 'sawtooth';
    modulator.frequency.setValueAtTime(32, now); 

    const modGain = audioCtx.createGain();
    modGain.gain.setValueAtTime(2200, now); 

    modulator.connect(modGain);
    modGain.connect(cricketOsc.frequency); 

    cricketOsc.connect(filter);

    modulator.start(now);
    cricketOsc.start(now);
}

function flickerClapper(chime) {
    const clapper = chime.children[2]; 
    if (clapper) {
        const originalY = -0.05;
        clapper.position.x = (Math.random() - 0.5) * 0.03;
        setTimeout(() => {
            clapper.position.x = 0;
            clapper.position.y = originalY;
        }, 80);
    }
}
