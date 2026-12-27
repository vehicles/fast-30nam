// Kiểm thử cục bộ không cần key thật: giả lập API Claude bằng máy chủ HTTP nội bộ và giả lập Realtime Database.
// Chạy: npm test
'use strict';
const http = require('http');
const assert = require('assert');
const AnthropicModule = require('@anthropic-ai/sdk');
const Anthropic = AnthropicModule.default || AnthropicModule;

// Giả lập Realtime Database (chỉ transaction)
const store = {};
const fakeDb = ({
    ref: p => ({
        once: async () => ({ val: () => (p === 'delegates' ? {
            a: { branch: 'FHN', travel: 'Máy bay', sports: ['Bóng đá'], relativesCount: 2, name: 'Nguyen Van A', phone: '0900000000' },
            b: { group: 'Đà Nẵng', travel: 'Tàu hỏa', sports: ['Pickleball', 'Cầu lông'] },
            c: { company: 'FAST Sài Gòn', travel: 'tự túc', relativesPublic: ['x'] },
        } : null) }),
        transaction: async fn => {
            const v = fn(store[p]);
            if (v === undefined) return { committed: false };
            store[p] = v; return { committed: true };
        },
    }),
});

const { _internal } = require('../index.js');
_internal.setDb(fakeDb);

let lastBody = null, lastHeaders = null, mode = 'ok';
const server = http.createServer((req, res) => {
    let data = '';
    req.on('data', c => (data += c));
    req.on('end', () => {
        lastBody = JSON.parse(data); lastHeaders = req.headers;
        if (mode === 'ratelimit') { res.writeHead(429, { 'content-type': 'application/json', 'retry-after': '0' }); res.end(JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'slow down' } })); return; }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({
            id: 'msg_test', type: 'message', role: 'assistant', model: lastBody.model,
            content: mode === 'refusal' ? [] : [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: 'Lễ khai mạc lúc **15:00** ngày 09/07/2027.' }],
            stop_reason: mode === 'refusal' ? 'refusal' : 'end_turn', stop_sequence: null,
            usage: { input_tokens: 10, output_tokens: 12, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 },
        }));
    });
});

function call(body, ip = '1.2.3.4') {
    return new Promise(resolve => {
        const res = { code: 0, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
        _internal.handleChat({ method: 'POST', body, headers: { 'x-forwarded-for': ip }, ip }, res);
    });
}

(async () => {
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    _internal.setClient(new Anthropic({ apiKey: 'test-key', baseURL: `http://127.0.0.1:${server.address().port}`, maxRetries: 0 }));

    // cleanMessages
    assert.strictEqual(_internal.cleanMessages('x'), null);
    assert.strictEqual(_internal.cleanMessages([{ role: 'assistant', content: 'hi' }]), null);
    assert.deepStrictEqual(_internal.cleanMessages([{ role: 'assistant', content: 'chào' }, { role: 'user', content: ' a ' }, { role: 'user', content: 'b' }]), [{ role: 'user', content: 'a\nb' }]);
    assert.strictEqual(_internal.cleanMessages([{ role: 'user', content: 'x'.repeat(5000) }])[0].content.length, 1000);

    // Số liệu đăng ký tổng hợp: chỉ có số, không lộ tên/SĐT
    const st = _internal.buildStatsText({
        a: { branch: 'FHN', travel: 'Máy bay', sports: ['Bóng đá'], relativesCount: 2, name: 'Nguyen Van A', phone: '0900000000' },
        b: { group: 'Đà Nẵng', travel: 'Tàu hỏa', sports: ['Pickleball', 'Cầu lông'] },
        c: { company: 'FAST Sài Gòn', travel: 'tự túc', relativesPublic: ['x'] },
    });
    assert.match(st, /Tổng đã đăng ký: 6 người \(3 CBNV \+ 3 người thân\)/);
    assert.match(st, /Hà Nội \(FHN\): 1 CBNV \+ 2 người thân = 3 người/);
    assert.match(st, /Máy bay 3, Tàu hỏa 1, Tự túc 2/);
    assert.match(st, /Pickleball 1, Bóng đá 1, Cầu lông 1/);
    assert.ok(!/Nguyen|0900000000/.test(st));

    // Dữ liệu trực tiếp: Lucky Draw, thể thao, vinh danh, cổng đăng ký
    const lt = _internal.buildLiveText({
        delegates: { a: { name: 'Nguyễn Văn A', branch: 'FHN', sports: ['Bóng đá'], tenure: '25', phone: '0900000000' } },
        registrationOpen: false,
        luckyDrawWinners: { k1: { name: 'Trần Thị B', branch: 'FDN', prizeWon: 'Giải Nhất', quota: 1, drawnAt: Date.UTC(2027, 6, 11, 14, 5) } },
        f30nSportTournaments: { 'Bóng đá': { matches: [{ round: 'Trận 1 (07:30)', teamA: 'FHN', teamB: 'FDN', scoreA: 2, scoreB: 1, finished: true }] } },
        honorList: [{ name: 'Lê Văn C', tenure: '30 năm' }],
    });
    assert.match(lt, /ĐANG ĐÓNG/);
    const bt = _internal.buildLiveText({ delegates: { a: { name: 'Nguyễn Văn A', branch: 'FHN', bus: '3', relativesCount: 1 }, b: { name: 'Lê B', group: 'Đà Nẵng', bus: 'Xe 03' }, c: { name: 'C', branch: 'FSG' } } });
    assert.match(bt, /Xe 03 \(3 ghế gồm người thân\): Nguyễn Văn A \(FHN, \+1 người thân\), Lê B \(FDN\)/);
    assert.match(bt, /1 CBNV chưa được xếp xe/);
    assert.match(lt, /Giải Nhất \(1\/1\): Trần Thị B – FDN \(quay lúc 11\/07 21:05\)/);
    assert.match(lt, /Đội FHN \(Hà Nội\): 1 VĐV – Nguyễn Văn A/);
    assert.match(lt, /Trận 1 \(07:30\): FHN vs FDN 2–1 \(Kết thúc\)/);
    assert.match(lt, /30 năm \(1 người\): Lê Văn C/);
    assert.match(lt, /25 năm \(1 người\): Nguyễn Văn A \(FHN\)/);
    assert.ok(!/0900000000/.test(lt));
    assert.match(_internal.buildLiveText({}), /LUCKY DRAW: chưa quay giải nào/);

    // Gọi thành công

    let r = await call({ messages: [{ role: 'user', content: 'Khai mạc mấy giờ?' }] });
    assert.strictEqual(r.code, 200, JSON.stringify(r));
    assert.match(r.body.reply, /15:00/);
    assert.strictEqual(lastBody.model, 'claude-haiku-5-5');
    assert.strictEqual(lastBody.system.length, 2);
    assert.match(lastBody.system[1].text, /Tổng đã đăng ký: 6 người/);
    assert.deepStrictEqual(lastBody.system[1].cache_control, { type: 'ephemeral' });
    assert.strictEqual(lastBody.output_config.effort, 'low');
    assert.strictEqual(lastBody.fallbacks, undefined);
    assert.strictEqual(lastBody.system[0].cache_control.type, 'ephemeral');
    assert.match(lastBody.system[0].text, /Hoàng Minh Quang/);
    assert.match(lastBody.system[0].text, /Gala Dinner/);
    // Chủ đề mở thêm: chào hỏi, thời tiết, du lịch Quảng Bình; chủ đề khác vẫn từ chối
    assert.match(lastBody.system[0].text, /Chào hỏi, cảm ơn/);
    assert.match(lastBody.system[0].text, /không xem được thời tiết hiện tại/);
    assert.match(lastBody.system[0].text, /Đồi cát Quang Phú/);
    assert.match(lastBody.system[0].text, /Mọi chủ đề khác/);
    assert.ok(!/<!--|vnexpress/.test(lastBody.system[0].text)); // ghi chú nội bộ không gửi sang Claude
    assert.strictEqual(lastHeaders.authorization, 'Bearer test-key'); // SDK 1.x gửi key qua Authorization

    // Từ chối an toàn
    mode = 'refusal';
    r = await call({ messages: [{ role: 'user', content: 'x' }] }, '9.9.9.9');
    assert.strictEqual(r.code, 200); assert.match(r.body.reply, /chưa thể trả lời/);

    // Claude bị giới hạn tốc độ -> 429
    mode = 'ratelimit';
    r = await call({ messages: [{ role: 'user', content: 'x' }] }, '8.8.8.8');
    assert.strictEqual(r.code, 429); assert.strictEqual(r.body.error, 'claude_rate_limit');

    // Dữ liệu sai -> 400
    r = await call({ messages: [] });
    assert.strictEqual(r.code, 400);

    // Hạn mức mỗi người: 30 câu/ngày
    mode = 'ok';
    let last;
    for (let i = 0; i < 31; i++) last = await call({ messages: [{ role: 'user', content: 'q' }] }, '5.5.5.5');
    assert.strictEqual(last.code, 429); assert.strictEqual(last.body.error, 'user_limit');

    console.log('Tất cả kiểm thử đạt');
    server.close();
})().catch(e => { console.error(e); server.close(); process.exit(1); });
