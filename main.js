/**
 * ロックバナナ2 〜8大アルゴリズムと整列ボスの謎〜 (main.js)
 */
const sound = new LegoSoundEngine();
let playerLife = 14, ecans = 3, activeWeapon = 'buster';
let currentBossIdx = 0, bossHp = 14, bossQIdx = 0;
let eyeDx = 0, eyeDy = 0;
let gaugeTimer = null, readyTimer = null, isAttacking = false;
let pwGrid = new Array(25).fill(false);

const BOSSES = [
    {
        id: 0, name: 'バブルマン', sprite: 'tako', weapon: 'バブル交換', weakTo: '早期終了弾', dir: [-1, -1], defeated: false,
        topic: '隣接交換・昇順',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図1：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 78" width="100%" style="max-width:360px;">${[5,2,4,1].map((v,i)=>`<rect x="${56+i*66}" y="${58-v*9}" width="44" height="${v*9}" fill="${i<2?'#FACC15':'#38BDF8'}"/><text x="${78+i*66}" y="73" fill="#F8FAFC" font-size="11" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: 'バブルソートで「隣り合う2要素」を比較・交換するとき、昇順の1周目終了後に確定するのは？', opts: ['最大値が右端へ確定', '最小値が右端へ確定', '中央値が先頭へ確定'], ans: 0, hint: '大きい値が右へ押し出されるよ！' },
            { q: '要素数 n の配列に対するバブルソートの内側ループ比較上限は？', opts: ['n - 2 - i', 'n', 'n + 1'], ans: 0, hint: 'i+1 を参照するので配列外に注意！' },
        ]
    },
    {
        id: 1, name: '選択マン', sprite: 'chikuwa', weapon: '最小ロック', weakTo: 'バブル交換', dir: [0, -1], defeated: false,
        topic: '最小値選択・交換',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図2：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 66" width="100%" style="max-width:360px;">${[4,3,1,2].map((v,i)=>`<rect x="${56+i*66}" y="14" width="48" height="36" rx="5" fill="${v===1?'#EC4899':'#0F172A'}" stroke="#38BDF8"/><text x="${80+i*66}" y="37" fill="#FFF" font-size="13" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: '選択ソート（昇順）1周目の基本的な動きは？', opts: ['未整列の最小値を探して先頭と交換', '隣同士を全部交換', 'ランダムに入れ替える'], ans: 0, hint: '最小値の位置を覚えて最後に1回交換！' },
            { q: '[4, 3, 1, 2] の1周目交換後の並びは？', opts: ['[1, 3, 4, 2]', '[1, 4, 3, 2]', '[3, 4, 1, 2]'], ans: 0, hint: '先頭4と最小値1を直接スワップ！' },
        ]
    },
    {
        id: 2, name: '挿入マン', sprite: 'onigiri', weapon: 'インサート', weakTo: '最小ロック', dir: [1, -1], defeated: false,
        topic: '整列済みへの挿入',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図3：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 66" width="100%" style="max-width:360px;">${[2,5,8,4].map((v,i)=>`<rect x="${56+i*66}" y="14" width="48" height="36" rx="5" fill="${i===3?'#FACC15':'#14532D'}" stroke="#FFF"/><text x="${80+i*66}" y="37" fill="${i===3?'#000':'#FFF'}" font-size="13" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: 'トランプの手札を並べるのに最も近い整列アルゴリズムは？', opts: ['挿入ソート', '線形探索', 'ハフマン符号'], ans: 0, hint: '整列済みの列の正しい位置へ差し込む！' },
            { q: 'すでにほぼ昇順に並んでいる配列で高速に終わるのは？', opts: ['挿入ソート', '常に全通り交換', 'ランダムソート'], ans: 0, hint: 'ずらす回数がほぼ0で済むよ！' },
        ]
    },
    {
        id: 3, name: '線形マン', sprite: 'ham', weapon: 'リニア走査', weakTo: 'インサート', dir: [-1, 0], defeated: false,
        topic: '逐次探索・番兵法',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図4：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 56" width="100%" style="max-width:360px;">${[9,2,7,4,6].map((v,i)=>`<rect x="${30+i*62}" y="12" width="52" height="32" rx="4" fill="#0F172A" stroke="#38BDF8"/><text x="${56+i*62}" y="33" fill="#FFF" font-size="12" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: '未整列の配列でも確実に使える探索法は？', opts: ['線形探索', '二分探索', 'ハッシュ固定'], ans: 0, hint: '先頭から1個ずつ調べるから順番不問！' },
            { q: '要素数 10個 の配列に対する線形探索の最悪比較回数は？', opts: ['10回', '4回', '2回'], ans: 0, hint: '見つからない時は全要素を調べるよ！' },
        ]
    },
    {
        id: 4, name: '二分マン', sprite: 'penguin', weapon: 'ハーフカット', weakTo: 'リニア走査', dir: [1, 0], defeated: false,
        topic: '昇順前提・範囲半減',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図5：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 56" width="100%" style="max-width:360px;">${[5,12,18,27,34].map((v,i)=>`<rect x="${30+i*62}" y="12" width="52" height="32" rx="4" fill="${i===2?'#FACC15':'#0F172A'}" stroke="#22D3EE"/><text x="${56+i*62}" y="33" fill="${i===2?'#000':'#FFF'}" font-size="12" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: '二分探索を使うための必須前提条件は？', opts: ['データが整列済みであること', '要素数が奇数であること', '負の数がないこと'], ans: 0, hint: '大小比較で半分捨てるから順序が必須！' },
            { q: 'A[chuo] < target のとき、正しい更新式は？', opts: ['hidari = chuo + 1', 'hidari = chuo', 'migi = chuo + 1'], ans: 0, hint: '+1を忘れると無限ループの罠！' },
        ]
    },
    {
        id: 5, name: '再帰マン', sprite: 'wolf', weapon: '再帰コール', weakTo: 'ハーフカット', dir: [-1, 1], defeated: false,
        topic: '終了条件・スタック',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図6：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 72" width="100%" style="max-width:360px;"><rect x="30" y="14" width="90" height="40" rx="5" fill="#1D4ED8"/><text x="75" y="38" fill="#FFF" font-size="11" text-anchor="middle">fact(3)</text><text x="135" y="38" fill="#FACC15">→</text><rect x="155" y="14" width="90" height="40" rx="5" fill="#7E22CE"/><text x="200" y="38" fill="#FFF" font-size="11" text-anchor="middle">fact(2)</text><text x="260" y="38" fill="#FACC15">→</text><rect x="280" y="14" width="60" height="40" rx="5" fill="#15803D"/><text x="310" y="38" fill="#FFF" font-size="11" text-anchor="middle">1</text></svg></div></div>`,
        qs: [
            { q: '再帰関数で「無限呼び出し」を防ぐために絶対に必須なものは？', opts: ['終了条件（ベースケース）', 'グローバル変数', '2次元配列'], ans: 0, hint: 'n == 0 なら 1 を返すなどの出口！' },
            { q: 'fact(3) = 3 × fact(2)、fact(1) = 1 のとき fact(3) の値は？', opts: ['6', '3', '9'], ans: 0, hint: '3 × 2 × 1 = 6！' },
        ]
    },
    {
        id: 6, name: '配列マン', sprite: 'shiba', weapon: 'シフト壁', weakTo: '再帰コール', dir: [0, 1], defeated: false,
        topic: '左シフト・配列外参照',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図7：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 56" width="100%" style="max-width:360px;">${['A','B','C','D'].map((v,i)=>`<rect x="${56+i*64}" y="12" width="50" height="32" rx="4" fill="#0B2A7A" stroke="#38BDF8"/><text x="${81+i*64}" y="33" fill="#FFF" font-size="12" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        qs: [
            { q: '要素数 n の配列を左へ1つ詰める（L[i] = L[i+1]）ループ上限は？', opts: ['n - 2', 'n - 1', 'n'], ans: 0, hint: '最後が L[n-2] = L[n-1] になるよ！' },
            { q: '添字が 0〜4 の配列で L[5] を参照すると起きることは？', opts: ['配列外参照エラー', '自動で0が返る', '先頭に戻る'], ans: 0, hint: '5番目は存在しないのでエラー！' },
        ]
    },
    {
        id: 7, name: 'トレースマン', sprite: 'cat', weapon: '早期終了弾', weakTo: 'シフト壁', dir: [1, 1], defeated: false,
        topic: '交換フラグ・トレース',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図8：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 56" width="100%" style="max-width:360px;"><rect x="30" y="10" width="140" height="36" rx="6" fill="#78350F" stroke="#FACC15"/><text x="100" y="32" fill="#FEF08A" font-size="11" text-anchor="middle">changed == 0 ?</text><text x="190" y="32" fill="#FACC15">→</text><rect x="210" y="10" width="120" height="36" rx="6" fill="#14532D" stroke="#22C55E"/><text x="270" y="32" fill="#86EFAC" font-size="11" text-anchor="middle">繰り返し終了!</text></svg></div></div>`,
        qs: [
            { q: 'バブルソートの1周で交換フラグ changed が 0 のままなら？', opts: ['すでに整列済みで打ち切れる', '逆順になった', '最初からやり直し'], ans: 0, hint: '1回も交換不要＝全要素昇順！' },
            { q: '最小値探索で「同着なら最小番号を残す」比較記号は？', opts: ['<', '<=', '=='], ans: 0, hint: '<= だと後ろの番号に上書きされるよ！' },
        ]
    },
];

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
}
function restartApp() { sound.playClick(); showScreen('screen-title'); renderSelectGrid(); }
function toggleAudio() {
    const btn = document.getElementById('btn-audio');
    if (sound && btn) sound.toggleMute(btn, 'main');
}

function showTab(tab) {
    sound.playClick();
    showScreen('screen-play');
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`pane-${tab}`)?.classList.add('active');
    if (tab === 'password') renderPassword();
}

function updateHud() {
    const defCnt = BOSSES.filter(b => b.defeated).length;
    document.getElementById('rm-life') && (document.getElementById('rm-life').textContent = `${playerLife}/14`);
    document.getElementById('rm-ecan') && (document.getElementById('rm-ecan').textContent = String(ecans));
    document.getElementById('rm-boss-cnt') && (document.getElementById('rm-boss-cnt').textContent = `${defCnt}/8`);
    document.getElementById('rm-weapon') && (document.getElementById('rm-weapon').textContent = activeWeapon === 'buster' ? 'バスター' : activeWeapon);
    document.getElementById('btn-ecan') && (document.getElementById('btn-ecan').textContent = `🥫 E缶を使う（残${ecans}）`);
    document.getElementById('clear-boss') && (document.getElementById('clear-boss').textContent = `${defCnt}/8`);
    document.getElementById('clear-ecan') && (document.getElementById('clear-ecan').textContent = String(ecans));
}

function drawRmCenter() {
    const cv = document.getElementById('rm-center-cv');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (window.LegoPixelWorld) window.LegoPixelWorld.drawSprite(ctx, 'banana', 10, 10, 3.8, 0, { mood: 'doya' });
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(28, 30, 8, 8); ctx.fillRect(46, 30, 8, 8);
    ctx.fillStyle = '#000000';
    ctx.fillRect(30 + eyeDx * 2, 32 + eyeDy * 2, 4, 4);
    ctx.fillRect(48 + eyeDx * 2, 32 + eyeDy * 2, 4, 4);
}

function renderSelectGrid() {
    const wrap = document.getElementById('boss-select-grid');
    if (!wrap) return;
    const order = [0, 1, 2, 3, -1, 4, 5, 6, 7];
    wrap.innerHTML = order.map(idx => {
        if (idx === -1) return `<div class="rm-center"><canvas id="rm-center-cv" width="80" height="80"></canvas><span>ロックバナナ</span></div>`;
        const b = BOSSES[idx];
        return `<button type="button" class="rm-slot ${b.defeated ? 'defeated' : ''}" data-bidx="${idx}" onclick="openBoss(${idx})">
            <canvas width="32" height="32" data-sp="${b.sprite}"></canvas>
            <span>${b.name}${b.defeated ? ' ★' : ''}</span>
            <small>${b.defeated ? '撃破済' : b.topic}</small>
        </button>`;
    }).join('');
    if (window.LegoPixelWorld) {
        wrap.querySelectorAll('canvas[data-sp]').forEach(cv => {
            window.LegoPixelWorld.drawSprite(cv.getContext('2d'), cv.dataset.sp, 0, 0, 2, 0, { mood: 'kyomu' });
        });
    }
    wrap.querySelectorAll('.rm-slot').forEach(btn => {
        const b = BOSSES[Number(btn.dataset.bidx)];
        btn.addEventListener('mouseenter', () => {
            eyeDx = b.dir[0]; eyeDy = b.dir[1]; drawRmCenter();
            const m = document.getElementById('select-mutter');
            if (m) m.innerHTML = `<strong>${b.name}：</strong>弱点は「<code>${b.weakTo}</code>」！撃破で武器「<code>${b.weapon}</code>」GETバナ！`;
        });
    });
    drawRmCenter();
}

function renderVBar(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = Array.from({ length: 14 }, (_, i) => `<div class="vg-seg ${i < val ? '' : 'off'}"></div>`).join('');
}

function openBoss(idx) {
    clearInterval(gaugeTimer); clearTimeout(readyTimer); isAttacking = false;
    currentBossIdx = idx;
    bossHp = 14;
    bossQIdx = 0;
    showTab('battle');
    renderBattle();
    const readyEl = document.getElementById('bat-ready');
    if (readyEl) {
        readyEl.classList.remove('show');
        void readyEl.offsetWidth;
        readyEl.classList.add('show');
        readyTimer = setTimeout(() => readyEl.classList.remove('show'), 460);
    }
    let cur = 0;
    renderVBar('vg-boss', 0);
    gaugeTimer = setInterval(() => {
        cur++;
        renderVBar('vg-boss', cur);
        if (sound && sound.playTone) sound.playTone(580 + cur * 32, 0.035, 'square', 0.05);
        if (cur >= 14) { clearInterval(gaugeTimer); gaugeTimer = null; }
    }, 25);
}

function renderWeaponBar() {
    const b = BOSSES[currentBossIdx];
    const bar = document.getElementById('weapon-bar');
    if (!bar) return;
    const owned = ['buster', ...BOSSES.filter(x => x.defeated).map(x => x.weapon)];
    bar.innerHTML = owned.map(w => {
        const label = w === 'buster' ? 'バスター' : w;
        const isWeak = w === b.weakTo;
        return `<button type="button" class="wpn-btn ${activeWeapon === w ? 'active' : ''} ${isWeak ? 'weak' : ''}" onclick="equipWeapon('${w}')">${label}${isWeak ? ' ★弱点!' : ''}</button>`;
    }).join('');
}

function equipWeapon(w) { activeWeapon = w; sound.playClick(); updateHud(); renderBattle(); }

function renderBattle() {
    const b = BOSSES[currentBossIdx];
    const isWeak = activeWeapon === b.weakTo;
    document.getElementById('bat-boss-name') && (document.getElementById('bat-boss-name').textContent = `VS ${b.name}`);
    document.getElementById('bat-weak-info') && (document.getElementById('bat-weak-info').textContent = isWeak ? `★弱点命中モード(2倍!)` : `弱点: ${b.weakTo}`);
    renderWeaponBar();
    renderVBar('vg-player', playerLife);
    renderVBar('vg-boss', bossHp);
    if (window.LegoPixelWorld) {
        const pc = document.getElementById('bat-p-cv');
        const bc = document.getElementById('bat-b-cv');
        if (pc) { pc.getContext('2d').clearRect(0, 0, 56, 56); window.LegoPixelWorld.drawSprite(pc.getContext('2d'), 'banana', 4, 4, 3, 0, { mood: 'doya' }); }
        if (bc) { bc.getContext('2d').clearRect(0, 0, 56, 56); window.LegoPixelWorld.drawSprite(bc.getContext('2d'), b.sprite, 4, 4, 3, 0, { mood: bossHp <= 0 ? 'sleep' : 'kyomu' }); }
    }
    document.getElementById('bat-svg') && (document.getElementById('bat-svg').innerHTML = b.svg);
    const qBox = document.getElementById('bat-q-box');
    if (!qBox) return;
    if (bossHp <= 0) {
        qBox.innerHTML = `<strong style="color:#86EFAC;">🎉 ${b.name} を撃破！！武器「${b.weapon}」獲得！</strong>`;
        return;
    }
    const qObj = b.qs[bossQIdx % b.qs.length];
    qBox.innerHTML = `<div><strong>${qObj.q}</strong></div>
        <div class="bat-opts">${qObj.opts.map((o, i) => `<button type="button" class="opt-btn" onclick="attackBoss(${i}, ${qObj.ans}, this)">${o}</button>`).join('')}</div>`;
    updateHud();
}

function attackBoss(pick, ans, btn) {
    const b = BOSSES[currentBossIdx];
    const msg = document.getElementById('bat-msg');
    if (pick === ans) {
        if (isAttacking || bossHp <= 0) return;
        isAttacking = true;
        clearInterval(gaugeTimer); gaugeTimer = null;
        const prevHp = bossHp;
        const dmg = activeWeapon === b.weakTo ? 14 : 7;
        bossHp = Math.max(0, bossHp - dmg);
        const beamEl = document.getElementById('bat-beam');
        const bossCv = document.getElementById('bat-b-cv');
        if (beamEl) { beamEl.classList.remove('fire'); void beamEl.offsetWidth; beamEl.classList.add('fire'); }
        if (bossCv) { bossCv.classList.remove('boss-hit'); void bossCv.offsetWidth; bossCv.classList.add('boss-hit'); }
        sound.playSuccess();
        let shownHp = prevHp, step = 0;
        renderVBar('vg-boss', shownHp);
        gaugeTimer = setInterval(() => {
            shownHp--; step++;
            renderVBar('vg-boss', Math.max(0, shownHp));
            if (sound && sound.playTone) sound.playTone(420 - step * 16, 0.035, 'square', 0.05);
            if (shownHp <= bossHp) {
                clearInterval(gaugeTimer); gaugeTimer = null;
                isAttacking = false;
                if (bossHp <= 0) {
                    const first = !b.defeated;
                    b.defeated = true;
                    updateHud();
                    renderBattle();
                    refreshCastleGuideBtns();
                    if (first) {
                        const wg = document.getElementById('wg-banner');
                        const wt = document.getElementById('wg-text');
                        if (wt) wt.innerHTML = `武器 <strong>「${b.weapon}」</strong> を手に入れた！<br>他のボスに2倍ダメージ＆Dr.バグ城の弱点スキャンが解放だバナ！`;
                        if (wg) wg.style.display = 'flex';
                    }
                } else {
                    bossQIdx++;
                    if (msg) msg.textContent = `💥 命中！${dmg}ダメージ！あと1発バナ！`;
                    renderBattle();
                }
            }
        }, 36);
    } else {
        playerLife = Math.max(2, playerLife - 2);
        sound.playAlert();
        btn.classList.add('wrong');
        if (msg) msg.textContent = `痛いバナ！E缶で回復＆誤答カットできるバナ！`;
        renderVBar('vg-player', playerLife);
        updateHud();
    }
}

function useEcan() {
    if (ecans <= 0) { sound.playAlert(); return; }
    ecans--; playerLife = 14;
    const b = BOSSES[currentBossIdx];
    const qObj = b.qs[bossQIdx % b.qs.length];
    const btns = Array.from(document.querySelectorAll('#bat-q-box .opt-btn'));
    const wrongBtn = btns.find((el, i) => i !== qObj.ans);
    if (wrongBtn) wrongBtn.classList.add('cut');
    sound.playSuccess();
    document.getElementById('bat-msg') && (document.getElementById('bat-msg').textContent = `🥫 E缶全回復＋ヒント：「${qObj.hint}」`);
    renderVBar('vg-player', playerLife);
    updateHud();
}

function closeWeaponGet() {
    document.getElementById('wg-banner').style.display = 'none';
    restartApp();
}

function setRowParity(rowIdx, bits4) {
    const base = rowIdx * 5;
    let ones = 0;
    for (let c = 0; c < 4; c++) {
        pwGrid[base + c] = Boolean(bits4[c]);
        if (pwGrid[base + c]) ones++;
    }
    pwGrid[base + 4] = (ones % 2) === 1;
}
function syncPwFromState() {
    const defCnt = BOSSES.filter(b => b.defeated).length;
    setRowParity(0, [BOSSES[0].defeated, BOSSES[1].defeated, BOSSES[2].defeated, BOSSES[3].defeated]);
    setRowParity(1, [BOSSES[4].defeated, BOSSES[5].defeated, BOSSES[6].defeated, BOSSES[7].defeated]);
    setRowParity(2, [Boolean(defCnt & 8), Boolean(defCnt & 4), Boolean(defCnt & 2), Boolean(defCnt & 1)]);
    setRowParity(3, [Boolean(ecans & 8), Boolean(ecans & 4), Boolean(ecans & 2), Boolean(ecans & 1)]);
    setRowParity(4, [false, false, false, false]);
}
function renderPassword(fromCurrent = true) {
    const wrap = document.getElementById('pw-grid');
    if (!wrap) return;
    if (fromCurrent) syncPwFromState();
    const bits = BOSSES.map((_, i) => {
        const idx = i < 4 ? i : i + 1;
        return pwGrid[idx] ? '1' : '0';
    }).join('');
    wrap.innerHTML = Array.from({ length: 25 }, (_, i) => {
        const row = String.fromCharCode(65 + Math.floor(i / 5));
        const col = (i % 5) + 1;
        const on = pwGrid[i];
        return `<button type="button" class="pw-cell ${on ? 'on' : ''} ${col === 5 ? 'parity' : ''}" data-pidx="${i}" onclick="togglePwCell(${i})">${row}${col}${col === 5 ? '(P)' : ''}<div class="pw-dot"></div></button>`;
    }).join('');
    const defCnt = BOSSES.filter(b => b.defeated).length;
    document.getElementById('pw-summary') && (document.getElementById('pw-summary').textContent = `現在撃破 ${defCnt}/8 体（入力8bit: ${bits}）`);
    const wc = document.getElementById('weak-chart');
    if (wc) wc.innerHTML = '<strong>弱点ループ早見：</strong>' + BOSSES.map(b => `${b.name} ← ${b.weakTo}`).join(' ／ ');
}
function togglePwCell(i) {
    pwGrid[i] = !pwGrid[i];
    sound.playClick();
    renderPassword(false);
    const st = document.getElementById('pw-status');
    if (st) { st.className = 'pw-status'; st.textContent = '編集中…「🔑 パスワード復元」で偶数パリティ検算するバナ！'; }
}
function clearPwGrid() {
    pwGrid.fill(false);
    sound.playClick();
    renderPassword(false);
    const st = document.getElementById('pw-status');
    if (st) { st.className = 'pw-status'; st.textContent = '全セルをクリアしたバナ！赤丸を入れて復元できるバナ！'; }
}
function applyPassword() {
    const st = document.getElementById('pw-status');
    for (let r = 0; r < 5; r++) {
        let cnt = 0;
        for (let c = 0; c < 5; c++) if (pwGrid[r * 5 + c]) cnt++;
        if (cnt % 2 !== 0) {
            const rName = String.fromCharCode(65 + r);
            sound.playAlert();
            if (st) {
                st.className = 'pw-status err';
                st.textContent = `❌ PASSWORD ERROR：行${rName}の赤丸が${cnt}個（奇数）！偶数パリティ違反バナ！`;
            }
            return;
        }
    }
    for (let i = 0; i < 4; i++) BOSSES[i].defeated = Boolean(pwGrid[i]);
    for (let i = 0; i < 4; i++) BOSSES[4 + i].defeated = Boolean(pwGrid[5 + i]);
    const defCnt = BOSSES.filter(b => b.defeated).length;
    updateHud(); renderSelectGrid(); refreshCastleGuideBtns();
    sound.playSuccess();
    if (st) {
        st.className = 'pw-status ok';
        st.textContent = `✅ PASSWORD OK！全5行パリティ正常・撃破 ${defCnt}/8 体を復元したバナ！`;
    }
    renderPassword(false);
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：整列＆探索アルゴリズム', soundEngine: sound,
    tabs: [
        { label: '1. 3大ソート', html: '<div class="lego-concept-card" style="margin-top:0;margin-bottom:8px;"><img src="./card_binary_loop.jpg" alt="🔁 1コマ攻略：二分探索の +1 / -1 忘れで無限ループ！" loading="lazy"><div class="lego-concept-meta"><h5>🔁 1コマ攻略：二分探索の +1 / -1 忘れで無限ループ！</h5><p>整列済み配列を毎回半分に絞る時は、確認済みの中央 chuo を必ず外して更新しよう！</p></div></div><p><strong>バブル</strong>=隣を交換 / <strong>選択</strong>=最小を探して交換 / <strong>挿入</strong>=整列済みへ差し込む。</p><svg viewBox="0 0 360 72" width="100%" style="max-width:360px;background:#02091E;border:1px solid #38BDF8;border-radius:6px;"><text x="180" y="30" fill="#FACC15" font-size="12" text-anchor="middle">昇順ソート1周目：バブルは右端(最大)確定</text><text x="180" y="52" fill="#86EFAC" font-size="12" text-anchor="middle">選択は左端(最小)確定！</text></svg>' },
        { label: '2. 探索比較', html: '<p>線形探索=最悪 <code>N回</code> / 二分探索=整列済必須で最悪約 <code>log₂N回</code>（切り上げ）。</p><svg viewBox="0 0 360 72" width="100%" style="max-width:360px;background:#02091E;border:1px solid #22D3EE;border-radius:6px;"><text x="180" y="42" fill="#67E8F9" font-size="12" text-anchor="middle">N=32：線形32回 vs 二分最大6回！</text></svg>' },
        { label: '3. 再帰＆DNCL', html: '<p>再帰は<strong>終了条件</strong>が必須。左シフトは <code>0〜n-2</code>。交換0回なら <code>changed==0</code> で早期終了！</p>' },
    ]
});

const quizDataRaw = [
    {
        title: 'Q1. バブルソート1周目の終了結果',
        conceptCard: {"img": "./card_binary_loop.jpg", "title": "🔁 1コマ攻略：二分探索の +1 / -1 忘れで無限ループ！", "caption": "整列済み配列を毎回半分に絞る時は、確認済みの中央 chuo を必ず外して更新しよう！"},
        text: '図の配列 <code>[5, 2, 4, 1]</code> を昇順バブルソートで1周（先頭から隣同士を比較交換）した結果はどれか。',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図9：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 66" width="100%" style="max-width:360px;">${[5,2,4,1].map((v,i)=>`<rect x="${56+i*66}" y="14" width="48" height="36" rx="4" fill="#0B2A7A" stroke="#38BDF8"/><text x="${80+i*66}" y="37" fill="#FFF" font-size="13" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        opts: ['[1, 2, 4, 5]', '[2, 4, 1, 5]', '[2, 1, 4, 5]', '[1, 5, 2, 4]'],
        ans: 1, exp: '(5,2)→[2,5,4,1]、(5,4)→[2,4,5,1]、(5,1)→[2,4,1,5] となります。',
        elimReasons: {
            '[1, 2, 4, 5]': '1周だけでは左側の小さい値が一気に先頭まで移動しきれません。',
            '[2, 1, 4, 5]': '2番目で5と4を比べた結果、5の後ろは4ではなく1が最後に残ります。',
            '[1, 5, 2, 4]': '先頭から隣同士を交換すると、最大値5は途中にとどまりません。'
        }
    },
    {
        title: 'Q2. 選択ソート1周目の交換結果',
        text: '図の配列 <code>[4, 3, 1, 2]</code> を昇順選択ソートで1周（最小値を先頭と交換）した結果はどれか。',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図10：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 66" width="100%" style="max-width:360px;">${[4,3,1,2].map((v,i)=>`<rect x="${56+i*66}" y="14" width="48" height="36" rx="4" fill="#0B2A7A" stroke="#FACC15"/><text x="${80+i*66}" y="37" fill="#FFF" font-size="13" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        opts: ['[3, 4, 1, 2]', '[1, 4, 3, 2]', '[1, 3, 4, 2]', '[2, 3, 1, 4]'],
        ans: 2, exp: '最小値1（添字2）と先頭4（添字0）を交換するので [1, 3, 4, 2] です。',
        elimReasons: {
            '[3, 4, 1, 2]': 'これは先頭2つの隣接交換であり、最小値1がまだ先頭に来ていません。',
            '[1, 4, 3, 2]': '先頭の4は最小値のあった元の位置へ入るため、2番目には行きません。',
            '[2, 3, 1, 4]': '全体の中で最小の値を選ばずに右端の値と入れ替えています。'
        }
    },
    {
        title: 'Q3. 挿入ソートの差し込み結果',
        text: '整列済み部分 <code>[2, 5, 8]</code> の次に <code>4</code> を昇順で挿入した結果はどれか。',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図11：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 66" width="100%" style="max-width:360px;">${[2,5,8,4].map((v,i)=>`<rect x="${56+i*66}" y="14" width="48" height="36" rx="4" fill="${i===3?'#78350F':'#14532D'}" stroke="#FFF"/><text x="${80+i*66}" y="37" fill="#FFF" font-size="13" font-weight="bold" text-anchor="middle">${v}</text>`).join('')}</svg></div></div>`,
        opts: ['[4, 2, 5, 8]', '[2, 4, 5, 8]', '[2, 5, 4, 8]', '[2, 5, 8, 4]'],
        ans: 1, exp: '8→5の左へ差し込まれるため [2, 4, 5, 8] です。',
        elimReasons: {
            '[4, 2, 5, 8]': '先頭の2は4より小さいため、順番が逆転してしまっています。',
            '[2, 5, 4, 8]': '5と4の大小関係が崩れており、昇順になっていません。',
            '[2, 5, 8, 4]': '挿入処理が一度も反映されておらず、元のままです。'
        }
    },
    {
        title: 'Q4. バブルソート早期終了フラグ',
        text: '図の <code>changed == 0</code> 判定を入れる目的として正しいものはどれか。',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図12：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 62" width="100%" style="max-width:360px;"><rect x="60" y="12" width="240" height="38" rx="6" fill="#0B2A7A" stroke="#FACC15"/><text x="180" y="36" fill="#FDE047" font-size="12" font-family="Consolas" text-anchor="middle">もし changed == 0 ならば 終了</text></svg></div></div>`,
        opts: ['比較回数を毎回2倍に増やす', '配列の要素を逆順に並べ直す', '交換0回なら整列完了で終了', '添字が負になるまで繰り返す'],
        ans: 2, exp: '1周を通して交換が1回もなければすでに整列済みのため無駄な周回を省けます。',
        elimReasons: {
            '比較回数を毎回2倍に増やす': '判定でループを抜ける仕組みであり、処理量は減らす方向です。',
            '配列の要素を逆順に並べ直す': '交換回数のフラグは並び順の反転処理とは関係ありません。',
            '添字が負になるまで繰り返す': '負の添字は配列外参照の原因であり、終了目的ではありません。'
        }
    },
    {
        title: 'Q5. 線形探索と二分探索の比較回数',
        text: 'データ数 <code>N = 32</code> の整列済み配列における最悪比較回数（目安）はどれか。',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図13：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 64" width="100%" style="max-width:360px;"><line x1="40" y1="50" x2="320" y2="50" stroke="#94A3B8" stroke-width="2"/><line x1="40" y1="50" x2="300" y2="12" stroke="#EF4444" stroke-width="2.5"/><line x1="40" y1="50" x2="300" y2="40" stroke="#22D3EE" stroke-width="2.5"/><text x="275" y="20" fill="#FCA5A5" font-size="10">線形</text><text x="275" y="38" fill="#67E8F9" font-size="10">二分</text></svg></div></div>`,
        opts: ['線形16回・二分6回である', '線形32回・二分6回である', '線形32回・二分16回である', '線形8回・二分4回である'],
        ans: 1, exp: '線形は32回、二分は 32→16→8→4→2→1 で最大6回となります。',
        elimReasons: {
            '線形16回・二分6回である': '線形探索の最悪ケースは半分ではなく全要素を調べる必要があります。',
            '線形32回・二分16回である': '二分探索は毎回半分に絞るため、32の半分(16回)もかかりません。',
            '線形8回・二分4回である': 'どちらの値もN=32の最悪ケースより大幅に少なすぎます。'
        }
    },
    {
        title: 'Q6. 再帰関数 fact(4) の返却値',
        text: '図のコールスタックで <code>fact(n) = n × fact(n-1)</code>（<code>fact(1)=1</code>）を実行したとき <code>fact(4)</code> は？',
        svg: `<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図14：問題資料</div><div class="mock-vis-svg-box"><svg viewBox="0 0 360 62" width="100%" style="max-width:360px;"><text x="180" y="36" fill="#FDE047" font-size="13" font-family="Consolas" text-anchor="middle">fact(4) → 4 × 3 × 2 × 1 = ?</text></svg></div></div>`,
        opts: ['返却値は合計 10 である', '返却値は合計 16 である', '返却値は合計 24 である', '返却値は合計 32 である'],
        ans: 2, exp: '4 × 3 × 2 × 1 = 24 です。',
        elimReasons: {
            '返却値は合計 10 である': 'それは 4+3+2+1 の足し算の結果であり、階乗の掛け算ではありません。',
            '返却値は合計 16 である': '4×4 の値になっており、n-1 の再帰的な減少を反映していません。',
            '返却値は合計 32 である': '3の倍数を含まない値であり、図の掛け算と一致しません。'
        }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() {
    const slots = LegoUI.buildBalancedSlots(quizDataRaw.length, 4);
    quizData = quizDataRaw.map((q, idx) => {
        const ansText = q.opts[q.ans];
        const dist = q.opts.filter((_, i) => i !== q.ans);
        const slot = slots[idx] % 4;
        const newOpts = []; let di = 0;
        for (let s = 0; s < 4; s++) newOpts.push(s === slot ? ansText : dist[di++]);
        return { ...q, opts: newOpts, ans: slot };
    });
}
function getGuideBtnLabel() {
    const defCnt = BOSSES.filter(b => b.defeated).length;
    return defCnt > 0 ? `🔫 弱点スキャン（武器${defCnt}種で2択カット＆絞込理由）` : '💡 絞込ガイド（1択カット＆絞込理由）';
}
function refreshCastleGuideBtns() {
    const defCnt = BOSSES.filter(b => b.defeated).length;
    const label = getGuideBtnLabel();
    document.querySelectorAll('.quiz-guide-btn').forEach(btn => {
        btn.textContent = label;
        btn.classList.toggle('weapon-ready', defCnt > 0);
    });
}
function runQuizGuide(qi) {
    const q = quizData[qi];
    if (!q) return;
    const defCnt = BOSSES.filter(b => b.defeated).length;
    const cutCount = defCnt > 0 ? 2 : 1;
    const wrongs = q.opts.map((_, idx) => idx).filter(idx => idx !== q.ans);
    const targets = wrongs.slice(0, cutCount);
    const lines = [];
    targets.forEach(oi => {
        const row = document.getElementById(`qrow-${qi}-${oi}`);
        if (row) {
            row.classList.add('elim');
            row.querySelector('.quiz-elim-btn')?.classList.add('active');
        }
        const optText = q.opts[oi];
        const reason = (q.elimReasons && q.elimReasons[optText]) || '図や定義と照らし合わせると矛盾する選択肢です。';
        lines.push(`<div>✂️ <strong>${oi + 1}. ${optText}</strong> を除外：${reason}</div>`);
    });
    const box = document.getElementById(`qguide-${qi}`);
    if (box) {
        const head = defCnt > 0 ? `<strong>🔫 弱点スキャン発動（撃破武器${defCnt}種連動）：</strong>` : '<strong>💡 絞込ガイド：</strong>';
        box.innerHTML = head + lines.join('');
        box.classList.add('show');
    }
    sound.playClick();
}
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    const defCnt = BOSSES.filter(b => b.defeated).length;
    const gLabel = getGuideBtnLabel();
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="quiz-qtitle">${q.title}</div><div class="quiz-qtext">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <div class="quiz-guide-row">
            <button type="button" class="quiz-guide-btn ${defCnt > 0 ? 'weapon-ready' : ''}" data-qi="${qi}" onclick="runQuizGuide(${qi})">${gLabel}</button>
            <div class="quiz-guide-box" id="qguide-${qi}"></div>
        </div>
        <div class="quiz-opts">${q.opts.map((opt, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${opt}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    oi === q.ans ? sound.playSuccess() : sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解バナ！</strong>' : '❌ <strong>不正解バナ！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    updateHud();
    LegoUI.mountPasscodeBox('passcode-slot', 'バブル交換と二分探索の弱点武器でDrバグ城を完全撃破バナ', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: 'Dr.バグ城制覇', earned: qCnt === 6 }]
    });
}

renderSelectGrid();
prepareQuiz();
renderQuiz();
updateHud();
