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
    const field = (label, inner, cls) => `<div class="${cls}"><label class="block text-[11px] font-extrabold text-fast-textMuted uppercase mb-1">${label}</label>${inner}</div>`;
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
                <span class="text-[11px] text-fast-textMuted">${f.saved ? 'BTC đã chọn' : 'Đang dùng mặc định'} · đổi ô nào lưu ngay ô đó</span>
            </div>
            <div class="grid sm:grid-cols-12 gap-3 items-end">
                <div class="sm:col-span-5">
                    <label class="block text-[11px] font-extrabold text-fast-textMuted uppercase mb-1">Thể thức</label>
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
    if (t.done && t.winner) state = `<span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">🏆 ${escapeHTML(t.winner === 'A' ? nA : nB)} thắng lượt</span>`;
    else if (t.needDec) state = `<span class="px-2.5 py-1 rounded-full bg-fast-orange text-white text-[11px] font-extrabold">⚖️ Hòa ${t.wA}-${t.wB}: đánh ${escapeHTML(t.dec?.sub || 'trận quyết định')}</span>`;
    return `
        <div class="lg:col-span-2 flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#004A4D] to-[#00686B] text-white">
            <div class="font-display font-extrabold text-sm sm:text-base">${escapeHTML(t.label || tieId)} · ${escapeHTML(nA)} <span class="font-mono text-[#FDE047] mx-1">${t.wA} – ${t.wB}</span> ${escapeHTML(nB)}</div>
            ${state}
        </div>`;
}

function htChampionBannerHtml(sp) {
    const champ = htChampion(sp);
    if (!champ) return '';
    const st = sportTournamentsData[sp];
    return `<div class="px-4 py-3 rounded-3xl bg-gradient-to-r from-amber-400 to-[#FDE047] text-[#00282A] font-display font-extrabold text-center text-sm sm:text-lg shadow">🏆 VÔ ĐỊCH ${escapeHTML(sp.toUpperCase())}: ${escapeHTML(st.teams[champ]?.name || champ)}</div>`;
}
