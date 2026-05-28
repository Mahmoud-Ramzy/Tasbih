// ============================================================
// STATE & STORAGE
// ============================================================
const KEY = "tasbih_v3";
let S = {
    count: 0,
    totalToday: 0,
    mode: 33,
    currentThikr: "سبحان الله",
    beadTheme: "wood",
    bgScene: "calm",
    sound: false,
    vibrate: true,
    particles: true,
    dailyGoal: 500,
    streak: 0,
    lastDate: "",
    customThikrs: [],
    heatmap: {},
    allTime: 0,
    achievements: [],
    thikrStats: {},
};

function load() {
    try {
        const d = JSON.parse(localStorage.getItem(KEY));
        if (d) Object.assign(S, d);
    } catch (e) {}
    checkDayRollover();
}
function save() {
    S.lastDate = today();
    localStorage.setItem(KEY, JSON.stringify(S));
}
function today() {
    return new Date().toISOString().slice(0, 10);
}
function checkDayRollover() {
    const t = today();
    if (S.lastDate && S.lastDate !== t) {
        // Streak logic
        const last = new Date(S.lastDate),
            now = new Date(t);
        const diff = Math.round((now - last) / (1000 * 60 * 60 * 24));
        if (diff === 1 && S.totalToday >= 33) S.streak++;
        else if (diff > 1) S.streak = 0;
        S.totalToday = 0;
    }
    if (!S.lastDate) S.lastDate = t;
}
load();

// ============================================================
// THIKR DATA
// ============================================================
const DEFAULT_THIKRS = [
    { ar: "سبحان الله", en: "Glory be to Allah", time: "all" },
    { ar: "الحمد لله", en: "Praise be to Allah", time: "all" },
    { ar: "الله أكبر", en: "Allah is the Greatest", time: "all" },
    { ar: "لا إله إلا الله", en: "There is no god but Allah", time: "all" },
    { ar: "استغفر الله", en: "I seek forgiveness from Allah", time: "all" },
    {
        ar: "سبحان الله وبحمده",
        en: "Glory and praise be to Allah",
        time: "morning",
    },
    {
        ar: "لا حول ولا قوة إلا بالله",
        en: "There is no might except with Allah",
        time: "all",
    },
    { ar: "صلى الله على النبي", en: "Blessings upon the Prophet", time: "all" },
    {
        ar: "أستغفر الله العظيم",
        en: "I seek forgiveness from Allah, the Almighty",
        time: "all",
    },
    {
        ar: "سبحان الله وبحمده، سبحان الله العظيم",
        en: "Glory to Allah and His praise, Glory to the Almighty",
        time: "evening",
    },
];
function getAllThikrs() {
    return [
        ...DEFAULT_THIKRS,
        ...S.customThikrs.map((ar) => ({ ar, en: "", time: "all" })),
    ];
}

// ============================================================
// BEAD THEMES
// ============================================================
const BEAD_THEMES = {
    wood: {
        grad: "url(#beadGrad)",
        stroke: "rgba(255,220,120,0.3)",
        name: "خشب",
        swatch: "linear-gradient(135deg,#c8923a,#5a2d0c)",
    },
    crystal: {
        grad: "url(#beadGradCrystal)",
        stroke: "rgba(180,240,255,0.4)",
        name: "كريستال",
        swatch: "linear-gradient(135deg,#b8e4f9,#3a7090)",
    },
    stone: {
        grad: "url(#beadGradStone)",
        stroke: "rgba(160,140,120,0.3)",
        name: "حجر",
        swatch: "linear-gradient(135deg,#8a7a6a,#2a1a0a)",
    },
    gold: {
        grad: "url(#beadGradGold)",
        stroke: "rgba(255,230,100,0.4)",
        name: "ذهبي",
        swatch: "linear-gradient(135deg,#ffe88a,#8a5800)",
    },
    minimal: {
        grad: "url(#beadGradMinimal)",
        stroke: "rgba(255,255,255,0.15)",
        name: "مينيمال",
        swatch: "linear-gradient(135deg,#ffffff18,#ffffff05)",
    },
};

// ============================================================
// BEADS RENDERING — 12 o'clock origin, lights right then rotates left
// ============================================================
const BEAD_COUNT = 33;
const CX = 170,
    CY = 170,
    R = 115,
    BR = 9;
let beadEls = [];

// Beads are placed starting at 12 o'clock, going clockwise.
// i=0 → top (12 o'clock), i=1 → just right of top, etc.
function beadPos(i, total = BEAD_COUNT) {
    const angle = (i / total) * 2 * Math.PI - Math.PI / 2; // -PI/2 = 12 o'clock
    return { x: CX + R * Math.cos(angle), y: CY + R * Math.sin(angle) };
}

// Visual rotation state — the whole beads-group rotates smoothly
let groupAngle = 0; // current rendered angle (degrees)
let groupAngleTarget = 0; // target angle
let rotAnimId = null;

const DEG_PER_BEAD = 360 / BEAD_COUNT; // ≈ 10.909°

function animateGroupRotation() {
    if (rotAnimId) return;
    function step() {
        const diff = groupAngleTarget - groupAngle;
        if (Math.abs(diff) < 0.05) {
            groupAngle = groupAngleTarget;
            document
                .getElementById("beads-group")
                .setAttribute(
                    "transform",
                    `rotate(${-groupAngle},${CX},${CY})`
                );
            rotAnimId = null;
            return;
        }
        groupAngle += diff * 0.14;
        document
            .getElementById("beads-group")
            .setAttribute("transform", `rotate(${-groupAngle},${CX},${CY})`);
        rotAnimId = requestAnimationFrame(step);
    }
    rotAnimId = requestAnimationFrame(step);
}

function renderBeads() {
    const g = document.getElementById("beads-group");
    g.innerHTML = "";
    beadEls = [];
    const theme = BEAD_THEMES[S.beadTheme];
    document.getElementById("imam-bead").setAttribute("fill", theme.grad);
    document
        .querySelector("#beads-svg circle:last-of-type")
        .setAttribute("fill", theme.grad);

    for (let i = 0; i < BEAD_COUNT; i++) {
        const { x, y } = beadPos(i);
        const el = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "circle"
        );
        el.setAttribute("cx", x);
        el.setAttribute("cy", y);
        el.setAttribute("r", BR);
        el.setAttribute("stroke", theme.stroke);
        el.setAttribute("stroke-width", "1");
        el.style.transition = "fill 160ms ease-out";
        g.appendChild(el);
        beadEls.push(el);
    }

    // Restore rotation silently
    groupAngle = S.count * DEG_PER_BEAD;
    groupAngleTarget = groupAngle;
    g.setAttribute("transform", `rotate(${groupAngle},${CX},${CY})`);
    updateBeads();
}

function updateBeads(popBead) {
    // The bead at visual 3 o'clock (right of 12) is always the "next to light".
    // In the rotated frame, bead i=1 starts at "just right of 12".
    // After pressing N times, the group has rotated N * DEG_PER_BEAD to the left,
    // so bead at index (N % BEAD_COUNT) is now sitting at 12 o'clock.
    // The N-th press lights bead index (N-1) % BEAD_COUNT (0-based, just pressed).
    // All beads with index < (S.count % BEAD_COUNT) are lit.
    const theme = BEAD_THEMES[S.beadTheme];
    const litCount = S.count % BEAD_COUNT;
    const isFull = S.count > 0 && litCount === 0;

    beadEls.forEach((el, i) => {
        const lit = isFull || i < litCount;
        el.setAttribute("fill", lit ? theme.grad : "var(--surface)");
    });

    // Pop animation on the just-lit bead
    if (popBead !== undefined && beadEls[popBead]) {
        const el = beadEls[popBead];
        el.setAttribute("r", BR * 1.45);
        setTimeout(() => {
            if (el) el.setAttribute("r", BR);
        }, 200);
    }
}

// Called on every increment — light the new bead then rotate left by one step
function onBeadPress() {
    const justLitIdx = (S.count - 1) % BEAD_COUNT;
    updateBeads(justLitIdx);
    // Rotate the whole group left by one bead-step (counter-clockwise = negative)
    // We rotate CLOCKWISE (positive) so next bead comes from the right into the top.
    // Each press → group rotates +DEG_PER_BEAD degrees clockwise.
    // Net effect: the bead that was to the RIGHT of 12 o'clock is now AT 12 o'clock.
    groupAngleTarget = S.count * DEG_PER_BEAD;
    animateGroupRotation();
}

// ============================================================
// PARTICLES
// ============================================================
const pCanvas = document.getElementById("particle-canvas");
const pCtx = pCanvas.getContext("2d");
let particles = [];

function resizeParticleCanvas() {
    pCanvas.width = window.innerWidth;
    pCanvas.height = window.innerHeight;
}
resizeParticleCanvas();
window.addEventListener("resize", resizeParticleCanvas);

function spawnParticles(x, y) {
    if (!S.particles) return;
    const count = 8;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const speed = 1.5 + Math.random() * 2;
        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            r: 2 + Math.random() * 3,
            life: 1,
            decay: 0.025 + Math.random() * 0.02,
            color: `hsl(${38 + Math.random() * 20},${
                60 + Math.random() * 30
            }%,${60 + Math.random() * 20}%)`,
        });
    }
}

function animParticles() {
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= p.decay;
        pCtx.globalAlpha = p.life;
        pCtx.fillStyle = p.color;
        pCtx.beginPath();
        pCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        pCtx.fill();
    });
    pCtx.globalAlpha = 1;
    requestAnimationFrame(animParticles);
}
animParticles();

// ============================================================
// STARS BACKGROUND
// ============================================================
const starsCanvas = document.getElementById("stars-canvas");
const starsCtx = starsCanvas.getContext("2d");
let stars = [];
function initStars() {
    starsCanvas.width = window.innerWidth;
    starsCanvas.height = window.innerHeight;
    stars = Array.from({ length: 120 }, () => ({
        x: Math.random() * starsCanvas.width,
        y: Math.random() * starsCanvas.height,
        r: 0.5 + Math.random() * 1.5,
        alpha: 0.3 + Math.random() * 0.7,
        speed: 0.002 + Math.random() * 0.004,
    }));
}
function animStars() {
    if (!document.getElementById("bg-stars").classList.contains("active")) {
        requestAnimationFrame(animStars);
        return;
    }
    starsCtx.clearRect(0, 0, starsCanvas.width, starsCanvas.height);
    starsCtx.fillStyle = "#070a14";
    starsCtx.fillRect(0, 0, starsCanvas.width, starsCanvas.height);
    stars.forEach((s) => {
        s.alpha += Math.sin(Date.now() * s.speed) * 0.005;
        starsCtx.globalAlpha = Math.max(0.1, Math.min(1, s.alpha));
        starsCtx.fillStyle = "#ffffffcc";
        starsCtx.beginPath();
        starsCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        starsCtx.fill();
    });
    starsCtx.globalAlpha = 1;
    requestAnimationFrame(animStars);
}
initStars();
animStars();
window.addEventListener("resize", initStars);

// ============================================================
// SOUND
// ============================================================
const AC = window.AudioContext || window.webkitAudioContext;
let ac;
function ensureAC() {
    if (!ac) ac = new AC();
    if (ac.state === "suspended") ac.resume();
}

function playBeadSound() {
    if (!S.sound) return;
    try {
        ensureAC();
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.frequency.value = 880;
        osc.type = "sine";
        gain.gain.setValueAtTime(0.15, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.2);
        osc.start(ac.currentTime);
        osc.stop(ac.currentTime + 0.2);
    } catch (e) {}
}

function playMilestoneSound() {
    try {
        ensureAC();
        [523, 659, 784].forEach((freq, i) => {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0, ac.currentTime + i * 0.12);
            gain.gain.linearRampToValueAtTime(
                0.2,
                ac.currentTime + i * 0.12 + 0.04
            );
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                ac.currentTime + i * 0.12 + 0.4
            );
            osc.start(ac.currentTime + i * 0.12);
            osc.stop(ac.currentTime + i * 0.12 + 0.4);
        });
    } catch (e) {}
}

let ambientRunning = false;
function toggleAmbient(on) {
    S.ambient = on;
    save();
    // Ambient: a simple gentle hum using oscillator
    if (on) {
        try {
            ensureAC();
            if (!window._ambOsc) {
                const osc = ac.createOscillator();
                const gain = ac.createGain();
                osc.type = "sine";
                osc.frequency.value = 110;
                gain.gain.value = 0.03;
                osc.connect(gain);
                gain.connect(ac.destination);
                osc.start();
                window._ambOsc = osc;
                window._ambGain = gain;
            }
        } catch (e) {}
    } else {
        if (window._ambOsc) {
            try {
                window._ambOsc.stop();
            } catch (e) {}
            window._ambOsc = null;
        }
    }
}

// ============================================================
// VIBRATE
// ============================================================
function vibe(pattern = [10]) {
    if (!S.vibrate) return;
    try {
        navigator.vibrate(pattern);
    } catch (e) {}
}

// ============================================================
// COUNT LOGIC
// ============================================================
function increment(x = null, y = null) {
    ensureAC();
    S.count++;
    S.totalToday++;
    S.allTime = (S.allTime || 0) + 1;

    // Per-thikr stats
    const tk = S.currentThikr;
    if (!S.thikrStats) S.thikrStats = {};
    if (!S.thikrStats[tk])
        S.thikrStats[tk] = { total: 0, today: 0, sessions: 0 };
    S.thikrStats[tk].total++;
    S.thikrStats[tk].today = (S.thikrStats[tk].today || 0) + 1;

    // Heatmap
    const t = today();
    S.heatmap[t] = (S.heatmap[t] || 0) + 1;

    // Milestone
    const target =
        S.mode === "inf"
            ? 0
            : S.mode === "custom"
            ? S.customTarget || 100
            : S.mode;
    if (target && S.count % target === 0) {
        showMilestone(
            `🎉 أتممت ${toArabicNum(S.count)} — ${toArabicNum(
                target
            )} × ${toArabicNum(Math.floor(S.count / target))}!`
        );
        playMilestoneSound();
        vibe([30, 20, 30]);
    } else {
        playBeadSound();
        vibe();
    }

    checkAchievements();
    updateUI(x, y);
    onBeadPress(); // light + rotate after count is updated
    save();
}

function toArabicNum(n) {
    return n.toString().replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
}

function showMilestone(msg) {
    const el = document.createElement("div");
    el.className = "milestone-flash";
    el.textContent = msg;
    document.getElementById("app").appendChild(el);
    setTimeout(() => el.remove(), 2000);
}

// ============================================================
// UI UPDATE
// ============================================================
function updateUI(px, py) {
    const num = document.getElementById("counter-num");
    num.textContent = toArabicNum(S.count);
    num.classList.remove("bump");
    void num.offsetWidth;
    num.classList.add("bump");

    document.getElementById("bb-counter").textContent = toArabicNum(S.count);
    document.getElementById("impact-count").textContent = toArabicNum(
        S.totalToday
    );
    document.getElementById("impact-text").querySelector("span").textContent =
        toArabicNum(S.totalToday);
    document.querySelector("#impact-text").childNodes[0].textContent =
        S.currentThikr + " × ";

    // Progress
    const target =
        S.mode === "inf"
            ? 0
            : S.mode === "custom"
            ? S.customTarget || 100
            : S.mode;
    const pct = target
        ? Math.min(
              ((S.count % target || (S.count > 0 ? target : 0)) / target) * 100,
              100
          )
        : 0;
    document.getElementById("progress-fill").style.width = pct + "%";
    document.getElementById("prog-count").textContent = toArabicNum(S.count);
    document.getElementById("prog-goal").textContent = target
        ? toArabicNum(target)
        : "∞";
    document.getElementById("counter-total").textContent = target
        ? "من " + toArabicNum(target)
        : "∞";
    document.getElementById("bb-total").textContent = target
        ? "من " + toArabicNum(target)
        : "∞";

    // Ring
    const dailyPct = Math.min(S.totalToday / (S.dailyGoal || 500), 1);
    const circ = 125.66;
    document
        .getElementById("ring-fill")
        .setAttribute("stroke-dashoffset", circ * (1 - dailyPct));

    // Particles at press position
    if (px && py) spawnParticles(px, py);
}

// ============================================================
// ACHIEVEMENTS
// ============================================================
const BADGES = [
    {
        id: "first100",
        icon: "🌙",
        name: "بداية",
        desc: "أول ١٠٠ تسبيحة",
        check: () => S.allTime >= 100,
    },
    {
        id: "first1k",
        icon: "⭐",
        name: "ثابت",
        desc: "أول ١٠٠٠ تسبيحة",
        check: () => S.allTime >= 1000,
    },
    {
        id: "first10k",
        icon: "✨",
        name: "مجتهد",
        desc: "١٠,٠٠٠ تسبيحة",
        check: () => S.allTime >= 10000,
    },
    {
        id: "week",
        icon: "📆",
        name: "أسبوع",
        desc: "٧ أيام متواصلة",
        check: () => S.streak >= 7,
    },
    {
        id: "month",
        icon: "🏆",
        name: "شهر",
        desc: "٣٠ يومًا متواصلة",
        check: () => S.streak >= 30,
    },
    {
        id: "daily500",
        icon: "🌟",
        name: "هدف اليوم",
        desc: "٥٠٠ في يوم واحد",
        check: () => S.totalToday >= 500,
    },
];

function checkAchievements() {
    BADGES.forEach((b) => {
        if (!S.achievements.includes(b.id) && b.check()) {
            S.achievements.push(b.id);
            showMilestone(`🏅 ${b.name} — ${b.desc}`);
        }
    });
}

// ============================================================
// SWIPE & TOUCH GESTURE — single unified handler
// ============================================================
let touchStartX = 0,
    touchStartY = 0,
    touchStartTime = 0;
let longPressTimer = null;
let lastTouchEndTime = 0; // ← blocks the ghost click after touchend
const beadsArea = document.getElementById("beads-area");

beadsArea.addEventListener(
    "touchstart",
    (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = Date.now();
        longPressTimer = setTimeout(() => {
            longPressTimer = null;
            confirmReset();
        }, 600);
    },
    { passive: true }
);

beadsArea.addEventListener(
    "touchmove",
    (e) => {
        if (longPressTimer) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
        }
    },
    { passive: true }
);

beadsArea.addEventListener(
    "touchend",
    (e) => {
        if (longPressTimer) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
        }
        const dt = Date.now() - touchStartTime;
        if (dt >= 600) return; // long-press already fired
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20 || (dist > 30 && dt < 500)) {
            lastTouchEndTime = Date.now(); // mark: next click is synthetic, ignore it
            increment(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
        }
    },
    { passive: true }
);

// Mouse click — skip if it's a ghost click within 400ms of a touchend
beadsArea.addEventListener("click", (e) => {
    if (Date.now() - lastTouchEndTime < 400) return;
    increment(e.clientX, e.clientY);
});

// Shake to reset (device motion)
let lastShake = 0;
window.addEventListener("devicemotion", (e) => {
    const a = e.accelerationIncludingGravity;
    if (!a) return;
    const force = Math.abs(a.x) + Math.abs(a.y) + Math.abs(a.z);
    if (force > 40 && Date.now() - lastShake > 1000) {
        lastShake = Date.now();
        confirmReset();
    }
});

// Big button
document.getElementById("big-tap-btn").addEventListener("click", (e) => {
    increment(e.clientX, e.clientY);
});

// ============================================================
// MODE CHIPS
// ============================================================
let pendingCustomChip = null;

document.querySelectorAll(".mode-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
        const m = chip.dataset.mode;
        if (m === "custom") {
            pendingCustomChip = chip;
            openCustomModal();
            return;
        }
        document
            .querySelectorAll(".mode-chip")
            .forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        if (m === "inf") {
            S.mode = "inf";
        } else {
            S.mode = parseInt(m);
        }
        S.count = 0;
        updateUI();
        save();
    });
});

function openCustomModal() {
    const modal = document.getElementById("custom-modal");
    const inp = document.getElementById("custom-target-input");
    inp.value = S.customTarget || "";
    modal.classList.add("show");
    setTimeout(() => inp.focus(), 300);
}
function closeCustomModal() {
    document.getElementById("custom-modal").classList.remove("show");
    pendingCustomChip = null;
}
function confirmCustomTarget() {
    const v = parseInt(document.getElementById("custom-target-input").value);
    if (!isNaN(v) && v > 0) {
        S.mode = "custom";
        S.customTarget = v;
        S.count = 0;
        document
            .querySelectorAll(".mode-chip")
            .forEach((c) => c.classList.remove("active"));
        if (pendingCustomChip) pendingCustomChip.classList.add("active");
        updateUI();
        save();
        closeCustomModal();
        showMilestone(`🎯 الهدف: ${toArabicNum(v)} تسبيحة`);
    }
}
document
    .getElementById("custom-target-input")
    .addEventListener("keydown", (e) => {
        if (e.key === "Enter") confirmCustomTarget();
        if (e.key === "Escape") closeCustomModal();
    });

// ============================================================
// BOTTOM NAV
// ============================================================
document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", () => {
        const tab = item.dataset.tab;
        document
            .querySelectorAll(".nav-item")
            .forEach((n) => n.classList.remove("active"));
        item.classList.add("active");

        if (tab === "beads") {
            document.getElementById("main-screen").style.display = "flex";
            document.getElementById("big-btn-screen").style.display = "none";
        } else if (tab === "bigbtn") {
            document.getElementById("main-screen").style.display = "none";
            document.getElementById("big-btn-screen").style.display = "flex";
        } else if (tab === "thikr") {
            openPanel("thikr-panel");
            renderThikrList();
        } else if (tab === "stats") {
            openPanel("stats-panel");
            renderStats();
        } else if (tab === "settings") {
            openPanel("settings-panel");
        }
    });
});

// ============================================================
// PANELS
// ============================================================
function openPanel(id) {
    document.getElementById("panel-overlay").classList.add("open");
    document.getElementById(id).classList.add("open");
    attachPanelSwipe(document.getElementById(id));
}
function closeAllPanels() {
    document.getElementById("panel-overlay").classList.remove("open");
    document.querySelectorAll(".panel").forEach((p) => {
        p.classList.remove("open", "dragging");
        p.style.transform = "";
    });
    document
        .querySelectorAll(".nav-item")
        .forEach((n) => n.classList.remove("active"));
    document.querySelectorAll(".nav-item")[0].classList.add("active");
    document.getElementById("main-screen").style.display = "flex";
    document.getElementById("big-btn-screen").style.display = "none";
}
document
    .getElementById("panel-overlay")
    .addEventListener("click", closeAllPanels);

// ── Swipe-to-dismiss for panels ─────────────────────────────
function attachPanelSwipe(panel) {
    const handle = panel.querySelector(".panel-handle-area");
    if (!handle || handle._swipeAttached) return;
    handle._swipeAttached = true;

    let startY = 0,
        startTime = 0,
        currentY = 0,
        dragging = false;

    function onStart(clientY) {
        startY = clientY;
        currentY = 0;
        startTime = Date.now();
        dragging = true;
        panel.classList.add("dragging");
    }
    function onMove(clientY) {
        if (!dragging) return;
        const dy = clientY - startY;
        currentY = Math.max(0, dy); // only downward
        panel.style.transform = `translateY(${currentY}px)`;
        // Dim overlay proportionally
        const panelH = panel.offsetHeight || 400;
        const ratio = 1 - Math.min(currentY / panelH, 1);
        document.getElementById("panel-overlay").style.opacity = ratio * 0.8;
    }
    function onEnd(clientY) {
        if (!dragging) return;
        dragging = false;
        panel.classList.remove("dragging");
        const dy = clientY - startY;
        const dt = Date.now() - startTime;
        const velocity = dy / dt; // px/ms
        const panelH = panel.offsetHeight || 400;
        // Dismiss if dragged >35% height OR fast flick downward
        if (dy > panelH * 0.35 || velocity > 0.5) {
            panel.style.transform = "";
            document.getElementById("panel-overlay").style.opacity = "";
            closeAllPanels();
        } else {
            // Snap back
            panel.style.transform = "";
            document.getElementById("panel-overlay").style.opacity = "";
        }
    }

    // Touch
    handle.addEventListener(
        "touchstart",
        (e) => {
            onStart(e.touches[0].clientY);
        },
        { passive: true }
    );
    handle.addEventListener(
        "touchmove",
        (e) => {
            onMove(e.touches[0].clientY);
        },
        { passive: true }
    );
    handle.addEventListener(
        "touchend",
        (e) => {
            onEnd(e.changedTouches[0].clientY);
        },
        { passive: true }
    );

    // Mouse (desktop)
    handle.addEventListener("mousedown", (e) => {
        onStart(e.clientY);
        const onMM = (ev) => onMove(ev.clientY);
        const onMU = (ev) => {
            onEnd(ev.clientY);
            window.removeEventListener("mousemove", onMM);
            window.removeEventListener("mouseup", onMU);
        };
        window.addEventListener("mousemove", onMM);
        window.addEventListener("mouseup", onMU);
    });
}

// ============================================================
// THIKR LIST
// ============================================================
function renderThikrList() {
    const list = document.getElementById("thikr-list");
    const thikrs = getAllThikrs();
    const hour = new Date().getHours();
    const timeOfDay =
        hour >= 4 && hour < 12
            ? "morning"
            : hour >= 16 && hour < 20
            ? "evening"
            : "all";

    // Suggest by time
    const suggestions = thikrs
        .filter((t) => t.time === timeOfDay || t.time === "all")
        .slice(0, 3);

    let html = `<div style="padding:6px 20px 10px;font-size:11px;color:var(--text3)">اقتراحات لهذا الوقت 💡</div>`;
    thikrs.forEach((t) => {
        const active = t.ar === S.currentThikr;
        html += `<div class="thikr-item ${
            active ? "active" : ""
        }" onclick="selectThikr('${t.ar.replace(/'/g, "\\'")}')">
      <div>
        <div class="thikr-arabic">${t.ar}</div>
        ${t.en ? `<div class="thikr-english">${t.en}</div>` : ""}
      </div>
      <div class="thikr-check">${active ? "✓" : ""}</div>
    </div>`;
    });
    list.innerHTML = html;
}

function selectThikr(ar) {
    S.currentThikr = ar;
    S.count = 0;
    document.getElementById("thikr-text").textContent = ar;
    document.getElementById("bb-thikr-text").textContent = ar;
    updateUI();
    save();
    closeAllPanels();
}

document.getElementById("custom-thikr-add").addEventListener("click", () => {
    const inp = document.getElementById("custom-thikr-input");
    const val = inp.value.trim();
    if (!val) return;
    S.customThikrs.push(val);
    inp.value = "";
    save();
    renderThikrList();
});

// ============================================================
// STATS PANEL
// ============================================================
let selectedThikrStat = null;

function renderStats() {
    document.getElementById("streak-count").textContent = toArabicNum(
        S.streak || 0
    );

    // Stats cards
    const grid = document.getElementById("stats-grid");
    grid.innerHTML = `
    <div class="stat-card"><div class="stat-value">${toArabicNum(
        S.totalToday
    )}</div><div class="stat-label">اليوم</div></div>
    <div class="stat-card"><div class="stat-value">${toArabicNum(
        S.allTime || 0
    )}</div><div class="stat-label">الإجمالي الكلي</div></div>
    <div class="stat-card"><div class="stat-value">${toArabicNum(
        S.dailyGoal || 500
    )}</div><div class="stat-label">هدفي اليومي</div></div>
    <div class="stat-card"><div class="stat-value">${toArabicNum(
        Object.keys(S.thikrStats || {}).length
    )}</div><div class="stat-label">أذكار مختلفة</div></div>
  `;

    // Per-thikr stats chips
    const ts = S.thikrStats || {};
    const chipsWrap = document.getElementById("thikr-stats-chips");
    const allThikrKeys = getAllThikrs()
        .map((t) => t.ar)
        .filter((ar) => ts[ar] && ts[ar].total > 0);
    if (!selectedThikrStat && allThikrKeys.length)
        selectedThikrStat = allThikrKeys[0];

    chipsWrap.innerHTML =
        allThikrKeys
            .map(
                (ar) => `
    <div class="thikr-stats-chip ${ar === selectedThikrStat ? "active" : ""}"
      onclick="selectThikrStat('${ar.replace(/'/g, "\\'")}')">
      ${ar.split(" ")[0]}${ar.split(" ")[1] ? " " + ar.split(" ")[1] : ""}
    </div>`
            )
            .join("") ||
        `<div style="font-size:12px;color:var(--text3)">لم تبدأ بعد</div>`;

    renderThikrStatDetail();

    // Heatmap
    const hmap = document.getElementById("heatmap-grid");
    hmap.innerHTML = "";
    const end = new Date();
    for (let i = 181; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const v = S.heatmap[key] || 0;
        const lvl = v === 0 ? 0 : v < 50 ? 1 : v < 150 ? 2 : v < 300 ? 3 : 4;
        const cell = document.createElement("div");
        cell.className = "hmap-cell";
        cell.dataset.v = lvl;
        cell.title = `${key}: ${v} تسبيحة`;
        hmap.appendChild(cell);
    }

    // Badges with progress
    const bg = document.getElementById("badge-grid");
    bg.innerHTML = BADGES.map((b) => {
        const earned = S.achievements.includes(b.id);
        const prog = getBadgeProgress(b);
        const pct = Math.min((prog.current / prog.target) * 100, 100);
        return `
    <div class="badge ${earned ? "earned" : ""}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
      <div class="badge-progress-wrap">
        <div class="badge-progress-track">
          <div class="badge-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="badge-progress-label">${
            earned
                ? "✓ مكتمل"
                : toArabicNum(Math.min(prog.current, prog.target)) +
                  " / " +
                  toArabicNum(prog.target)
        }</div>
      </div>
    </div>`;
    }).join("");
}

function getBadgeProgress(b) {
    switch (b.id) {
        case "first100":
            return { current: S.allTime || 0, target: 100 };
        case "first1k":
            return { current: S.allTime || 0, target: 1000 };
        case "first10k":
            return { current: S.allTime || 0, target: 10000 };
        case "week":
            return { current: S.streak || 0, target: 7 };
        case "month":
            return { current: S.streak || 0, target: 30 };
        case "daily500":
            return { current: S.totalToday || 0, target: 500 };
        default:
            return { current: 0, target: 1 };
    }
}

function selectThikrStat(ar) {
    selectedThikrStat = ar;
    // re-render chips
    document.querySelectorAll(".thikr-stats-chip").forEach((c) => {
        c.classList.toggle(
            "active",
            c.textContent.trim() ===
                ar.split(" ").slice(0, 2).join(" ").trim() ||
                ar.startsWith(c.textContent.trim())
        );
    });
    // smarter: just re-render whole thing
    const ts = S.thikrStats || {};
    const allThikrKeys = getAllThikrs()
        .map((t) => t.ar)
        .filter((a) => ts[a] && ts[a].total > 0);
    document.getElementById("thikr-stats-chips").innerHTML = allThikrKeys
        .map(
            (a) => `
    <div class="thikr-stats-chip ${a === ar ? "active" : ""}"
      onclick="selectThikrStat('${a.replace(/'/g, "\\'")}')">
      ${a.split(" ").slice(0, 2).join(" ")}
    </div>`
        )
        .join("");
    renderThikrStatDetail();
}

function renderThikrStatDetail() {
    const detail = document.getElementById("thikr-stat-detail");
    if (!selectedThikrStat) {
        detail.style.display = "none";
        return;
    }
    const ts = S.thikrStats || {};
    const d = ts[selectedThikrStat];
    if (!d) {
        detail.style.display = "none";
        return;
    }
    detail.style.display = "block";
    const pct = Math.min(Math.round((d.total / (S.allTime || 1)) * 100), 100);
    detail.innerHTML = `
    <div class="thikr-stat-detail-name">${selectedThikrStat}</div>
    <div class="thikr-stat-detail-row">
      <span class="thikr-stat-detail-label">الإجمالي</span>
      <span class="thikr-stat-detail-val">${toArabicNum(d.total)}</span>
    </div>
    <div class="thikr-stat-detail-row">
      <span class="thikr-stat-detail-label">اليوم</span>
      <span class="thikr-stat-detail-val">${toArabicNum(d.today || 0)}</span>
    </div>
    <div class="thikr-stat-detail-row">
      <span class="thikr-stat-detail-label">نسبة من إجمالي أذكارك</span>
      <span class="thikr-stat-detail-val">${toArabicNum(pct)}٪</span>
    </div>
    <div style="margin-top:8px">
      <div style="height:4px;background:var(--surface2);border-radius:2px;overflow:hidden">
        <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));border-radius:2px;transition:width 600ms var(--ease-out)"></div>
      </div>
    </div>
  `;
}

// ============================================================
// SETTINGS — BEAD THEMES & BG
// ============================================================
function renderSettings() {
    const beadContainer = document.getElementById("bead-themes");
    beadContainer.innerHTML = Object.entries(BEAD_THEMES)
        .map(
            ([key, t]) => `
    <div class="swatch ${
        S.beadTheme === key ? "active" : ""
    }" data-theme="${key}"
      style="background:${t.swatch}" onclick="setBeadTheme('${key}')">
      <span>${t.name}</span>
    </div>`
        )
        .join("");

    const bgContainer = document.getElementById("bg-options");
    const bgs = [
        {
            key: "calm",
            label: "هادئ",
            style: "background:linear-gradient(135deg,#0a0c0f,#1a1d22)",
        },
        {
            key: "stars",
            label: "نجوم",
            style: "background:linear-gradient(135deg,#07091a,#1a1030)",
        },
        {
            key: "mosque",
            label: "مسجد",
            style: "background:linear-gradient(135deg,#0a0a1a,#2d1a0a)",
        },
    ];
    bgContainer.innerHTML = bgs
        .map(
            (b) => `
    <div class="bg-opt ${S.bgScene === b.key ? "active" : ""}" style="${
                b.style
            }" onclick="setBgScene('${b.key}')">
      <span>${b.label}</span>
    </div>`
        )
        .join("");

    document.getElementById("daily-goal-input").value = S.dailyGoal || 500;
    document.getElementById("toggle-sound").classList.toggle("on", !!S.sound);
    document
        .getElementById("toggle-vibrate")
        .classList.toggle("on", S.vibrate !== false);
    document
        .getElementById("toggle-particles")
        .classList.toggle("on", S.particles !== false);
    document
        .getElementById("toggle-ambient")
        .classList.toggle("on", !!S.ambient);
}

function setBeadTheme(key) {
    S.beadTheme = key;
    save();
    renderBeads();
    updateUI();
    renderSettings();
}
function setBgScene(key) {
    S.bgScene = key;
    save();
    document
        .querySelectorAll(".bg-scene")
        .forEach((s) => s.classList.remove("active"));
    document.getElementById("bg-" + key).classList.add("active");
    renderSettings();
}
function setDailyGoal() {
    const v = parseInt(document.getElementById("daily-goal-input").value);
    if (!isNaN(v) && v > 0) {
        S.dailyGoal = v;
        save();
        updateUI();
    }
}

// Dark/Light toggle
let isLight = false;
document.getElementById("theme-toggle").addEventListener("click", () => {
    isLight = !isLight;
    document.body.classList.toggle("light", isLight);
    document.getElementById("theme-toggle").textContent = isLight ? "🌙" : "☀️";
});

// ============================================================
// VOICE MODE
// ============================================================
let voiceRecognition = null;
document.getElementById("voice-btn").addEventListener("click", () => {
    if (
        !("webkitSpeechRecognition" in window || "SpeechRecognition" in window)
    ) {
        alert("المتصفح لا يدعم التعرف على الصوت");
        return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (voiceRecognition) {
        voiceRecognition.stop();
        voiceRecognition = null;
        document
            .getElementById("voice-indicator")
            .classList.remove("listening");
        return;
    }
    voiceRecognition = new SR();
    voiceRecognition.lang = "ar-SA";
    voiceRecognition.continuous = true;
    voiceRecognition.interimResults = false;
    document.getElementById("voice-indicator").classList.add("listening");
    voiceRecognition.onresult = (e) => {
        const transcript = e.results[e.results.length - 1][0].transcript.trim();
        const thikrs = getAllThikrs().map((t) => t.ar);
        if (thikrs.some((t) => transcript.includes(t.split(" ")[0]))) {
            increment();
        }
    };
    voiceRecognition.onend = () => {
        if (voiceRecognition) voiceRecognition.start(); // continuous
    };
    voiceRecognition.start();
});

// ============================================================
// SESSION TIMER
// ============================================================
let sessionInterval = null,
    sessionEnd = 0;
document.getElementById("session-btn").addEventListener("click", () => {
    const bar = document.getElementById("session-bar-wrap");
    bar.style.display = bar.style.display === "none" ? "block" : "none";
});

function startSession(mins) {
    if (sessionInterval) {
        clearInterval(sessionInterval);
    }
    sessionEnd = Date.now() + mins * 60 * 1000;
    document.getElementById("session-stop").style.display = "block";
    ["session-5", "session-10", "session-15"].forEach(
        (id) => (document.getElementById(id).style.display = "none")
    );
    sessionInterval = setInterval(() => {
        const rem = Math.max(0, sessionEnd - Date.now());
        const m = Math.floor(rem / 60000),
            s = Math.floor((rem % 60000) / 1000);
        document.getElementById("session-display").textContent =
            toArabicNum(m) + ":" + (s < 10 ? "٠" : "") + toArabicNum(s);
        if (rem <= 0) {
            clearInterval(sessionInterval);
            sessionInterval = null;
            showMilestone("⏰ انتهت جلسة التركيز!");
            vibe([100, 50, 100, 50, 200]);
            document.getElementById("session-stop").style.display = "none";
            ["session-5", "session-10", "session-15"].forEach(
                (id) => (document.getElementById(id).style.display = "")
            );
        }
    }, 1000);
}
document
    .getElementById("session-5")
    .addEventListener("click", () => startSession(5));
document
    .getElementById("session-10")
    .addEventListener("click", () => startSession(10));
document
    .getElementById("session-15")
    .addEventListener("click", () => startSession(15));
document.getElementById("session-stop").addEventListener("click", () => {
    clearInterval(sessionInterval);
    sessionInterval = null;
    document.getElementById("session-display").textContent = "٠٠:٠٠";
    document.getElementById("session-stop").style.display = "none";
    ["session-5", "session-10", "session-15"].forEach(
        (id) => (document.getElementById(id).style.display = "")
    );
});

// ============================================================
// RESET
// ============================================================
function confirmReset() {
    document.getElementById("reset-confirm").classList.add("show");
}
function doReset() {
    S.count = 0;
    S.totalToday = 0;
    document.getElementById("reset-confirm").classList.remove("show");
    updateBeads();
    updateUI();
    save();
    vibe([20, 10, 20]);
}
function exportStats() {
    const ts = S.thikrStats || {};
    const thikrLines = Object.entries(ts)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([ar, d]) => `  ${ar}: ${d.total} (اليوم: ${d.today || 0})`);
    const lines = [
        "إحصائيات السبحة",
        "================",
        `الإجمالي الكلي: ${S.allTime || 0}`,
        `اليوم: ${S.totalToday}`,
        `أيام متواصلة: ${S.streak || 0}`,
        "",
        "إحصائيات كل ذكر:",
        ...thikrLines,
        "",
        "تم التصدير من تطبيق سبحة",
    ];
    const blob = new Blob([lines.join("\n")], {
        type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tasbih-stats.txt";
    a.click();
}
function resetAll() {
    localStorage.removeItem(KEY);
    location.reload();
}

// ============================================================
// SWIPE HINT THIKR
// ============================================================
function updateThikrHint() {
    const hour = new Date().getHours();
    let hint = "";
    if (hour >= 4 && hour < 12) hint = "أذكار الصباح";
    else if (hour >= 16 && hour < 20) hint = "أذكار المساء";
    else if (new Date().getDay() === 5)
        hint = "يوم الجمعة — أكثر من الصلاة على النبي ﷺ";
    document.getElementById("thikr-sub").textContent =
        hint || "اضغط الخرزة أو اسحب للعدّ";
}

// ============================================================
// INIT
// ============================================================
function init() {
    renderBeads();
    renderSettings();
    updateThikrHint();

    // Restore bg scene
    document
        .querySelectorAll(".bg-scene")
        .forEach((s) => s.classList.remove("active"));
    document
        .getElementById("bg-" + (S.bgScene || "calm"))
        .classList.add("active");

    // Restore thikr text
    document.getElementById("thikr-text").textContent = S.currentThikr;
    document.getElementById("bb-thikr-text").textContent = S.currentThikr;

    // Restore mode chip
    const m = S.mode;
    document.querySelectorAll(".mode-chip").forEach((c) => {
        c.classList.toggle(
            "active",
            c.dataset.mode == m ||
                (m === "custom" && c.dataset.mode === "custom") ||
                (m === "inf" && c.dataset.mode === "inf")
        );
    });

    // Restore bead state (no rotation, just fill states)
    updateBeads();

    updateUI();
    setTimeout(updateThikrHint, 500);
}

init();
