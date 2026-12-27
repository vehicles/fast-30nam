// ==================== F30N · THỂ THỨC HỘI THAO (chọn thể thức + tạo lịch cho từng môn) ====================
// Nạp TRƯỚC app-fixed.js. Các hàm ở đây chỉ dùng biến của app-fixed.js (sportTournamentsData, activeSportTourney...)
// lúc chạy, nên thứ tự nạp không ảnh hưởng.
// Dữ liệu: f30nSportTournaments/{môn}/fmt = { type, cfg, builtSig } (chỉ BTC ghi, như phần còn lại của node môn).
// Mỗi trận có thể thêm: stage ('rr' vòng tròn | 'ko' chung kết), tie (mã lượt gặp nhau đồng đội),
// sub (tên trận nhỏ), decider (trận quyết định khi hòa), pk ('A'|'B' đội thắng luân lưu, bóng đá vòng chung kết).
// Trọng tài vẫn chỉ ghi scoreA/scoreB/isLive/finished nên Rules giữ nguyên.

const HT_TEAM_IDS = ['FHN', 'FDN', 'FSG'];

const HT_FORMATS = {
    mlp_wave: {
        name: 'MLP cuộn sóng',
        short: 'Mỗi lượt gặp nhau là 1 trận đồng đội chạm N điểm, đổi cặp VĐV sau mỗi M điểm (tính tổng điểm 2 đội).',
        sports: ['Pickleball']
    },
    mlp_standard: {
        name: 'MLP chuẩn',
        short: 'Mỗi lượt gặp nhau gồm 4 trận nhỏ: Đôi nam, Đôi nữ, Đôi nam nữ 1, Đôi nam nữ 2. Hòa 2-2 thì đánh Dreambreaker.',
        sports: ['Pickleball']
    },
    team_tie: {
        name: 'Đồng đội nhiều trận nhỏ',
        short: 'Mỗi lượt gặp nhau gồm các trận nhỏ do BTC đặt tên. Đội thắng nhiều trận nhỏ hơn thắng lượt. Số trận nhỏ chẵn mà hòa thì đánh trận quyết định.',
        sports: ['Pickleball', 'Cầu lông']
    },
    single_game: {
        name: 'Một trận chạm điểm',
        short: 'Mỗi lượt gặp nhau là 1 trận, đội chạm N điểm trước thắng.',
        sports: ['Pickleball', 'Cầu lông']
    },
    football: {
        name: 'Bóng đá vòng tròn',
        short: 'Mỗi lượt gặp nhau là 1 trận, trọng tài bấm Chốt kết quả khi hết giờ. Có thể hòa ở vòng tròn; vòng chung kết hòa thì BTC chọn đội thắng luân lưu.',
        sports: ['Bóng đá']
    }
};

const HT_PLAYOFFS = {
    none: 'Không, xếp hạng theo vòng tròn',
    final: 'Chung kết: hạng 1 gặp hạng 2',
    page: 'Hạng 2 gặp hạng 3, đội thắng vào chung kết gặp hạng 1'
};

const HT_MLP_SUBS = ['Đôi nam', 'Đôi nữ', 'Đôi nam nữ 1', 'Đôi nam nữ 2'];

// Mặc định = đúng thể thức đang chạy trước khi có phần này (không đổi gì nếu BTC chưa chọn)
const HT_DEFAULTS = {
    'Pickleball': { type: 'mlp_wave', cfg: { points: 45, wave: 5, dbPoints: 21, winBy2: false, subs: 'Đôi nam, Đôi nữ, Đôi nam nữ', legs: 1, playoff: 'none', courts: 1, start: '08:00', slot: 65, venue: 'Sân' } },
    'Cầu lông': { type: 'single_game', cfg: { points: 21, dbPoints: 21, winBy2: false, subs: 'Đơn nam, Đôi nam, Đôi nam nữ', legs: 1, playoff: 'none', courts: 1, start: '08:00', slot: 40, venue: 'Sân Cầu lông' } },
    'Bóng đá': { type: 'football', cfg: { winPts: 3, drawPts: 1, legs: 1, playoff: 'none', courts: 1, start: '07:30', slot: 75, venue: 'Sân bóng FLC' } }
};

// Điểm gợi ý khi BTC đổi thể thức
const HT_TYPE_POINTS = {
    'Pickleball': { mlp_wave: 45, mlp_standard: 21, team_tie: 11, single_game: 21 },
    'Cầu lông': { team_tie: 21, single_game: 21 }
};

function htClampInt(v, min, max, def) {
    const n = parseInt(v, 10);
    if (isNaN(n)) return def;
    return Math.max(min, Math.min(max, n));
}

function htGetFmt(sp) {
    const def = HT_DEFAULTS[sp] || HT_DEFAULTS['Pickleball'];
    const raw = sportTournamentsData[sp]?.fmt || {};
    const type = HT_FORMATS[raw.type] && HT_FORMATS[raw.type].sports.includes(sp) ? raw.type : def.type;
    const cfg = { ...def.cfg, ...(raw.cfg || {}) };
    return { type, cfg, builtSig: raw.builtSig || '', saved: Boolean(raw.type) };
}

function htIsTieType(type) {
    return type === 'mlp_standard' || type === 'team_tie';
}

function htSubList(sp, f = htGetFmt(sp)) {
    if (f.type === 'mlp_standard') return HT_MLP_SUBS.slice();
    if (f.type !== 'team_tie') return [];
    const list = String(f.cfg.subs || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 9);
    return list.length ? list : ['Trận 1', 'Trận 2', 'Trận 3'];
}

function htDeciderName(type) {
    return type === 'mlp_standard' ? 'Dreambreaker' : 'Trận quyết định';
}

// Dấu hiệu của lịch: đổi thể thức / số lượt / danh sách trận nhỏ thì phải tạo lại lịch
function htScheduleSig(sp, f = htGetFmt(sp)) {
    return JSON.stringify({ t: f.type, l: Number(f.cfg.legs) === 2 ? 2 : 1, s: htSubList(sp, f) });
}

// Cấu hình hiệu lực của môn = cấu hình gốc (biểu tượng, tiêu đề) + thể thức BTC chọn
function getSportCfg(sp) {
    const base = SPORT_DISCIPLINE_CONFIG[sp] || SPORT_DISCIPLINE_CONFIG['Pickleball'];
    const f = htGetFmt(sp);
    const c = f.cfg;
    const legs = Number(c.legs) === 2 ? 2 : 1;
    const legsTxt = `Vòng tròn ${legs} lượt giữa 3 đội FHN, FDN, FSG`;
    const koTxt = c.playoff === 'final' ? ' · Chung kết: hạng 1 gặp hạng 2'
        : (c.playoff === 'page' ? ' · Hạng 2 gặp hạng 3, đội thắng gặp hạng 1 ở chung kết' : '');
    const points = htClampInt(c.points, 1, 45, 21);
    const out = {
        ...base,
        fmtType: f.type,
        fmtName: HT_FORMATS[f.type].name,
        fmtCfg: c,
        isTie: htIsTieType(f.type),
        winBy2: false,
        winPts: 1,
        drawPts: 0,
        dbPoints: htClampInt(c.dbPoints, 1, 45, 21)
    };
    const by2 = Boolean(c.winBy2);
    switch (f.type) {
        case 'football': {
            const w = htClampInt(c.winPts, 0, 10, 3);
            const d = htClampInt(c.drawPts, 0, 10, 1);
            Object.assign(out, {
                winScore: null, maxScore: 30, allowDraw: true, rollingWaveSize: 0, winPts: w, drawPts: d,
                opsRule: `${legsTxt} · Thắng ${w}đ, Hòa ${d}đ, Thua 0đ${koTxt}.`,
                pointsRule: `Thắng +${w}đ · Hòa +${d}đ · Thua 0đ`
            });
            break;
        }
        case 'mlp_wave': {
            const wave = htClampInt(c.wave, 1, 20, 5);
            Object.assign(out, {
                winScore: points, maxScore: 45, allowDraw: false, rollingWaveSize: wave,
                opsRule: `Thể thức MLP cuộn sóng mỗi ${wave} điểm · Chạm ${points} điểm · ${legsTxt}${koTxt}.`,
                pointsRule: `Thắng +1đ · Thua 0đ (Chạm ${points} điểm)`
            });
            break;
        }
        case 'mlp_standard':
        case 'team_tie': {
            const subs = htSubList(sp, f);
            const even = subs.length % 2 === 0;
            const dec = even ? ` · Hòa ${subs.length / 2}-${subs.length / 2} đánh ${htDeciderName(f.type)} chạm ${out.dbPoints}` : '';
            Object.assign(out, {
                winScore: points, maxScore: 45, allowDraw: false, rollingWaveSize: 0, winBy2: by2,
                opsRule: `${HT_FORMATS[f.type].name}: mỗi lượt gồm ${subs.length} trận nhỏ (${subs.join(', ')}) chạm ${points}${by2 ? ', thắng cách 2' : ''}${dec} · ${legsTxt}${koTxt}.`,
                pointsRule: 'Thắng lượt +1đ · Thua 0đ · Hiệu số = trận nhỏ thắng − thua'
            });
            break;
        }
        default: {
            Object.assign(out, {
                winScore: points, maxScore: 45, allowDraw: false, rollingWaveSize: 0, winBy2: by2,
                opsRule: `Mỗi lượt 1 trận chạm ${points} điểm${by2 ? ' (thắng cách 2)' : ''} · ${legsTxt}${koTxt}.`,
                pointsRule: `Thắng +1đ · Thua 0đ (Chạm ${points} điểm)`
            });
        }
    }
    return out;
}

function sportMatchTarget(cfg, m) {
    if (m && m.decider) return cfg.dbPoints || cfg.winScore || 21;
    return Number(cfg.winScore) || 45;
}

// Thắng cách 2 thì có điểm trần (21 -> 30, 11 -> 22), không vượt 45 (giới hạn trong Rules)
function sportMatchCap(cfg, m) {
    const t = sportMatchTarget(cfg, m);
    if (!cfg.winBy2) return t;
    return Math.min(45, t >= 21 ? t + 9 : t * 2);
}

// 'A' | 'B' | null (chưa xong hoặc hòa)
function sportMatchWinner(cfg, m) {
    if (!isSportMatchFinished(cfg, m)) return null;
    const a = Number(m.scoreA) || 0, b = Number(m.scoreB) || 0;
    if (a > b) return 'A';
    if (b > a) return 'B';
    return m.pk === 'A' || m.pk === 'B' ? m.pk : null;
}

function htTieInfo(sp, cfg, tieId) {
    const st = sportTournamentsData[sp];
    const ms = st.matches.filter(m => m.tie === tieId);
    const subs = ms.filter(m => !m.decider);
    const dec = ms.find(m => m.decider) || null;
    let wA = 0, wB = 0, pA = 0, pB = 0, doneSubs = 0;
    subs.forEach(m => {
        pA += Number(m.scoreA) || 0;
        pB += Number(m.scoreB) || 0;
        const w = sportMatchWinner(cfg, m);
        if (isSportMatchFinished(cfg, m)) doneSubs++;
        if (w === 'A') wA++;
        else if (w === 'B') wB++;
    });
    const allSubs = subs.length > 0 && doneSubs === subs.length;
    const needDec = Boolean(dec) && allSubs && wA === wB;
    let done = false, winner = null;
    if (allSubs) {
        if (wA !== wB) {
            done = true;
            winner = wA > wB ? 'A' : 'B';
        } else if (dec) {
            const w = sportMatchWinner(cfg, dec);
            if (w) {
                done = true;
                winner = w;
                if (w === 'A') wA++; else wB++;
                pA += Number(dec.scoreA) || 0;
                pB += Number(dec.scoreB) || 0;
            }
        } else {
            done = true; // số trận nhỏ lẻ không thể hòa; phòng khi dữ liệu thiếu
        }
    }
    const first = ms[0] || {};
    return { tieId, teamA: first.teamA, teamB: first.teamB, stage: first.stage || 'rr', label: first.tieLabel || '', wA, wB, pA, pB, done, winner, needDec, dec, subs };
}

// Trận quyết định chỉ hiện khi lượt đang hòa (hoặc đã lỡ có điểm)
function isSportMatchHidden(sp, cfg, m) {
    if (!m || !m.decider) return false;
    if ((Number(m.scoreA) || 0) + (Number(m.scoreB) || 0) > 0) return false;
    return !htTieInfo(sp, cfg, m.tie).needDec;
}

function getVisibleSportMatches(sp) {
    const cfg = getSportCfg(sp);
    return (sportTournamentsData[sp]?.matches || []).filter(m => !isSportMatchHidden(sp, cfg, m));
}

// Các "lượt gặp nhau" (đơn vị tính điểm BXH): 1 trận, hoặc 1 nhóm trận nhỏ đồng đội
function htUnits(sp, stage) {
    const cfg = getSportCfg(sp);
    const st = sportTournamentsData[sp];
    const seen = new Set();
    const units = [];
    st.matches.forEach(m => {
        const mStage = m.stage || 'rr';
        if (stage && mStage !== stage) return;
        if (m.tie) {
            if (seen.has(m.tie)) return;
            seen.add(m.tie);
            const t = htTieInfo(sp, cfg, m.tie);
            units.push({ id: m.tie, teamA: t.teamA, teamB: t.teamB, stage: mStage, done: t.done, winner: t.winner, gA: t.wA, gB: t.wB, pA: t.pA, pB: t.pB, isTie: true });
        } else {
            const done = isSportMatchFinished(cfg, m);
            units.push({ id: m.id, teamA: m.teamA, teamB: m.teamB, stage: mStage, done, winner: done ? sportMatchWinner(cfg, m) : null, gA: Number(m.scoreA) || 0, gB: Number(m.scoreB) || 0, pA: Number(m.scoreA) || 0, pB: Number(m.scoreB) || 0, isTie: false });
        }
    });
    return units;
}

function computeSportStandings(sportName) {
    const cfg = getSportCfg(sportName);
    const st = sportTournamentsData[sportName];
    const table = {};
    HT_TEAM_IDS.forEach(tid => {
        table[tid] = { teamId: tid, name: st.teams[tid]?.name || `Đội ${tid}`, played: 0, won: 0, draw: 0, lost: 0, pf: 0, pa: 0, ptsF: 0, ptsA: 0, points: 0 };
    });
    htUnits(sportName, 'rr').forEach(u => {
        if (!u.done) return;
        const a = table[u.teamA], b = table[u.teamB];
        if (!a || !b) return;
        a.played++; b.played++;
        a.pf += u.gA; a.pa += u.gB; b.pf += u.gB; b.pa += u.gA;
        a.ptsF += u.pA; a.ptsA += u.pB; b.ptsF += u.pB; b.ptsA += u.pA;
        if (u.winner === 'A') { a.won++; a.points += cfg.winPts; b.lost++; }
        else if (u.winner === 'B') { b.won++; b.points += cfg.winPts; a.lost++; }
        else { a.draw++; b.draw++; a.points += cfg.drawPts; b.points += cfg.drawPts; }
    });
    return Object.values(table).sort((x, y) => {
        if (y.points !== x.points) return y.points - x.points;
        const dY = y.pf - y.pa, dX = x.pf - x.pa;
        if (dY !== dX) return dY - dX;
        const pY = y.ptsF - y.ptsA, pX = x.ptsF - x.ptsA;
        if (pY !== pX) return pY - pX;
        return y.pf - x.pf;
    });
}

// Đội vô địch (nếu đã xác định), null nếu chưa
function htChampion(sp) {
    const f = htGetFmt(sp);
    const rr = htUnits(sp, 'rr');
    if (!rr.length || !rr.every(u => u.done)) return null;
    if (f.cfg.playoff === 'none') {
        const rows = computeSportStandings(sp);
        return rows[0]?.teamId || null;
    }
    const final = htUnits(sp, 'ko').find(u => u.id.endsWith('-CK'));
    if (!final || !final.done || !final.winner) return null;
    return final.winner === 'A' ? final.teamA : final.teamB;
}

function htPrefix(sp) {
    return sp === 'Pickleball' ? 'PB' : (sp === 'Bóng đá' ? 'BD' : 'CL');
}

function htClock(start, addMin) {
    const mm = /^(\d{1,2}):(\d{2})$/.exec(String(start || '').trim());
    if (!mm) return '';
    const t = (parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10) + addMin) % (24 * 60);
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// Tạo các dòng trận cho 1 lượt gặp nhau. Trả về số phút lượt đó chiếm.
function htFixtureRows(sp, f, out, opts) {
    const c = f.cfg;
    const courts = htClampInt(c.courts, 1, 8, 1);
    const slot = htClampInt(c.slot, 5, 240, 40);
    const venue = String(c.venue || 'Sân').trim().slice(0, 40) || 'Sân';
    const where = (court) => (f.type === 'football' && courts === 1) ? venue : `${venue} ${court}`;
    const at = (min) => {
        if (opts.startMin === null) return '';
        const t = htClock(c.start, opts.startMin + min);
        return t ? ` (${t})` : '';
    };
    const base = { teamA: opts.teamA, teamB: opts.teamB, scoreA: 0, scoreB: 0, isLive: false, finished: false, stage: opts.stage };
    if (!htIsTieType(f.type)) {
        out.push({ ...base, id: opts.idBase, round: `${opts.label} · ${where(1)}${at(0)}` });
        return slot;
    }
    const subs = htSubList(sp, f);
    subs.forEach((name, k) => {
        const court = (k % courts) + 1;
        out.push({ ...base, id: `${opts.idBase}-${k + 1}`, tie: opts.idBase, tieLabel: opts.label, sub: name, round: `${opts.label} · ${name} · ${where(court)}${at(Math.floor(k / courts) * slot)}` });
    });
    const rows = Math.ceil(subs.length / courts);
    if (subs.length % 2 === 0) {
        const h = subs.length / 2;
        out.push({ ...base, id: `${opts.idBase}-QD`, tie: opts.idBase, tieLabel: opts.label, sub: htDeciderName(f.type), decider: true, round: `${opts.label} · ${htDeciderName(f.type)} (nếu hòa ${h}-${h}) · ${where(1)}${at(rows * slot)}` });
    }
    return rows * slot;
}

function htBuildRoundRobin(sp) {
    const f = htGetFmt(sp);
    const legs = Number(f.cfg.legs) === 2 ? 2 : 1;
    const pairs = [['FHN', 'FDN'], ['FDN', 'FSG'], ['FSG', 'FHN']];
    const prefix = htPrefix(sp);
    const word = f.type === 'football' ? 'Trận' : 'Lượt';
    const out = [];
    let clock = 0;
    let n = 0;
    for (let leg = 1; leg <= legs; leg++) {
        pairs.forEach(p => {
            n++;
            const [a, b] = leg === 2 ? [p[1], p[0]] : p;
            const idBase = htIsTieType(f.type) ? `${prefix}-T${n}` : `${prefix}-M${n}`;
            clock += htFixtureRows(sp, f, out, { idBase, label: `${word} ${n}`, teamA: a, teamB: b, stage: 'rr', startMin: clock });
        });
    }
    return out;
}

function htHasScores(st) {
    return (st.matches || []).some(m => (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0) > 0 || m.finished);
}

function htGenerateSchedule() {
    if (!isAdminLoggedIn) { requireAdminAuth('tạo lịch thi đấu'); return; }
    const sp = activeSportTourney;
    const st = sportTournamentsData[sp];
    const f = htGetFmt(sp);
    if (htHasScores(st) && !confirm(`Tạo lại lịch môn ${sp} theo thể thức "${HT_FORMATS[f.type].name}"?\nToàn bộ trận và tỷ số hiện tại của môn này sẽ bị thay thế.`)) return;
    st.matches = htBuildRoundRobin(sp);
    st.fmt = { type: f.type, cfg: f.cfg, builtSig: htScheduleSig(sp, f) };
    saveCurrentSportTournament();
    renderSportTournamentView();
    showToast(`⚡ Đã tạo lịch ${st.matches.filter(m => !m.decider).length} trận môn ${sp}!`);
}

// Bước tiếp theo của vòng chung kết: { kind: 'BK'|'CK', teamA, teamB } hoặc null
function htNextKoStep(sp) {
    const f = htGetFmt(sp);
    if (f.cfg.playoff === 'none') return null;
    const rr = htUnits(sp, 'rr');
    if (!rr.length || !rr.every(u => u.done)) return null;
    const ko = htUnits(sp, 'ko');
    const has = (k) => ko.find(u => u.id.endsWith('-' + k));
    const ranks = computeSportStandings(sp).map(r => r.teamId);
    if (f.cfg.playoff === 'final') {
        return has('CK') ? null : { kind: 'CK', teamA: ranks[0], teamB: ranks[1] };
    }
    const bk = has('BK');
    if (!bk) return { kind: 'BK', teamA: ranks[1], teamB: ranks[2] };
    if (!bk.done || !bk.winner || has('CK')) return null;
    return { kind: 'CK', teamA: ranks[0], teamB: bk.winner === 'A' ? bk.teamA : bk.teamB };
}

function htBuildKo() {
    if (!isAdminLoggedIn) { requireAdminAuth('tạo vòng chung kết'); return; }
    const sp = activeSportTourney;
    const step = htNextKoStep(sp);
    if (!step) { showToast('Chưa thể tạo: vòng tròn chưa xong hoặc đã có trận chung kết.'); return; }
    const st = sportTournamentsData[sp];
    const f = htGetFmt(sp);
    const label = step.kind === 'CK' ? 'Chung kết' : 'Bán kết';
    const rows = [];
    htFixtureRows(sp, f, rows, { idBase: `${htPrefix(sp)}-${step.kind}`, label, teamA: step.teamA, teamB: step.teamB, stage: 'ko', startMin: null });
    st.matches = st.matches.concat(rows);
    saveCurrentSportTournament();
    renderSportTournamentView();
    showToast(`🏆 Đã tạo ${label}: ${step.teamA} gặp ${step.teamB}`);
}

// Bóng đá vòng chung kết hòa: BTC chọn đội thắng luân lưu
function htSetPenaltyWinner(matchId, side) {
    if (!isAdminLoggedIn) { requireAdminAuth('chọn đội thắng luân lưu'); return; }
    const st = sportTournamentsData[activeSportTourney];
    const m = st.matches.find(x => x.id === matchId);
    if (!m) return;
    m.pk = m.pk === side ? null : side;
    if (!m.pk) delete m.pk;
    saveCurrentSportTournament();
    renderSportTournamentView();
}

// ---------------------------------------------------------------- bảng BTC chọn thể thức
function htChooseFormat(type) {
    if (!isAdminLoggedIn) { requireAdminAuth('đổi thể thức'); return; }
    const sp = activeSportTourney;
    if (!HT_FORMATS[type] || !HT_FORMATS[type].sports.includes(sp)) return;
    const st = sportTournamentsData[sp];
    const f = htGetFmt(sp);
    const cfg = { ...f.cfg };
    const suggest = HT_TYPE_POINTS[sp]?.[type];
    if (suggest && type !== f.type) cfg.points = suggest;
    st.fmt = { type, cfg, builtSig: f.builtSig };
    saveCurrentSportTournament();
    renderSportTournamentView();
    htRenderFormatPanel(true);
}

function htReadPanelCfg(panel) {
    const sp = activeSportTourney;
    const f = htGetFmt(sp);
    const cfg = { ...f.cfg };
    panel.querySelectorAll('[data-ht-cfg]').forEach(el => {
        const k = el.dataset.htCfg;
        if (el.type === 'checkbox') cfg[k] = el.checked;
        else if (el.type === 'number') cfg[k] = htClampInt(el.value, Number(el.min) || 0, Number(el.max) || 999, cfg[k]);
        else cfg[k] = String(el.value || '').slice(0, 200);
    });
    return cfg;
}

function htRenderFormatPanel(force) {
    const panel = document.getElementById('st-format-panel');
    if (!panel) return;
    if (!isAdminLoggedIn) {
        panel.classList.add('hidden');
        panel.innerHTML = '';
        return;
    }
    const sp = activeSportTourney;
    const f = htGetFmt(sp);
    // BTC đang gõ trong bảng: không vẽ lại kẻo mất số đang nhập
    if (!force && panel.dataset.sp === sp && panel.dataset.fmt === f.type && panel.contains(document.activeElement)
        && document.activeElement.matches('input, select, textarea')) return;
    const c = f.cfg;
    const inputCls = 'w-full px-3.5 py-2.5 rounded-2xl border border-fast-border bg-white text-sm font-bold text-fast-dark outline-none focus:border-fast-primary';
    const field = (label, inner, cls) => `<div class="${cls}"><label class="block text-xs font-extrabold text-fast-textMuted uppercase mb-1">${label}</label>${inner}</div>`;
    const num = (k, v, min, max) => `<input type="number" data-ht-cfg="${k}" min="${min}" max="${max}" value="${escapeHTML(String(v))}" class="${inputCls}">`;
    const txt = (k, v, ph) => `<input type="text" data-ht-cfg="${k}" value="${escapeHTML(String(v || ''))}" placeholder="${escapeHTML(ph || '')}" class="${inputCls}">`;
    const sel = (k, v, opts) => `<select data-ht-cfg="${k}" class="${inputCls}">${Object.entries(opts).map(([key, label]) => `<option value="${key}" ${String(v) === key ? 'selected' : ''}>${escapeHTML(label)}</option>`).join('')}</select>`;
    const chk = (k, v, label) => `<label class="inline-flex items-center gap-2 text-sm font-bold text-fast-dark"><input type="checkbox" data-ht-cfg="${k}" ${v ? 'checked' : ''} class="w-4 h-4"> ${label}</label>`;

    const options = Object.entries(HT_FORMATS).filter(([, v]) => v.sports.includes(sp));
    const fields = [];
    const checks = [];
    const tie = htIsTieType(f.type);
    if (f.type === 'football') {
        fields.push(field('Điểm thắng', num('winPts', c.winPts, 0, 10), 'sm:col-span-2'));
        fields.push(field('Điểm hòa', num('drawPts', c.drawPts, 0, 10), 'sm:col-span-2'));
    } else {
        fields.push(field(tie ? 'Điểm mỗi trận nhỏ' : 'Chạm điểm', num('points', c.points, 1, 45), 'sm:col-span-2'));
    }
    if (f.type === 'mlp_wave') fields.push(field('Đổi cặp mỗi (điểm)', num('wave', c.wave, 1, 20), 'sm:col-span-2'));
    if (f.type === 'team_tie') fields.push(field('Các trận nhỏ (cách nhau dấu phẩy)', txt('subs', c.subs, 'Đơn nam, Đôi nam, Đôi nam nữ'), 'sm:col-span-6'));
    if (tie && htSubList(sp, f).length % 2 === 0) fields.push(field(`Điểm ${htDeciderName(f.type)}`, num('dbPoints', c.dbPoints, 1, 45), 'sm:col-span-2'));
    fields.push(field('Vòng tròn', sel('legs', c.legs, { 1: '1 lượt (3 lượt gặp nhau)', 2: '2 lượt (6 lượt gặp nhau)' }), 'sm:col-span-3'));
    fields.push(field('Vòng chung kết', sel('playoff', c.playoff, HT_PLAYOFFS), 'sm:col-span-4'));
    if (tie) fields.push(field('Số sân', num('courts', c.courts, 1, 8), 'sm:col-span-1'));
    fields.push(field('Tên sân', txt('venue', c.venue, 'Sân'), 'sm:col-span-2'));
    fields.push(field('Giờ bắt đầu', `<input type="time" data-ht-cfg="start" value="${escapeHTML(String(c.start || ''))}" class="${inputCls}">`, 'sm:col-span-2'));
    fields.push(field(tie ? 'Phút / trận nhỏ' : 'Phút / trận', num('slot', c.slot, 5, 240), 'sm:col-span-2'));
    if (f.type !== 'football' && f.type !== 'mlp_wave') checks.push(chk('winBy2', c.winBy2, 'Thắng cách 2 điểm'));

    const st = sportTournamentsData[sp];
    const stale = htScheduleSig(sp, f) !== f.builtSig;
    const ko = htNextKoStep(sp);
    const koBtn = c.playoff !== 'none'
        ? `<button type="button" onclick="htBuildKo()" ${ko ? '' : 'disabled'} class="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold">🏆 ${ko ? `Tạo ${ko.kind === 'CK' ? 'Chung kết' : 'Bán kết'} (${ko.teamA} gặp ${ko.teamB})` : 'Tạo vòng chung kết (khi vòng tròn xong)'}</button>`
        : '';
    const warn = stale
        ? `<div class="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">⚠️ Lịch thi đấu hiện tại ${f.builtSig ? 'chưa theo thể thức / số lượt / trận nhỏ vừa chọn' : 'là lịch mặc định'}. Bấm <strong>⚡ Tạo lịch thi đấu</strong> để tạo lại${htHasScores(st) ? ' (tỷ số hiện tại sẽ bị xóa)' : ''}.</div>`
        : '';

    panel.classList.remove('hidden');
    panel.innerHTML = `
        <div class="bg-fast-card rounded-3xl p-4 sm:p-5 border-2 border-fast-primary/30 shadow-sm space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-display font-extrabold text-sm sm:text-base text-fast-dark">⚙️ BTC · Thể thức thi đấu môn ${escapeHTML(sp)}</h3>
                <span class="text-xs text-fast-textMuted">${f.saved ? 'BTC đã chọn' : 'Đang dùng mặc định'} · đổi ô nào lưu ngay ô đó</span>
            </div>
            <div class="grid sm:grid-cols-12 gap-3 items-end">
                <div class="sm:col-span-5">
                    <label class="block text-xs font-extrabold text-fast-textMuted uppercase mb-1">Thể thức</label>
                    <select onchange="htChooseFormat(this.value)" class="${inputCls}">${options.map(([k, v]) => `<option value="${k}" ${k === f.type ? 'selected' : ''}>${escapeHTML(v.name)}</option>`).join('')}</select>
                </div>
                <div class="sm:col-span-7 text-xs text-fast-textMuted pb-1">${escapeHTML(HT_FORMATS[f.type].short)}</div>
            </div>
            <div class="grid sm:grid-cols-12 gap-3 items-end">${fields.join('')}</div>
            ${checks.length ? `<div class="flex flex-wrap items-center gap-4">${checks.join('')}</div>` : ''}
            ${warn}
            <div class="flex flex-wrap items-center gap-2 pt-1">
                <button type="button" onclick="htGenerateSchedule()" class="px-5 py-2.5 rounded-2xl btn-fast-primary text-xs sm:text-sm font-extrabold shadow-md">⚡ Tạo lịch thi đấu</button>
                ${koBtn}
            </div>
        </div>`;
    panel.dataset.sp = sp;
    panel.dataset.fmt = f.type;
    panel.querySelectorAll('[data-ht-cfg]').forEach(el => el.addEventListener('change', () => {
        const cur = htGetFmt(activeSportTourney);
        sportTournamentsData[activeSportTourney].fmt = { type: cur.type, cfg: htReadPanelCfg(panel), builtSig: cur.builtSig };
        saveCurrentSportTournament();
        renderSportTournamentView();
        if (['subs', 'playoff', 'legs'].includes(el.dataset.htCfg)) htRenderFormatPanel(true);
    }));
}

// Dòng tiêu đề cho mỗi lượt đồng đội (đặt trước các trận nhỏ trong lưới trận)
function htTieHeaderHtml(sp, cfg, tieId) {
    const st = sportTournamentsData[sp];
    const t = htTieInfo(sp, cfg, tieId);
    const nA = st.teams[t.teamA]?.name || t.teamA;
    const nB = st.teams[t.teamB]?.name || t.teamB;
    let state = '';
    if (t.done && t.winner) state = `<span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold">🏆 ${escapeHTML(t.winner === 'A' ? nA : nB)} thắng lượt</span>`;
    else if (t.needDec) state = `<span class="px-2.5 py-1 rounded-full bg-fast-orange text-white text-xs font-extrabold">⚖️ Hòa ${t.wA}-${t.wB}: đánh ${escapeHTML(t.dec?.sub || 'trận quyết định')}</span>`;
    return `
        <div class="lg:col-span-2 flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-fast-deeper to-fast-dark text-white">
            <div class="font-display font-extrabold text-sm sm:text-base">${escapeHTML(t.label || tieId)} · ${escapeHTML(nA)} <span class="font-mono text-fast-sun mx-1">${t.wA} – ${t.wB}</span> ${escapeHTML(nB)}</div>
            ${state}
        </div>`;
}

function htChampionBannerHtml(sp) {
    const champ = htChampion(sp);
    if (!champ) return '';
    const st = sportTournamentsData[sp];
    return `<div class="px-4 py-3 rounded-3xl bg-gradient-to-r from-amber-400 to-fast-sun text-fast-ink font-display font-extrabold text-center text-sm sm:text-lg shadow">🏆 VÔ ĐỊCH ${escapeHTML(sp.toUpperCase())}: ${escapeHTML(st.teams[champ]?.name || champ)}</div>`;
}

function htEnsureKoStyles() {
    if (document.getElementById('tdk-style')) return;
    const s = document.createElement('style');
    s.id = 'tdk-style';
    s.textContent = `
.tdk-wrap{position:relative;border-radius:1.75rem;overflow:hidden;color:#fff;background:radial-gradient(120% 140% at 100% 0%,rgba(var(--thr-fde047,253,224,71),.18) 0%,rgba(var(--thr-fde047,253,224,71),0) 45%),linear-gradient(140deg,var(--th-00282a,#00282A) 0%,var(--th-004a4d,#004A4D) 55%,var(--th-00686b,#00686B) 100%);box-shadow:0 18px 40px -18px rgba(var(--thr-00282a,0,40,42),.65);border:2px solid rgba(var(--thr-fde047,253,224,71),.55)}
.tdk-head{padding:1.1rem 1.25rem .9rem;display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;justify-content:space-between}
.tdk-kicker{font-size:.68rem;letter-spacing:.18em;font-weight:900;text-transform:uppercase;color:var(--th-fde047,#FDE047)}
.tdk-title{font-family:inherit;font-weight:900;font-size:1.25rem;line-height:1.2}
@media(min-width:640px){.tdk-title{font-size:1.5rem}.tdk-head{padding:1.35rem 1.75rem 1rem}}
.tdk-pill{display:inline-flex;align-items:center;gap:.4rem;padding:.4rem .8rem;border-radius:999px;font-size:.75rem;font-weight:800;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);white-space:nowrap}
.tdk-pill.gold{background:var(--th-fde047,#FDE047);color:var(--th-00282a,#00282A);border-color:var(--th-fde047,#FDE047)}
.tdk-pill.live{background:#E11D48;border-color:#FB7185}
.tdk-dot{width:.5rem;height:.5rem;border-radius:999px;background:currentColor;animation:tdkPulse 1.2s infinite}
@keyframes tdkPulse{0%,100%{opacity:1}50%{opacity:.25}}
.tdk-steps{display:flex;gap:.4rem;overflow-x:auto;padding:0 1.25rem .9rem;scrollbar-width:none}
@media(min-width:640px){.tdk-steps{padding:0 1.75rem 1rem}}
.tdk-step{flex:1 0 auto;min-width:96px;padding:.5rem .7rem;border-radius:1rem;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}
.tdk-step b{display:block;font-size:.78rem;font-weight:900}
.tdk-step span{display:block;font-size:.68rem;opacity:.75;font-weight:600}
.tdk-step.done{background:rgba(var(--thr-10b981,16,185,129),.18);border-color:rgba(52,211,153,.5)}
.tdk-step.cur{background:var(--th-fde047,#FDE047);color:var(--th-00282a,#00282A);border-color:var(--th-fde047,#FDE047);box-shadow:0 0 0 3px rgba(var(--thr-fde047,253,224,71),.25)}
.tdk-step.cur span{opacity:.85}
.tdk-bar{height:.45rem;border-radius:999px;background:rgba(255,255,255,.15);overflow:hidden}
.tdk-bar>i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#34D399,var(--th-fde047,#FDE047))}
.tdk-cta{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem;margin:0 1.25rem 1rem;padding:.85rem 1rem;border-radius:1.25rem;background:rgba(var(--thr-fde047,253,224,71),.14);border:1px dashed rgba(var(--thr-fde047,253,224,71),.7)}
@media(min-width:640px){.tdk-cta{margin:0 1.75rem 1rem}}
.tdk-btn{display:inline-flex;align-items:center;gap:.5rem;padding:.8rem 1.3rem;border-radius:1rem;background:var(--th-fde047,#FDE047);color:var(--th-00282a,#00282A);font-weight:900;font-size:.9rem;box-shadow:0 8px 20px -8px rgba(var(--thr-fde047,253,224,71),.9);animation:tdkGlow 1.6s infinite}
.tdk-btn:hover{background:var(--th-facc15,#FACC15)}
@keyframes tdkGlow{0%,100%{box-shadow:0 0 0 0 rgba(var(--thr-fde047,253,224,71),.7)}50%{box-shadow:0 0 0 8px rgba(var(--thr-fde047,253,224,71),0)}}
.tdk-board{background:rgba(255,255,255,.96);color:#0f172a;border-radius:1.4rem 1.4rem 0 0;padding:1rem .75rem 1.1rem;overflow-x:auto}
@media(min-width:640px){.tdk-board{padding:1.25rem 1.5rem 1.4rem}}
.tdk-tree{display:flex;gap:36px;width:max-content;margin:0 auto;align-items:stretch}
.tdk-col{display:flex;flex-direction:column;width:200px}
@media(min-width:640px){.tdk-col{width:224px}}
.tdk-col.champ{width:170px}
.tdk-colhead{font-size:.7rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:var(--th-00686b,#00686B);text-align:center;padding:.3rem .5rem;margin-bottom:.4rem;border-radius:.7rem;background:var(--th-e6f4f4,#E6F4F4)}
.tdk-colhead.cur{background:var(--th-fde047,#FDE047);color:var(--th-00282a,#00282A)}
.tdk-colhead.done{background:#D1FAE5;color:var(--th-065f46,#065F46)}
.tdk-cells{flex:1;display:flex;flex-direction:column;justify-content:space-around}
.tdk-cell{position:relative;flex:1;display:flex;align-items:center;padding:7px 0}
.tdk-cell.out::after{content:'';position:absolute;left:100%;top:50%;width:18px;border-top:2px solid var(--th-99c9ca,#99C9CA)}
.tdk-cell.top::before,.tdk-cell.bot::before{content:'';position:absolute;left:calc(100% + 18px);border-left:2px solid var(--th-99c9ca,#99C9CA)}
.tdk-cell.top::before{top:50%;height:50%}
.tdk-cell.bot::before{top:0;height:50%}
.tdk-cell.won::after,.tdk-cell.won::before{border-color:var(--th-f59e0b,#F59E0B)}
.tdk-cell .tdk-in{position:absolute;right:100%;top:50%;width:18px;border-top:2px solid var(--th-99c9ca,#99C9CA)}
.tdk-cell.fed .tdk-in{border-color:var(--th-f59e0b,#F59E0B)}
.tdk-m{width:100%;background:#fff;border:1.5px solid var(--th-cfe3e3,#CFE3E3);border-radius:.9rem;overflow:hidden;box-shadow:0 4px 12px -8px rgba(var(--thr-00282a,0,40,42),.45)}
.tdk-m.live{border-color:#F43F5E;box-shadow:0 0 0 3px rgba(244,63,94,.18)}
.tdk-m.done{border-color:var(--th-a7d3d4,#A7D3D4)}
.tdk-m.proj{border-style:dashed;background:#F8FAFC}
.tdk-m.bye{opacity:.55}
.tdk-m.tap{cursor:pointer;transition:transform .12s,box-shadow .12s}
.tdk-m.tap:hover{transform:translateY(-1px);box-shadow:0 8px 18px -8px rgba(var(--thr-00686b,0,104,107),.55);border-color:var(--th-00979c,#00979C)}
.tdk-m.tap:active{transform:scale(.98)}
.tdk-tap{padding:.35rem .6rem;font-size:.7rem;font-weight:800;color:var(--th-00686b,#00686B);background:var(--th-e6f4f4,#E6F4F4);border-top:1px solid var(--th-d5eaea,#D5EAEA);text-align:center}
.tdk-flash{animation:tdkFlash 1.6s ease-out 1}
@keyframes tdkFlash{0%,40%{box-shadow:0 0 0 6px rgba(var(--thr-fde047,253,224,71),.95)}100%{box-shadow:0 0 0 0 rgba(var(--thr-fde047,253,224,71),0)}}
.tdk-mh{display:flex;justify-content:space-between;align-items:center;gap:.4rem;padding:.3rem .6rem;font-size:.64rem;font-weight:800;color:#64748B;background:var(--th-f1f7f7,#F1F7F7);border-bottom:1px solid var(--th-e2eeee,#E2EEEE)}
.tdk-mh .lv{color:#E11D48;display:inline-flex;align-items:center;gap:.25rem}
.tdk-mh .ok{color:var(--th-047857,#047857)}
.tdk-r{display:flex;align-items:center;gap:.45rem;padding:.42rem .6rem;font-size:.8rem;font-weight:700}
.tdk-r+.tdk-r{border-top:1px solid #EEF4F4}
.tdk-r .sd{flex:none;min-width:1.35rem;height:1.35rem;padding:0 .25rem;border-radius:.45rem;background:var(--th-e6f4f4,#E6F4F4);color:var(--th-00686b,#00686B);font-size:.66rem;font-weight:900;display:inline-flex;align-items:center;justify-content:center}
.tdk-r .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tdk-r .sc{flex:none;min-width:1.9rem;text-align:center;font-family:ui-monospace,monospace;font-weight:900;padding:.1rem .35rem;border-radius:.45rem;background:#F1F5F9;color:#334155}
.tdk-r.w{background:linear-gradient(90deg,var(--th-fef9c3,#FEF9C3),#fff);color:var(--th-00282a,#00282A);font-weight:900;box-shadow:inset 3px 0 0 var(--th-f59e0b,#F59E0B)}
.tdk-r.w .sc{background:var(--th-00686b,#00686B);color:#fff}
.tdk-r.w .sd{background:var(--th-fde047,#FDE047);color:var(--th-00282a,#00282A)}
.tdk-r.l{color:#94A3B8}
.tdk-r.l .nm{text-decoration:line-through;text-decoration-color:rgba(148,163,184,.6)}
.tdk-r .wait{color:#94A3B8;font-style:italic;font-weight:600}
.tdk-avs{display:flex;flex:none}
.tdk-av{width:28px;height:28px;border-radius:999px;object-fit:cover;border:2px solid #fff;background:var(--th-e6f4f4,#E6F4F4);box-shadow:0 1px 3px rgba(0,0,0,.15);flex:none}
.tdk-avs .tdk-av+.tdk-av{margin-left:-10px}
.tdk-names{display:flex;flex-direction:column;line-height:1.25;gap:1px}
.tdk-names>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tdk-stack{display:flex;align-items:center;margin-top:3px}
.tdk-av.sm{width:20px;height:20px;border-width:1.5px}
.tdk-stack .tdk-av+.tdk-av{margin-left:-6px}
.tdk-stack .more{margin-left:4px;font-size:.66rem;font-weight:800;color:#64748B}
.tdk-names>.tdk-chips{display:flex;flex-wrap:wrap;gap:3px 7px;margin-top:4px;white-space:normal;overflow:visible}
.tdk-chip{display:inline-flex;align-items:center;gap:3px;font-size:.7rem;font-weight:700;color:#475569;white-space:nowrap}
.tdk-chip .tdk-av.sm{width:18px;height:18px}
.tdk-r.w .tdk-chip{color:var(--th-00282a,#00282A)}
.tdk-r.l .tdk-chip{text-decoration:line-through;text-decoration-color:rgba(148,163,184,.6)}
.tdk-pod{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem;align-items:end;padding:0 1rem 1.1rem}
@media(min-width:640px){.tdk-pod{padding:0 1.75rem 1.4rem;gap:1rem}}
.tdk-step-p{border-radius:1.1rem 1.1rem .6rem .6rem;padding:.8rem .5rem;text-align:center;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2)}
.tdk-step-p.p1{background:linear-gradient(160deg,var(--th-fde047,#FDE047),var(--th-fbbf24,#FBBF24));color:var(--th-00282a,#00282A);border-color:var(--th-fde047,#FDE047);padding-top:1.3rem;padding-bottom:1.3rem}
.tdk-step-p .md{font-size:1.8rem;line-height:1}
.tdk-step-p .tn{font-weight:900;font-size:.9rem;margin-top:.3rem;word-break:break-word}
.tdk-step-p .pt{font-size:.7rem;font-weight:700;opacity:.8}
.tdk-step-p .avs{display:flex;justify-content:center;flex-wrap:wrap;margin-top:.4rem}
.tdk-step-p .avs .tdk-av{width:22px;height:22px;margin:0 -3px}
.tdk-r.l .tdk-av{filter:grayscale(1);opacity:.6}
.tdk-r.l .tdk-names>span{text-decoration:line-through;text-decoration-color:rgba(148,163,184,.6)}
.tdk-trophy{width:100%;text-align:center;padding:1rem .6rem;border-radius:1.1rem;border:2px dashed var(--th-e2c84b,#E2C84B);background:var(--th-fffbeb,#FFFBEB);color:var(--th-92400e,#92400E)}
.tdk-trophy .ic{font-size:2rem;line-height:1}
.tdk-trophy .lb{font-size:.66rem;font-weight:900;letter-spacing:.16em;text-transform:uppercase;margin-top:.25rem}
.tdk-trophy .nm{font-weight:900;font-size:.95rem;margin-top:.2rem;color:var(--th-00282a,#00282A);word-break:break-word}
.tdk-trophy.win{border-style:solid;border-color:var(--th-f59e0b,#F59E0B);background:linear-gradient(160deg,var(--th-fde047,#FDE047),var(--th-fbbf24,#FBBF24));color:var(--th-00282a,#00282A);box-shadow:0 10px 24px -10px rgba(var(--thr-f59e0b,245,158,11),.9)}
.tdk-foot{display:flex;flex-wrap:wrap;gap:.75rem 1.5rem;align-items:flex-start;justify-content:space-between;background:rgba(255,255,255,.96);color:#475569;padding:0 1rem 1.1rem;font-size:.74rem;font-weight:600}
@media(min-width:640px){.tdk-foot{padding:0 1.5rem 1.3rem}}
.tdk-third{width:224px;max-width:100%}
.tdk-third .cap{font-size:.7rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:var(--th-b45309,#B45309);margin-bottom:.35rem}
.tdk-champ-banner{margin:0 1.25rem 1rem;padding:.9rem 1rem;border-radius:1.25rem;background:linear-gradient(120deg,var(--th-fde047,#FDE047),var(--th-fbbf24,#FBBF24));color:var(--th-00282a,#00282A);display:flex;align-items:center;gap:.8rem;font-weight:900}
@media(min-width:640px){.tdk-champ-banner{margin:0 1.75rem 1rem}}
.tdk-champ-banner .ic{font-size:2rem}
.tdk-champ-banner small{display:block;font-size:.68rem;letter-spacing:.16em;text-transform:uppercase;opacity:.75}
.tdk-champ-banner strong{display:block;font-size:1.15rem}
@media(max-width:639px){
.tdk-steps{flex-wrap:wrap;overflow:visible}
.tdk-step{flex:1 1 calc(33.33% - .4rem);min-width:0}
.tdk-board{overflow:visible;padding:.9rem .75rem 1rem}
.tdk-tree{flex-direction:column;gap:16px;width:100%}
.tdk-col,.tdk-col.champ{width:100%}
.tdk-colhead{text-align:left;padding:.45rem .75rem;font-size:.72rem}
.tdk-cells{gap:8px}
.tdk-cell{padding:0}
.tdk-cell::after,.tdk-cell::before,.tdk-cell .tdk-in{display:none}
.tdk-r{font-size:.86rem;padding:.55rem .7rem}
.tdk-trophy{display:grid;grid-template-columns:auto 1fr;column-gap:.8rem;align-items:center;text-align:left;padding:.8rem 1rem}
.tdk-trophy .ic{font-size:1.7rem;grid-row:span 2}
.tdk-trophy .lb{margin-top:0}
.tdk-third{width:100%}
}
`;
    document.head.appendChild(s);
}


// ==================== KHUNG NHÁNH VÒNG CHUNG KẾT (cùng giao diện với trang pickleball) ====================
// Hội thao chỉ có 3 đội: "Chung kết" (hạng 1 gặp hạng 2) hoặc "Bán kết + Chung kết" (2 gặp 3, thắng gặp hạng 1).
// Khi vòng tròn chưa xong: vẽ nhánh dự kiến theo bảng xếp hạng hiện tại.
function htKoBoardHtml(sp) {
    const f = htGetFmt(sp);
    if (!f.cfg.playoff || f.cfg.playoff === 'none') return '';
    const st = sportTournamentsData[sp];
    const rr = htUnits(sp, 'rr');
    if (!rr.length) return '';
    htEnsureKoStyles();
    const ko = htUnits(sp, 'ko');
    const find = (k) => ko.find(u => u.id.endsWith('-' + k)) || null;
    const ranks = computeSportStandings(sp).map(r => r.teamId);
    const seedOf = {};
    ranks.forEach((id, i) => { seedOf[id] = i + 1; });
    const rrDone = rr.filter(u => u.done).length;
    const rrFinished = rrDone === rr.length;
    const page = f.cfg.playoff === 'page';
    const canTap = typeof canScoreCurrentSport === 'function' && canScoreCurrentSport();
    const nm = (id) => escapeHTML(st.teams[id]?.name || id);
    const liveOf = (u) => u && st.matches.some(m => (m.tie ? m.tie === u.id : m.id === u.id) && m.isLive && !u.done);
    const champ = htChampion(sp);

    const box = (u, plan, waitB) => {
        const real = Boolean(u);
        const teamA = real ? u.teamA : plan.teamA;
        const teamB = real ? u.teamB : plan.teamB;
        const done = real && u.done && u.winner;
        const wId = done ? (u.winner === 'A' ? u.teamA : u.teamB) : '';
        const live = real && liveOf(u);
        const showSc = real && (done || live || u.gA || u.gB);
        const row = (id, sc, wait) => {
            const cls = wId ? (wId === id ? 'w' : 'l') : '';
            const sd = id && seedOf[id] && !(u && u.isTie && false) ? `<span class="sd">${seedOf[id]}</span>` : '';
            const label = id ? nm(id) : `<span class="wait">${escapeHTML(wait || 'Chờ xác định')}</span>`;
            return `<div class="tdk-r ${cls}">${sd}<span class="nm">${label}</span>${showSc ? `<span class="sc">${sc}</span>` : ''}</div>`;
        };
        const status = live ? '<span class="lv"><span class="tdk-dot"></span>LIVE</span>'
            : (done ? '<span class="ok">✓ Xong</span>' : (real ? 'Sẵn sàng' : (rrFinished ? 'Chờ tạo' : 'Dự kiến')));
        const tap = real && canTap;
        const head = `<div class="tdk-mh"><span>${real ? escapeHTML(u.id) : ''}${real && u.isTie ? ' · trận thắng' : ''}</span>${status}</div>`;
        const hint = tap ? `<div class="tdk-tap">${done ? '✎ Sửa tỷ số' : '✎ Bấm để nhập điểm'}</div>` : '';
        return `<div class="tdk-m ${live ? 'live' : ''} ${done ? 'done' : ''} ${real ? '' : 'proj'} ${tap ? 'tap' : ''}" ${tap ? `role="button" tabindex="0" onclick="htFocusMatch(${jsArg(u.id)})"` : ''}>${head}${row(teamA, real ? u.gA : 0)}${row(teamB, real ? u.gB : 0, waitB)}${hint}</div>`;
    };

    const bk = find('BK');
    const ck = find('CK');
    const cols = [];
    if (page) {
        cols.push({ head: 'Bán kết', state: bk ? (bk.done ? 'done' : 'cur') : '', html: `<div class="tdk-cell out">${box(bk, { teamA: ranks[1], teamB: ranks[2] })}</div>` });
        const bkW = bk && bk.done && bk.winner ? (bk.winner === 'A' ? bk.teamA : bk.teamB) : '';
        cols.push({ head: 'Chung kết', state: ck ? (ck.done ? 'done' : 'cur') : '', html: `<div class="tdk-cell out ${bk && bk.done ? 'fed' : ''}"><span class="tdk-in"></span>${box(ck, { teamA: ranks[0], teamB: bkW }, 'Chờ đội thắng bán kết')}</div>` });
    } else {
        cols.push({ head: 'Chung kết', state: ck ? (ck.done ? 'done' : 'cur') : '', html: `<div class="tdk-cell out">${box(ck, { teamA: ranks[0], teamB: ranks[1] })}</div>` });
    }
    const colsHtml = cols.map(c => `<div class="tdk-col"><div class="tdk-colhead ${c.state}">${c.head}</div><div class="tdk-cells">${c.html}</div></div>`).join('');
    const trophy = `<div class="tdk-col champ"><div class="tdk-colhead ${champ ? 'cur' : ''}">Vô địch</div><div class="tdk-cells"><div class="tdk-cell ${ck && ck.done ? 'fed' : ''}"><span class="tdk-in"></span>
        <div class="tdk-trophy ${champ ? 'win' : ''}"><div class="ic">🏆</div><div class="lb">Nhà vô địch</div><div class="nm">${champ ? nm(champ) : '<span style="opacity:.6">Chờ chung kết</span>'}</div></div></div></div></div>`;

    const anyLive = [bk, ck].some(liveOf);
    let pill;
    if (champ) pill = '<span class="tdk-pill gold">🏆 Đã có nhà vô địch</span>';
    else if (anyLive) pill = `<span class="tdk-pill live"><span class="tdk-dot"></span>Đang đấu: ${liveOf(ck) ? 'Chung kết' : 'Bán kết'}</span>`;
    else if (ko.length) pill = `<span class="tdk-pill gold">▶ ${ck ? 'Chung kết' : 'Bán kết'}</span>`;
    else if (rrFinished) pill = '<span class="tdk-pill gold">✅ Sẵn sàng tạo nhánh</span>';
    else pill = `<span class="tdk-pill">⏳ Còn ${rr.length - rrDone} lượt vòng tròn</span>`;

    const step = htNextKoStep(sp);
    const cta = step && isAdminLoggedIn
        ? `<div class="tdk-cta"><div style="flex:1;min-width:200px;font-size:.8rem;font-weight:700">${step.kind === 'CK' ? 'Đã đủ đội vào chung kết' : 'Vòng tròn đã đánh xong'} nhưng trận ${step.kind === 'CK' ? 'chung kết' : 'bán kết'} chưa được tạo.<br><span style="opacity:.75;font-weight:600">${nm(step.teamA)} gặp ${nm(step.teamB)}.</span></div><button type="button" onclick="htBuildKo()" class="tdk-btn">⚡ Tạo ${step.kind === 'CK' ? 'Chung kết' : 'Bán kết'}</button></div>`
        : '';
    const progress = !ko.length ? `<div style="padding:0 1.25rem .9rem"><div class="tdk-bar"><i style="width:${Math.round(100 * rrDone / rr.length)}%"></i></div></div>` : '';
    const banner = champ ? `<div class="tdk-champ-banner"><span class="ic">🏆</span><div><small>Vô địch ${escapeHTML(sp)}</small><strong>${nm(champ)}</strong></div></div>` : '';
    const notes = [];
    if (!ko.length) notes.push('📋 Nhánh <strong>dự kiến</strong> theo bảng xếp hạng hiện tại, sẽ thay đổi tới khi vòng tròn kết thúc.');
    notes.push('Số nhỏ cạnh tên = thứ hạng sau vòng tròn.');
    if (page) notes.push('Hạng 1 vào thẳng chung kết, gặp đội thắng bán kết (hạng 2 gặp hạng 3).');
    return `<section class="tdk-wrap mb-6" aria-label="Nhánh vòng chung kết">
        <div class="tdk-head"><div><div class="tdk-kicker">🏆 Vòng chung kết · ${escapeHTML(sp)}</div><div class="tdk-title">Nhánh đấu ${page ? 3 : 2} đội</div></div>${pill}</div>
        ${progress}${banner}${cta}
        <div class="tdk-board"><div class="tdk-tree">${colsHtml}${trophy}</div></div>
        <div class="tdk-foot"><div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:.3rem">${notes.map(n => `<div>${n}</div>`).join('')}</div></div>
    </section>`;
}

// Bấm trận trên nhánh → cuộn tới thẻ nhập điểm
function htFocusMatch(id) {
    const el = document.getElementById(`ht-card-${id}`);
    if (!el) { showToast('Không tìm thấy thẻ nhập điểm của trận này.'); return; }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('tdk-flash');
    void el.offsetWidth;
    el.classList.add('tdk-flash');
}

// Ảnh + tên VĐV ra sân (thẻ trận MLP cuộn sóng)
function htCourtPlayersHtml(list) {
    const ps = (list || []).filter(Boolean);
    if (!ps.length) return '';
    return `<div class="flex flex-col gap-1.5 items-start">${ps.map(a => `<div class="flex items-center gap-2 min-w-0 text-left"><img src="${getDelegateAvatarSrc(a)}" ${getAvatarImgAttrs(a)} alt="" class="w-9 h-9 rounded-full object-cover border-2 border-white shadow bg-white shrink-0"><span class="min-w-0"><span class="block text-sm font-extrabold text-fast-dark leading-snug break-words">${escapeHTML(a.name)}</span>${a.role || a.code ? `<span class="block text-xs text-slate-500 font-semibold truncate">${escapeHTML(a.role || a.code)}</span>` : ''}</span></div>`).join('')}</div>`;
}
