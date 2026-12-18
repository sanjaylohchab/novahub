// ============================================================================
// NOVAHUB FUTURE UI v5 (chat-future.js) — Batch 1: Futuristic Look
// Sirf dikhawat badli hai. Messenger khulne wala 3-tap system bilkul same hai,
// is file ka usse koi lena-dena nahi. Plain script: fail ho to chat chalti rahegi.
// ============================================================================
(function () {
    'use strict';
    if (window.__novaFutureV5) return;
    window.__novaFutureV5 = true;
    function $(id) { return document.getElementById(id); }

    var st = document.createElement('style');
    st.id = 'nova-future-styles';
    st.textContent = [
        /* Glass + gradient futuristic theme */
        'body{background:radial-gradient(circle at 15% 0%,rgba(0,242,254,.14),transparent 45%),radial-gradient(circle at 90% 100%,rgba(168,85,247,.16),transparent 45%),#050b14 !important;}',
        '.sidebar{background:rgba(10,18,32,.78) !important;backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);}',
        '.top-bar,.chat-header{background:rgba(10,18,32,.72) !important;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-bottom:1px solid rgba(0,242,254,.16) !important;}',
        '.chat-input-bar{background:rgba(10,18,32,.78) !important;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:1px solid rgba(0,242,254,.14) !important;}',
        '.msg-input{background:rgba(255,255,255,.07) !important;border:1px solid rgba(255,255,255,.12) !important;border-radius:999px !important;}',
        /* Gradient bubbles */
        '.msg-wrap.me .msg-bubble{background:linear-gradient(135deg,#00a884,#0ea5e9) !important;color:#fff !important;border-radius:18px 18px 4px 18px !important;box-shadow:0 6px 18px rgba(0,168,132,.35) !important;}',
        '.msg-wrap:not(.me) .msg-bubble{background:rgba(255,255,255,.08) !important;border:1px solid rgba(255,255,255,.10) !important;border-radius:18px 18px 18px 4px !important;backdrop-filter:blur(10px);}',
        '.msg-bubble{transition:transform .15s ease;}',
        '.msg-bubble:active{transform:scale(.98);}',
        /* Avatar glow ring */
        '.avatar{box-shadow:0 0 0 2px rgba(0,242,254,.55),0 0 14px rgba(0,242,254,.35) !important;}',
        /* Chat list cards */
        '.room-item,.chat-item{border-radius:16px !important;margin:4px 8px !important;transition:background .18s ease,transform .15s ease;}',
        '.room-item:active,.chat-item:active{transform:scale(.985);}',
        /* Buttons press feel */
        '.icon-btn,.circle-btn{transition:transform .13s ease,background .18s ease;}',
        '.icon-btn:active,.circle-btn:active{transform:scale(.9);}',
        '.circle-btn{background:linear-gradient(135deg,#00f2fe,#00a884) !important;box-shadow:0 6px 18px rgba(0,242,254,.4) !important;}',
        /* Bottom navigation */
        '#nova-bottom-nav{position:fixed;left:12px;right:12px;bottom:max(10px,env(safe-area-inset-bottom,10px));z-index:120;display:flex;justify-content:space-around;padding:9px 6px;border-radius:24px;background:rgba(10,18,32,.82);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border:1px solid rgba(0,242,254,.22);box-shadow:0 14px 36px rgba(0,0,0,.55);}',
        '#nova-bottom-nav button{background:none;border:none;color:#94a3b8;font-size:10.5px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;padding:2px 10px;border-radius:16px;transition:color .18s ease,transform .13s ease;}',
        '#nova-bottom-nav button:active{transform:scale(.92);}',
        '#nova-bottom-nav button.active{color:#00f2fe;}',
        '#nova-bottom-nav .material-icons{font-size:22px;}',
        'body.nova-chat-open #nova-bottom-nav{display:none;}',
        '#wa-bottom-nav{display:none !important;}',
        '.sidebar{padding-bottom:86px;}',
        /* Splash */
        '#nova-splash{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:radial-gradient(circle at 50% 35%,rgba(0,242,254,.25),transparent 55%),#050b14;color:#fff;transition:opacity .45s ease;}',
        '#nova-splash.hide{opacity:0;pointer-events:none;}',
        '#nova-splash .logo{font-size:52px;animation:novaPulse 1.1s ease-in-out infinite;}',
        '#nova-splash .name{font-size:26px;font-weight:900;letter-spacing:.5px;}',
        '#nova-splash .name span{color:#00f2fe;}',
        '#nova-splash .sub{font-size:12px;color:#94a3b8;}',
        '@keyframes novaPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}',
        /* Drawer + modals glass */
        '#contact-info-drawer{background:rgba(8,15,26,.94) !important;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);}',
        '.info-group{background:rgba(255,255,255,.05) !important;border:1px solid rgba(255,255,255,.09) !important;border-radius:18px !important;}'
    ].join('\n');
    document.head.appendChild(st);

    // Splash screen (chat khulte hi, 900ms)
    try {
        var splash = document.createElement('div');
        splash.id = 'nova-splash';
        splash.innerHTML = '<div class="logo">💬</div><div class="name">Nova<span>Hub</span></div><div class="sub">Messenger</div>';
        document.body.appendChild(splash);
        setTimeout(function () {
            splash.classList.add('hide');
            setTimeout(function () { splash.remove(); }, 500);
        }, 900);
    } catch (e) {}

    // Bottom navigation — purane buttons ko hi dabata hai, naya system nahi
    try {
        var nav = document.createElement('div');
        nav.id = 'nova-bottom-nav';
        nav.innerHTML =
            '<button type="button" data-nav="updates"><span class="material-icons">donut_large</span>Updates</button>' +
            '<button type="button" data-nav="calls"><span class="material-icons">call</span>Calls</button>' +
            '<button type="button" data-nav="chats" class="active"><span class="material-icons">chat</span>Chats</button>' +
            '<button type="button" data-nav="games"><span class="material-icons">sports_esports</span>Games</button>' +
            '<button type="button" data-nav="you"><span class="material-icons">person</span>You</button>';
        document.body.appendChild(nav);
        nav.addEventListener('click', function (e) {
            var btn = e.target.closest('button[data-nav]');
            if (!btn) return;
            nav.querySelectorAll('button').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var kind = btn.getAttribute('data-nav');
            if (kind === 'games') { window.location.href = 'index.html'; return; }
            var waBtn = document.querySelector('#wa-bottom-nav .wa-nav-btn[data-tab="' + kind + '"]');
            if (waBtn) waBtn.click();
            else if (kind === 'chats' && $('tab-chats')) $('tab-chats').click();
            else if (kind === 'updates' && $('tab-status')) $('tab-status').click();
        });
        // Chat khula ho to bottom nav chhupa do
        var chatView = $('chat-view');
        if (chatView) {
            var syncNav = function () {
                document.body.classList.toggle('nova-chat-open', chatView.classList.contains('open'));
            };
            new MutationObserver(syncNav).observe(chatView, { attributes: true, attributeFilter: ['class'] });
            syncNav();
        }
    } catch (e) {}

    // Halki vibration button dabane par (jahan phone allow kare)
    document.addEventListener('click', function (e) {
        if (e.target.closest('button,.icon-btn,.room-item,.chat-item')) {
            try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
        }
    }, { passive: true });

    // ============================================================ GAME IN CHAT
    // TicTacToe dost ke saath, chat ke andar. Hide = sirf game.
    // Left upar kone par 3 tap = chat wapas.
    try {
        var gStyle = document.createElement('style');
        gStyle.textContent = [
            '#nova-game-panel{position:fixed;left:10px;right:10px;top:max(64px,env(safe-area-inset-top,64px));z-index:500;background:rgba(8,15,26,.96);backdrop-filter:blur(22px);border:1px solid rgba(0,242,254,.3);border-radius:22px;padding:14px;color:#f1f5f9;display:none;box-shadow:0 20px 50px rgba(0,0,0,.6);}',
            '#nova-game-panel.open{display:block;}',
            '#nova-game-panel.full{inset:0;left:0;right:0;top:0;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#050b14;}',
            '.ng-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;width:100%;max-width:360px;}',
            '.ng-title{font-weight:900;font-size:16px;}',
            '.ng-btn{background:rgba(255,255,255,.1);border:none;color:#fff;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:800;cursor:pointer;}',
            '.ng-board{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:300px;margin:10px auto;width:100%;}',
            '.ng-cell{aspect-ratio:1;border-radius:16px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font-size:40px;font-weight:900;cursor:pointer;}',
            '.ng-cell.x{color:#00f2fe;} .ng-cell.o{color:#f472b6;}',
            '.ng-status{text-align:center;font-size:13px;color:#cbd5e1;min-height:18px;}',
            '#nova-game-invite{position:fixed;left:12px;right:12px;top:max(64px,env(safe-area-inset-top,64px));z-index:501;background:rgba(8,15,26,.97);border:1px solid rgba(0,242,254,.4);border-radius:18px;padding:14px;color:#fff;display:none;text-align:center;}',
            '#nova-game-invite.open{display:block;}',
            '#nova-triple-zone{position:fixed;left:0;top:0;width:90px;height:90px;z-index:99990;display:none;}'
        ].join('\n');
        document.head.appendChild(gStyle);

        var panel = document.createElement('div');
        panel.id = 'nova-game-panel';
        panel.innerHTML =
            '<div class="ng-head"><div class="ng-title">🎮 TicTacToe</div>' +
            '<div style="display:flex;gap:6px;"><button type="button" class="ng-btn" id="ng-hide">🙈 Hide Chat</button>' +
            '<button type="button" class="ng-btn" id="ng-close">✕</button></div></div>' +
            '<div class="ng-status" id="ng-status">Game shuru karo</div>' +
            '<div class="ng-board" id="ng-board"></div>' +
            '<div style="text-align:center;"><button type="button" class="ng-btn" id="ng-restart">🔄 Naya Game</button></div>';
        document.body.appendChild(panel);

        var invite = document.createElement('div');
        invite.id = 'nova-game-invite';
        invite.innerHTML = '<div style="font-weight:900;margin-bottom:10px;">🎮 Dost ne TicTacToe challenge bheja hai!</div>' +
            '<div style="display:flex;gap:8px;justify-content:center;">' +
            '<button type="button" class="ng-btn" id="ng-accept" style="background:#00a884;">✅ Khelo</button>' +
            '<button type="button" class="ng-btn" id="ng-decline">❌ Nahi</button></div>';
        document.body.appendChild(invite);

        var zone = document.createElement('div');
        zone.id = 'nova-triple-zone';
        document.body.appendChild(zone);
        var tapCount = 0, tapTimer = null;
        zone.addEventListener('click', function () {
            tapCount++;
            clearTimeout(tapTimer);
            if (tapCount >= 3) {
                tapCount = 0;
                panel.classList.remove('full');
                zone.style.display = 'none';
            } else {
                tapTimer = setTimeout(function () { tapCount = 0; }, 650);
            }
        });

        var boardEl = $('ng-board');
        for (var i = 0; i < 9; i++) {
            var cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'ng-cell';
            cell.setAttribute('data-i', String(i));
            boardEl.appendChild(cell);
        }

        var myCode = function () { try { return localStorage.getItem('nova_account_code') || localStorage.getItem('nova_my_code') || ''; } catch (e) { return ''; } };
        var roomId = function () { try { return localStorage.getItem('nova_last_room') || ''; } catch (e) { return ''; } };
        var game = null, unsub = null, watchedRoom = '';

        function winner(b) {
            var lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
            for (var k = 0; k < lines.length; k++) {
                var a = lines[k][0], c = lines[k][1], d = lines[k][2];
                if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
            }
            return b.every(function (x) { return x; }) ? 'draw' : '';
        }
        function mySymbol() {
            if (!game) return '';
            if (game.p1 === myCode()) return 'X';
            if (game.p2 === myCode()) return 'O';
            return '';
        }
        function render() {
            if (!game) return;
            var cells = boardEl.querySelectorAll('.ng-cell');
            game.board.forEach(function (v, idx) {
                cells[idx].innerText = v || '';
                cells[idx].className = 'ng-cell' + (v ? ' ' + v.toLowerCase() : '');
            });
            var w = winner(game.board);
            var st = $('ng-status');
            if (game.status === 'invite') st.innerText = 'Dost ke jawab ka intezaar...';
            else if (w === 'draw') st.innerText = '🤝 Draw ho gaya!';
            else if (w) st.innerText = (w === mySymbol() ? '🏆 Tum jeet gaye!' : '😅 Dost jeet gaya');
            else st.innerText = game.turn === mySymbol() ? '👉 Tumhari chaal (' + mySymbol() + ')' : '⏳ Dost ki chaal...';
        }
        function save(patch) {
            import('./chat-shared.js').then(function (mod) {
                var next = Object.assign({}, game, patch);
                return mod.setDoc(mod.doc(mod.db, 'novahub_all_rooms', roomId()), { tttGame: next }, { merge: true });
            }).catch(function () {});
        }
        function watch() {
            var r = roomId();
            if (!r || r === watchedRoom) return;
            watchedRoom = r;
            import('./chat-shared.js').then(function (mod) {
                if (unsub) unsub();
                unsub = mod.onSnapshot(mod.doc(mod.db, 'novahub_all_rooms', r), function (snap) {
                    var d = snap.exists() ? snap.data() : null;
                    if (!d || !d.tttGame) return;
                    game = d.tttGame;
                    var mine = mySymbol();
                    if (game.status === 'invite' && game.p2 === myCode()) invite.classList.add('open');
                    else invite.classList.remove('open');
                    if (game.status === 'playing' && mine) panel.classList.add('open');
                    render();
                }, function () {});
            }).catch(function () {});
        }
        setInterval(watch, 1500);

        boardEl.addEventListener('click', function (e) {
            var cell = e.target.closest('.ng-cell');
            if (!cell || !game || game.status !== 'playing') return;
            var idx = Number(cell.getAttribute('data-i'));
            if (game.board[idx] || game.turn !== mySymbol() || winner(game.board)) return;
            var b = game.board.slice();
            b[idx] = mySymbol();
            save({ board: b, turn: mySymbol() === 'X' ? 'O' : 'X', updatedAt: Date.now() });
        });
        $('ng-restart').addEventListener('click', function () {
            if (!game) return;
            save({ board: ['','','','','','','','',''], turn: 'X', status: 'playing', updatedAt: Date.now() });
        });
        $('ng-close').addEventListener('click', function () {
            panel.classList.remove('open', 'full');
            zone.style.display = 'none';
        });
        $('ng-hide').addEventListener('click', function () {
            panel.classList.add('full');
            zone.style.display = 'block';
        });
        $('ng-accept').addEventListener('click', function () {
            invite.classList.remove('open');
            panel.classList.add('open');
            save({ status: 'playing', updatedAt: Date.now() });
        });
        $('ng-decline').addEventListener('click', function () {
            invite.classList.remove('open');
            save({ status: 'declined', updatedAt: Date.now() });
        });

        // Game button chat header mein, shield ke paas
        var shield = $('btn-chat-panic');
        if (shield && !$('btn-nova-game')) {
            var gb = document.createElement('button');
            gb.className = 'icon-btn';
            gb.id = 'btn-nova-game';
            gb.type = 'button';
            gb.title = 'Dost ke saath Game';
            gb.innerHTML = '<span class="material-icons" style="font-size:19px;color:#c084fc;">sports_esports</span>';
            shield.parentElement.insertBefore(gb, shield);
            gb.addEventListener('click', function () {
                var r = roomId();
                if (!r) return;
                import('./chat-shared.js').then(function (mod) {
                    // Dost ka code room ke naam se nikaalne ki koshish, warna khaali invite
                    var parts = r.split(/[_-]/).filter(Boolean);
                    var peer = parts.find(function (x) { return x !== myCode(); }) || '';
                    game = {
                        type: 'tictactoe', status: peer ? 'invite' : 'playing',
                        board: ['','','','','','','','',''], turn: 'X',
                        p1: myCode(), p2: peer, updatedAt: Date.now()
                    };
                    panel.classList.add('open');
                    render();
                    return mod.setDoc(mod.doc(mod.db, 'novahub_all_rooms', r), { tttGame: game }, { merge: true });
                }).catch(function () {});
            });
        }
    } catch (e) {}
})();
