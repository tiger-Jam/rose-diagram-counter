// ローズダイアグラム カウンター

const SECTION_COUNT = 18;
const ANGLE_STEP = 20;

// デフォルトキー設定
const DEFAULT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o'];

// 状態
let counts = new Array(SECTION_COUNT).fill(0);
let keyBindings = [...DEFAULT_KEYS];
let rotationOffset = 0; // 回転オフセット（セクション単位）
let history = []; // 操作履歴

// DOM要素
const canvas = document.getElementById('roseCanvas');
const ctx = canvas.getContext('2d');
const counterGrid = document.getElementById('counterGrid');
const settingsModal = document.getElementById('settingsModal');
const keySettingsDiv = document.getElementById('keySettings');

// 初期化
function init() {
    loadSettings();
    loadCounts();
    renderCounterGrid();
    drawRoseDiagram();
    setupEventListeners();
}

// 設定をローカルストレージから読み込み
function loadSettings() {
    const saved = localStorage.getItem('roseKeyBindings');
    if (saved) {
        keyBindings = JSON.parse(saved);
    }
}

// カウントをローカルストレージから読み込み
function loadCounts() {
    const saved = localStorage.getItem('roseCounts');
    if (saved) {
        counts = JSON.parse(saved);
    }
}

// 設定を保存
function saveSettings() {
    localStorage.setItem('roseKeyBindings', JSON.stringify(keyBindings));
}

// カウントを保存
function saveCounts() {
    localStorage.setItem('roseCounts', JSON.stringify(counts));
}

// カウンターグリッドを描画
function renderCounterGrid() {
    counterGrid.innerHTML = '';
    for (let i = 0; i < SECTION_COUNT; i++) {
        const startAngle = i * ANGLE_STEP;
        const endAngle = startAngle + ANGLE_STEP;
        const item = document.createElement('div');
        item.className = 'counter-item';
        item.dataset.index = i;
        item.innerHTML = `
            <div class="angle">${startAngle}° - ${endAngle}°</div>
            <div class="key">[${keyBindings[i]}]</div>
            <div class="count">${counts[i]}</div>
        `;
        item.addEventListener('click', () => incrementCount(i));
        counterGrid.appendChild(item);
    }
}

// カウントを増加
function incrementCount(index) {
    const mirror = document.getElementById('mirrorToggle').checked;
    const oppositeIndex = (index + SECTION_COUNT / 2) % SECTION_COUNT;

    history.push({ index, mirror }); // 履歴に追加
    counts[index]++;
    if (mirror) {
        counts[oppositeIndex]++;
    }
    saveCounts();
    updateCounterDisplay(index);
    if (mirror) {
        updateCounterDisplay(oppositeIndex);
    }
    drawRoseDiagram();
    flashCounter(index);
    if (mirror) {
        flashCounter(oppositeIndex);
    }
}

// 一個前に戻る
function undo() {
    if (history.length === 0) return;
    const entry = history.pop();
    const index = entry.index;
    const oppositeIndex = (index + SECTION_COUNT / 2) % SECTION_COUNT;

    if (counts[index] > 0) {
        counts[index]--;
        updateCounterDisplay(index);
    }
    if (entry.mirror && counts[oppositeIndex] > 0) {
        counts[oppositeIndex]--;
        updateCounterDisplay(oppositeIndex);
    }
    saveCounts();
    drawRoseDiagram();
}

// カウント表示を更新
function updateCounterDisplay(index) {
    const item = counterGrid.children[index];
    if (item) {
        item.querySelector('.count').textContent = counts[index];
    }
}

// カウンターをフラッシュ
function flashCounter(index) {
    const item = counterGrid.children[index];
    if (item) {
        item.classList.add('active');
        setTimeout(() => item.classList.remove('active'), 150);
    }
}

// ローズダイアグラムを描画
function drawRoseDiagram() {
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) / 2 - 50;

    // クリア
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, width, height);

    // 最大値を取得
    const maxCount = Math.max(...counts, 1);

    // グリッド線を描画
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let r = 0.25; r <= 1; r += 0.25) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, maxRadius * r, 0, Math.PI * 2);
        ctx.stroke();
    }

    // 回転オフセット（度）
    const rotationDeg = rotationOffset * ANGLE_STEP;

    // 方位線を描画
    for (let i = 0; i < SECTION_COUNT; i++) {
        const angle = (i * ANGLE_STEP - 90 + rotationDeg) * Math.PI / 180;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(
            centerX + Math.cos(angle) * maxRadius,
            centerY + Math.sin(angle) * maxRadius
        );
        ctx.stroke();
    }

    // セクションを描画
    for (let i = 0; i < SECTION_COUNT; i++) {
        if (counts[i] === 0) continue;

        const startAngle = (i * ANGLE_STEP - 90 + rotationDeg) * Math.PI / 180;
        const endAngle = ((i + 1) * ANGLE_STEP - 90 + rotationDeg) * Math.PI / 180;
        const radius = (counts[i] / maxCount) * maxRadius;

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();

        ctx.fillStyle = 'rgba(100, 100, 100, 0.7)';
        ctx.fill();
        ctx.strokeStyle = '#888';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // 角度目盛りを描画（N,E,S,Wの位置はスキップ）
    ctx.fillStyle = '#888';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < SECTION_COUNT; i++) {
        const angle = i * ANGLE_STEP;
        const displayAngle = (angle + rotationDeg + 360) % 360;
        // 0°, 90°, 180°, 270°はN,E,S,Wと被るのでスキップ
        if (displayAngle === 0 || displayAngle === 90 || displayAngle === 180 || displayAngle === 270) continue;
        const rad = (angle - 90 + rotationDeg) * Math.PI / 180;
        const x = centerX + Math.cos(rad) * (maxRadius + 15);
        const y = centerY + Math.sin(rad) * (maxRadius + 15);
        ctx.fillText(`${angle}°`, x, y);
    }

    // 主要方位ラベル (N, E, S, W) - 固定位置
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    const mainDirections = [
        { angle: 0, label: 'N' },
        { angle: 90, label: 'E' },
        { angle: 180, label: 'S' },
        { angle: 270, label: 'W' }
    ];

    mainDirections.forEach(({ angle, label }) => {
        const rad = (angle - 90) * Math.PI / 180;
        const x = centerX + Math.cos(rad) * (maxRadius + 28);
        const y = centerY + Math.sin(rad) * (maxRadius + 28);
        ctx.fillText(label, x, y);
    });

    // 右下に総数を表示
    const total = counts.reduce((a, b) => a + b, 0);
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`n=${total}`, width - 10, height - 10);
}

// イベントリスナー設定
function setupEventListeners() {
    // キーボードイベント
    document.addEventListener('keydown', (e) => {
        // モーダルが開いている時は無視
        if (settingsModal.classList.contains('show')) return;

        // Ctrl+Z または Cmd+Z で戻る
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            undo();
            return;
        }

        const key = e.key.toLowerCase();
        const visualIndex = keyBindings.findIndex(k => k.toLowerCase() === key);
        if (visualIndex !== -1) {
            // 見た目の位置から実際のセクションを計算（回転を引く）
            const actualIndex = (visualIndex - rotationOffset + SECTION_COUNT) % SECTION_COUNT;
            incrementCount(actualIndex);
        }
    });

    // 回転ボタン
    document.getElementById('rotateLeft').addEventListener('click', () => {
        rotationOffset = (rotationOffset - 1 + SECTION_COUNT) % SECTION_COUNT;
        updateRotationDisplay();
        drawRoseDiagram();
    });

    document.getElementById('rotateRight').addEventListener('click', () => {
        rotationOffset = (rotationOffset + 1) % SECTION_COUNT;
        updateRotationDisplay();
        drawRoseDiagram();
    });

    // エクスポートボタン
    document.getElementById('exportBtn').addEventListener('click', exportCSV);

    // インポートボタン
    document.getElementById('importBtn').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });

    // ファイル選択時
    document.getElementById('importFile').addEventListener('change', importCSV);

    // リセットボタン
    document.getElementById('resetBtn').addEventListener('click', () => {
        if (confirm('カウントをリセットしますか？')) {
            counts = new Array(SECTION_COUNT).fill(0);
            saveCounts();
            renderCounterGrid();
            drawRoseDiagram();
        }
    });

    // 設定ボタン
    document.getElementById('settingsBtn').addEventListener('click', openSettings);

    // 設定保存ボタン
    document.getElementById('saveSettings').addEventListener('click', () => {
        saveKeySettings();
        closeSettings();
    });

    // 設定閉じるボタン
    document.getElementById('closeSettings').addEventListener('click', closeSettings);

    // モーダル外クリックで閉じる
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            closeSettings();
        }
    });
}

// CSVエクスポート
function exportCSV() {
    let csv = '角度,カウント\n';
    for (let i = 0; i < SECTION_COUNT; i++) {
        const angle = i * ANGLE_STEP;
        csv += `${angle},${counts[i]}\n`;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rose_diagram_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

// CSVインポート
function importCSV(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const text = event.target.result;
        const lines = text.trim().split('\n');

        // ヘッダーをスキップ
        const dataLines = lines.slice(1);

        // カウントをリセット
        counts = new Array(SECTION_COUNT).fill(0);

        dataLines.forEach(line => {
            const [angle, count] = line.split(',').map(s => parseInt(s.trim(), 10));
            if (!isNaN(angle) && !isNaN(count)) {
                const index = angle / ANGLE_STEP;
                if (index >= 0 && index < SECTION_COUNT) {
                    counts[index] = count;
                }
            }
        });

        saveCounts();
        renderCounterGrid();
        drawRoseDiagram();
    };
    reader.readAsText(file);

    // 同じファイルを再選択できるようにリセット
    e.target.value = '';
}

// 設定モーダルを開く
function openSettings() {
    keySettingsDiv.innerHTML = '';
    for (let i = 0; i < SECTION_COUNT; i++) {
        const startAngle = i * ANGLE_STEP;
        const endAngle = startAngle + ANGLE_STEP;
        const item = document.createElement('div');
        item.className = 'key-setting-item';
        item.innerHTML = `
            <label>${startAngle}° - ${endAngle}°</label>
            <input type="text" maxlength="1" value="${keyBindings[i]}" data-index="${i}">
        `;
        keySettingsDiv.appendChild(item);
    }
    settingsModal.classList.add('show');
}

// キー設定を保存
function saveKeySettings() {
    const inputs = keySettingsDiv.querySelectorAll('input');
    inputs.forEach((input, i) => {
        if (input.value) {
            keyBindings[i] = input.value;
        }
    });
    saveSettings();
    renderCounterGrid();
}

// 設定モーダルを閉じる
function closeSettings() {
    settingsModal.classList.remove('show');
}

// 回転表示を更新
function updateRotationDisplay() {
    const deg = rotationOffset * ANGLE_STEP;
    document.getElementById('rotationDisplay').textContent = `回転: ${deg}°`;
}

// 初期化実行
init();
