// ==================== F30N · MÀN HÌNH TRỌNG TÀI (điện thoại) ====================
// Nạp SAU app-fixed.js. Dùng lại logic ghi điểm sẵn có (updateSportMatchScore / saveSportMatchScore)
// nên Rules & phân quyền giữ nguyên: trọng tài chỉ ghi scoreA/scoreB/isLive/finished.
//  - Bấm vào nửa màn hình của đội để +1, nút −1 riêng, Hoàn tác, Đổi bên sân
//  - Rung khi bấm, giữ màn hình luôn sáng (Wake Lock), báo trạng thái mạng
//  - Link gửi trọng tài: https://f30n.fast.com.vn/?trongtai=1

let refConsole = { open: false, matchId: null, swapped: {}, undo: [], wakeLock: null, connected: true, lastFinished: {} };

function refCurrentMatch() {
    const st = sportTournamentsData[activeSportTourney];
    if (!st) return null;
    return st.matches.find(m => m.id === refConsole.matchId) || null;
}

function refPickDefaultMatch() {
    const cfg = getSportCfg(activeSportTourney);
    const list = getVisibleSportMatches(activeSportTourney);
    const live = list.find(m => m.isLive && !isSportMatchFinished(cfg, m));
    const pending = list.find(m => !isSportMatchFinished(cfg, m));
    refConsole.matchId = (live || pending || list[0] || {}).id || null;
}

function ensureRefereeConsole() {
    let el = document.getElementById('referee-console');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'referee-console';
    el.className = 'fixed inset-0 z-[80] hidden flex flex-col bg-[#001415] text-white select-none';
    el.style.touchAction = 'manipulation';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Màn hình trọng tài');
    el.innerHTML = `
        <div class="shrink-0 px-3 pt-3 pb-2 space-y-2 bg-[#00282A] border-b border-[#E5C158]/30">
            <div class="flex items-center gap-2">
                <div id="ref-sport-tabs" class="flex-1 flex gap-1.5 overflow-x-auto"></div>
                <span id="ref-net" class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold"></span>
                <button type="button" onclick="closeRefereeConsole()" class="shrink-0 w-10 h-10 rounded-xl bg-white/15 hover:bg-[#FF6B35] text-2xl leading-none" aria-label="Thoát màn hình trọng tài">×</button>
            </div>
            <select id="ref-match-select" onchange="refSelectMatch(this.value)" class="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm font-bold text-white [color-scheme:dark]"></select>
            <div id="ref-info" class="text-center text-xs sm:text-sm font-bold"></div>
        </div>

        <div id="ref-board" class="flex-1 min-h-0 grid grid-rows-2 landscape:grid-rows-1 landscape:grid-cols-2"></div>

        <div class="shrink-0 px-3 py-2.5 bg-[#00282A] border-t border-[#E5C158]/30 grid grid-cols-3 gap-2">
            <button type="button" id="ref-undo-btn" onclick="refUndo()" class="py-3 rounded-2xl bg-white/15 hover:bg-white/25 font-extrabold text-sm disabled:opacity-35">↶ Hoàn tác</button>
            <button type="button" onclick="refSwapSides()" class="py-3 rounded-2xl bg-white/15 hover:bg-white/25 font-extrabold text-sm">⇄ Đổi bên</button>
            <button type="button" id="ref-extra-btn" onclick="refExtraAction()" class="py-3 rounded-2xl bg-[#FDE047] text-[#00282A] font-extrabold text-sm"></button>
        </div>`;
    document.body.appendChild(el);
    return el;
}

function buildRefTeamHalf(m, side, cfg, st) {
    const teamId = side === 'A' ? m.teamA : m.teamB;
    const team = st.teams[teamId] || { name: teamId };
    const score = Number(side === 'A' ? m.scoreA : m.scoreB) || 0;
    const isA = side === 'A';
    const bg = isA ? 'from-[#00686B] to-[#003E41]' : 'from-[#C2410C] to-[#7C2D12]';
    let pair = '';
    if (cfg.rollingWaveSize > 0) {
        const total = (Number(m.scoreA) || 0) + (Number(m.scoreB) || 0);
        const p = getRollingPairForSportTeam(activeSportTourney, teamId, Math.floor(total / cfg.rollingWaveSize));
        // Ảnh + tên VĐV đang ra sân
        pair = (p.players && p.players.length)
            ? `<div class="landscape:hidden text-[10px] sm:text-xs font-bold uppercase tracking-widest text-white/60">Cặp sân ${escapeHTML(p.label)}</div>
               <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-3 max-w-full">${p.players.map(a => `
                   <div class="flex items-center gap-2 min-w-0"><img src="${getDelegateAvatarSrc(a)}" ${getAvatarImgAttrs(a)} alt="" class="w-11 h-11 sm:w-16 sm:h-16 landscape:w-10 landscape:h-10 rounded-full object-cover border-2 border-white/80 shadow-lg bg-white/20 shrink-0"><span class="font-display font-extrabold text-sm sm:text-xl landscape:text-sm text-white truncate max-w-[9.5rem] sm:max-w-[14rem]">${escapeHTML(a.name)}</span></div>`).join('')}</div>`
            : `<div class="text-[11px] sm:text-sm text-white/85 font-semibold truncate max-w-full px-3">${escapeHTML(p.label)}: ${escapeHTML(p.pairText)}</div>`;
    }
    return `
        <div class="relative min-h-0 flex flex-col bg-gradient-to-br ${bg}">
            <button type="button" onclick="refScore('${side}', 1)" class="flex-1 min-h-0 w-full flex flex-col items-center justify-center gap-1 active:brightness-125 active:scale-[0.99] transition" aria-label="Cộng 1 điểm cho ${escapeHTML(team.name)}">
                <div class="font-display font-extrabold text-base sm:text-2xl truncate max-w-full px-3">${escapeHTML(team.name)}</div>
                ${pair}
                <div id="ref-score-${side}" class="font-display font-black leading-none tabular-nums text-[24vw] landscape:text-[17vh] sm:text-[11rem]">${score}</div>
                <div class="landscape:hidden text-[11px] sm:text-xs font-bold uppercase tracking-widest text-white/60">Chạm để +1</div>
            </button>
            <button type="button" onclick="refScore('${side}', -1)" class="absolute ${isA ? 'left-3' : 'right-3'} bottom-3 landscape:bottom-auto landscape:top-3 w-16 h-12 rounded-2xl bg-black/35 hover:bg-black/50 border border-white/25 font-black text-xl" aria-label="Trừ 1 điểm ${escapeHTML(team.name)}">−1</button>
        </div>`;
}

function renderRefereeConsole(fromRemote = false) {
    if (!refConsole.open) return;
    const cfg = getSportCfg(activeSportTourney);
    const st = sportTournamentsData[activeSportTourney];
    if (!st.matches.some(m => m.id === refConsole.matchId)) refPickDefaultMatch();
    const m = refCurrentMatch();

    document.getElementById('ref-sport-tabs').innerHTML = SPORTS_LIST.map(sp => {
        const icon = SPORT_DISCIPLINE_CONFIG[sp]?.icon || '';
        const on = sp === activeSportTourney;
        return `<button type="button" onclick="refSwitchSport(${jsArg(sp)})" class="shrink-0 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold ${on ? 'bg-[#FDE047] text-[#00282A]' : 'bg-white/10 text-white'}">${icon} ${escapeHTML(sp)}</button>`;
    }).join('');

    const sel = document.getElementById('ref-match-select');
    sel.innerHTML = getVisibleSportMatches(activeSportTourney).map(x => {
        const done = isSportMatchFinished(cfg, x);
        const state = done ? '✓' : (x.isLive ? '● LIVE' : '');
        return `<option value="${escapeHTML(x.id)}" ${x.id === refConsole.matchId ? 'selected' : ''}>${escapeHTML(x.round)} · ${escapeHTML(x.teamA)} ${Number(x.scoreA) || 0}–${Number(x.scoreB) || 0} ${escapeHTML(x.teamB)} ${state}</option>`;
    }).join('');

    const board = document.getElementById('ref-board');
    const info = document.getElementById('ref-info');
    const extraBtn = document.getElementById('ref-extra-btn');
    if (!m) {
        board.innerHTML = '<div class="row-span-2 flex items-center justify-center text-amber-200 font-bold">Chưa có trận đấu nào.</div>';
        info.textContent = '';
        return;
    }

    const finished = isSportMatchFinished(cfg, m);
    const sA = Number(m.scoreA) || 0, sB = Number(m.scoreB) || 0, total = sA + sB;
    if (finished) {
        const winner = cfg.allowDraw
            ? (sA === sB ? 'HÒA' : `${escapeHTML((sA > sB ? st.teams[m.teamA] : st.teams[m.teamB])?.name || '')} THẮNG`)
            : `${escapeHTML((sA > sB ? st.teams[m.teamA] : st.teams[m.teamB])?.name || '')} THẮNG`;
        info.innerHTML = `<span class="inline-block px-3 py-1 rounded-full bg-emerald-600 text-white">🏆 KẾT THÚC · ${winner}</span>`;
    } else if (cfg.rollingWaveSize > 0) {
        const toNext = cfg.rollingWaveSize - (total % cfg.rollingWaveSize);
        info.innerHTML = `<span class="text-amber-200">🌊 Lượt #${Math.floor(total / cfg.rollingWaveSize) + 1} · còn ${toNext} điểm đổi cặp · chạm ${cfg.winScore}</span>`;
    } else if (cfg.winScore) {
        info.innerHTML = `<span class="text-amber-200">${m.sub ? escapeHTML(m.sub) + ' · ' : ''}Thi đấu chạm ${sportMatchTarget(cfg, m)} điểm${cfg.winBy2 ? ' (cách 2)' : ''}</span>`;
    } else {
        info.innerHTML = `<span class="text-amber-200">${escapeHTML(cfg.pointsRule || '')}</span>`;
    }

    // Chỉ vẽ lại 2 nửa màn hình khi đổi trận / đổi cặp / đổi bên; bấm điểm thì chỉ đổi con số (ảnh không nháy)
    const pairKey = (teamId) => {
        if (!(cfg.rollingWaveSize > 0)) return teamId;
        const p = getRollingPairForSportTeam(activeSportTourney, teamId, Math.floor(total / cfg.rollingWaveSize));
        return teamId + ':' + (p.players || []).map(a => a.firebaseKey || a.id).join(',');
    };
    const sig = [activeSportTourney, m.id, Boolean(refConsole.swapped[m.id]), pairKey(m.teamA), pairKey(m.teamB)].join('|');
    const elA = document.getElementById('ref-score-A');
    if (sig === refConsole.sig && elA && board.contains(elA)) {
        elA.textContent = sA;
        document.getElementById('ref-score-B').textContent = sB;
    } else {
        const halves = [buildRefTeamHalf(m, 'A', cfg, st), buildRefTeamHalf(m, 'B', cfg, st)];
        board.innerHTML = refConsole.swapped[m.id] ? halves.reverse().join('') : halves.join('');
        if (typeof hydrateLazyAvatars === 'function') hydrateLazyAvatars(board);
        refConsole.sig = sig;
    }

    document.getElementById('ref-undo-btn').disabled = !refConsole.undo.some(u => u.sport === activeSportTourney && u.matchId === m.id);
    if (cfg.allowDraw) {
        extraBtn.textContent = m.finished ? '↺ Mở lại trận' : '✓ Chốt kết quả';
    } else {
        extraBtn.textContent = 'Trận tiếp ›';
    }

    // Vừa kết thúc (kể cả do trọng tài khác bấm) -> pháo hoa 1 lần
    const key = `${activeSportTourney}/${m.id}`;
    if (finished && refConsole.lastFinished[key] === false) window.F30Fx?.celebrate('medium');
    refConsole.lastFinished[key] = finished;
    refUpdateNet();
}

function refScore(side, delta) {
    const m = refCurrentMatch();
    if (!m) return;
    if (!canScoreCurrentSport()) {
        showToast('Tài khoản chưa có quyền Trọng tài/BTC.');
        return;
    }
    const before = Number(side === 'A' ? m.scoreA : m.scoreB) || 0;
    updateSportMatchScore(m.id, side, delta);
    const after = Number(side === 'A' ? m.scoreA : m.scoreB) || 0;
    if (after !== before) {
        refConsole.undo.push({ sport: activeSportTourney, matchId: m.id, side, delta: after - before });
        if (refConsole.undo.length > 50) refConsole.undo.shift();
        navigator.vibrate?.(delta > 0 ? 25 : [15, 40, 15]);
    }
    renderRefereeConsole();
}

function refUndo() {
    const idx = refConsole.undo.map(u => u.sport === activeSportTourney && u.matchId === refConsole.matchId).lastIndexOf(true);
    if (idx < 0) return;
    const u = refConsole.undo.splice(idx, 1)[0];
    const m = refCurrentMatch();
    if (!m) return;
    // Hoàn tác có thể cần +1 sau khi trận đã kết thúc -> mở trạng thái kết thúc bằng cách sửa trực tiếp
    const cur = Number(u.side === 'A' ? m.scoreA : m.scoreB) || 0;
    setDirectSportMatchScore(m.id, u.side, cur - u.delta);
    navigator.vibrate?.([10, 30, 10]);
    renderRefereeConsole();
}

function refSwapSides() {
    const m = refCurrentMatch();
    if (!m) return;
    refConsole.swapped[m.id] = !refConsole.swapped[m.id];
    renderRefereeConsole();
}

function refExtraAction() {
    const cfg = getSportCfg(activeSportTourney);
    const m = refCurrentMatch();
    if (!m) return;
    if (cfg.allowDraw) {
        if (!m.finished && !confirm(`Chốt kết quả ${m.teamA} ${Number(m.scoreA) || 0} – ${Number(m.scoreB) || 0} ${m.teamB}?`)) return;
        toggleFootballMatchFinished(m.id);
        renderRefereeConsole();
        return;
    }
    const list = getVisibleSportMatches(activeSportTourney);
    const i = list.findIndex(x => x.id === m.id);
    const next = list.slice(i + 1).find(x => !isSportMatchFinished(cfg, x)) || list.find(x => !isSportMatchFinished(cfg, x));
    if (!next || next.id === m.id) { showToast('Không còn trận nào chưa đấu.'); return; }
    refConsole.matchId = next.id;
    renderRefereeConsole();
}

function refSelectMatch(id) {
    refConsole.matchId = id;
    renderRefereeConsole();
}

function refSwitchSport(sp) {
    if (!SPORTS_LIST.includes(sp)) return;
    activeSportTourney = sp;
    refPickDefaultMatch();
    renderRefereeConsole();
    if (currentPageView === 'sportTourney') renderSportTournamentView();
}

function refUpdateNet() {
    const el = document.getElementById('ref-net');
    if (!el) return;
    el.className = 'shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ' + (refConsole.connected ? 'bg-emerald-600/80 text-white' : 'bg-rose-600 text-white f30-pulse');
    el.textContent = refConsole.connected ? '● Trực tuyến' : '⚠ Mất mạng – sẽ tự gửi';
}

async function refRequestWakeLock() {
    try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
            refConsole.wakeLock = await navigator.wakeLock.request('screen');
        }
    } catch (_) { /* không hỗ trợ: bỏ qua */ }
}

function openRefereeConsole() {
    if (!(isAdminLoggedIn || isRefereeLoggedIn)) {
        showToast('Vui lòng đăng nhập tài khoản Trọng tài hoặc BTC.');
        openAdminModal('referee');
        return;
    }
    if (isRefereeLoggedIn && !sportRefereeMode) {
        sportRefereeMode = true;
        if (currentPageView === 'sportTourney') renderSportTournamentView();
    }
    ensureRefereeConsole().classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    refConsole.open = true;
    if (!refConsole.matchId) refPickDefaultMatch();
    renderRefereeConsole();
    refRequestWakeLock();
}

function closeRefereeConsole() {
    refConsole.open = false;
    document.getElementById('referee-console')?.classList.add('hidden');
    document.body.style.overflow = '';
    try { refConsole.wakeLock?.release(); } catch (_) {}
    refConsole.wakeLock = null;
    if (currentPageView === 'sportTourney') renderSportTournamentView();
}

// Trạng thái mạng + giữ sáng màn hình khi quay lại tab
db.ref('.info/connected').on('value', snap => {
    refConsole.connected = snap.val() === true;
    if (refConsole.open) refUpdateNet();
});
document.addEventListener('visibilitychange', () => {
    if (refConsole.open && document.visibilityState === 'visible') refRequestWakeLock();
});
document.addEventListener('keydown', (e) => {
    if (!refConsole.open || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
    if (e.key === 'Escape') closeRefereeConsole();
    else if (e.key === 'ArrowLeft' || e.key === 'a') refScore(refConsole.swapped[refConsole.matchId] ? 'B' : 'A', 1);
    else if (e.key === 'ArrowRight' || e.key === 'l') refScore(refConsole.swapped[refConsole.matchId] ? 'A' : 'B', 1);
    else if ((e.ctrlKey || e.metaKey) && e.key === 'z') refUndo();
    else return;
    e.preventDefault();
});

// Link gửi trọng tài: ?trongtai=1 -> mở màn hình trọng tài (chờ đăng nhập xong)
(function openRefereeFromUrl() {
    if (!new URLSearchParams(location.search).has('trongtai')) return;
    const startedAt = Date.now();
    let promptedLogin = false;
    const timer = setInterval(() => {
        if (isAdminLoggedIn || isRefereeLoggedIn) {
            clearInterval(timer);
            openRefereeConsole();
        } else if (!promptedLogin && Date.now() - startedAt > 3500) {
            promptedLogin = true;
            showToast('Đăng nhập tài khoản Trọng tài để mở màn hình chấm điểm.');
            openAdminModal('referee');
        } else if (Date.now() - startedAt > 10 * 60 * 1000) {
            clearInterval(timer);
        }
    }, 500);
})();
