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
        '.sidebar{background:rgba(10,18,32,.78) !important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}',
        '.top-bar,.chat-header{background:rgba(10,18,32,.72) !important;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-bottom:1px solid rgba(0,242,254,.16) !important;}',
        '.chat-input-bar{background:rgba(10,18,32,.78) !important;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:1px solid rgba(0,242,254,.14) !important;}',
        '.msg-input{background:rgba(255,255,255,.07) !important;border:1px solid rgba(255,255,255,.12) !important;border-radius:999px !important;}',
        /* Gradient bubbles */
        '/* header-v21 */ .chat-header{padding:6px 6px !important;gap:4px !important;}#btn-mobile-back{width:34px !important;height:34px !important;}#active-room-dp{width:38px !important;height:38px !important;}.chat-title-name{font-size:15.5px !important;}#active-mode-badge{display:none !important;}.chat-title-status{font-size:11.5px !important;}.chat-header .icon-btn{width:34px !important;height:34px !important;}.chat-header .icon-btn .material-icons{font-size:18px !important;} /* header-v20 */ .chat-header{height:62px !important;padding:6px 10px !important;background:rgba(17,27,33,.92) !important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.07) !important;gap:8px !important;overflow:visible !important;}body.light-mode .chat-header{background:rgba(255,255,255,.92) !important;border-bottom:1px solid rgba(0,0,0,.07) !important;}#btn-mobile-back{width:38px !important;height:38px !important;border-radius:50% !important;background:rgba(128,128,128,.16) !important;color:inherit !important;flex-shrink:0;}.chat-header-left{gap:9px !important;overflow:visible !important;}#active-room-dp{width:42px !important;height:42px !important;border-radius:50% !important;overflow:hidden !important;flex-shrink:0;background-size:cover !important;background-position:center !important;}.chat-title-name{font-size:16.5px !important;font-weight:700 !important;white-space:nowrap;}.chat-title-status{font-size:12px !important;white-space:nowrap !important;overflow:visible !important;text-overflow:clip !important;opacity:.78;}.chat-header .icon-btn{width:38px !important;height:38px !important;border-radius:50% !important;background:rgba(128,128,128,.14) !important;flex-shrink:0;}.msg-bubble:has(img.msg-media){padding:4px !important;}.msg-bubble img.msg-media{border-radius:13px !important;display:block;max-width:260px;width:100%;}#btn-game-exit,.game-exit-btn{transform:scale(.82);transform-origin:bottom right;opacity:.92;} /* wa-premium-v18 */ #msgs-container{padding:10px 12px 14px !important;display:flex;flex-direction:column;gap:3px;}.msg-wrap{max-width:80% !important;margin-bottom:2px !important;}.msg-wrap.me{align-self:flex-end !important;align-items:flex-end;}.msg-wrap.other{align-self:flex-start !important;align-items:flex-start;}.msg-bubble{width:fit-content;max-width:100% !important;padding:7px 11px 6px !important;font-size:15px !important;line-height:1.4 !important;letter-spacing:.1px;}.msg-wrap.me .msg-bubble{border-radius:16px 16px 4px 16px !important;}.msg-wrap.other .msg-bubble{border-radius:16px 16px 16px 4px !important;}.msg-meta{float:right;margin:6px 0 0 10px !important;font-size:10.5px !important;opacity:.72;white-space:nowrap;}.msg-sender{font-size:11px !important;margin-bottom:2px !important;opacity:.9;}.msg-quote{border-radius:10px !important;padding:6px 9px !important;margin-bottom:5px !important;background:rgba(0,0,0,.18) !important;font-size:12.5px !important;}body.light-mode .msg-quote{background:rgba(0,0,0,.06) !important;} /* wa-bubble-v17 */ .msg-bubble{padding:8px 12px 6px !important;font-size:14.5px !important;line-height:1.42 !important;max-width:78% !important;position:relative;}.msg-wrap.me .msg-bubble{background:#005c4b;color:#e9edef;border-radius:18px 18px 4px 18px;box-shadow:0 1px 1px rgba(0,0,0,.25);}.msg-wrap.other .msg-bubble{background:#202c33;color:#e9edef;border-radius:18px 18px 18px 4px;box-shadow:0 1px 1px rgba(0,0,0,.25);}body.light-mode .msg-wrap.me .msg-bubble{background:#d9fdd3;color:#111b21;}body.light-mode .msg-wrap.other .msg-bubble{background:#ffffff;color:#111b21;}.msg-meta{font-size:10.5px !important;opacity:.75;} /* wa-default-look */ #msgs-container{background-color:#0b141a;} body.light-mode #msgs-container{background-color:#efeae2;} body.light-mode .msg-wrap.other .msg-bubble{background:#ffffff;color:#111b21;box-shadow:0 1px 1px rgba(0,0,0,.13);} body:not(.light-mode) .msg-wrap.other .msg-bubble{background:#202c33;color:#e9edef;} /* drawer readable in both modes */ #contact-info-drawer{background:#111b21 !important;color:#e9edef !important;} #contact-info-drawer *{color:#e9edef;} #contact-info-drawer .info-item-right span,#contact-info-drawer small{color:#8696a0 !important;} body.light-mode #contact-info-drawer{background:#ffffff !important;color:#111b21 !important;} body.light-mode #contact-info-drawer *{color:#111b21;} body.light-mode #contact-info-drawer .info-item-right span,body.light-mode #contact-info-drawer small{color:#667781 !important;} /* premium-list-polish */ .chat-item{padding:13px 14px !important;} .chat-item-name{font-size:16px !important;font-weight:700 !important;} .wa-unread-badge{background:#22c55e !important;color:#fff !important;border-radius:999px !important;min-width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-weight:800;} .msg-wrap.me .msg-bubble{background:#005c4b;color:#e9edef;border-radius:12px 12px 2px 12px;box-shadow:0 1px 1px rgba(0,0,0,.2);} body.light-mode .msg-wrap.me .msg-bubble{background:#d9fdd3;color:#111b21;}',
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
        '#stories-panel{display:none !important;}',
        'body.light-mode{background:#eef2f7 !important;color:#0f172a !important;}',
        'body.light-mode .sidebar{background:#ffffff !important;}',
        'body.light-mode .top-bar,body.light-mode .chat-header{background:rgba(255,255,255,.95) !important;border-bottom:1px solid #e2e8f0 !important;}',
        'body.light-mode .chat-input-bar{background:#ffffff !important;border-top:1px solid #e2e8f0 !important;}',
        'body.light-mode .msg-input{background:#f1f5f9 !important;color:#0f172a !important;border:1px solid #cbd5e1 !important;}',
        'body.light-mode #nova-bottom-nav{background:rgba(255,255,255,.95);border-color:#cbd5e1;}',
        'body.light-mode #nova-bottom-nav button{color:#475569;}',
        'body.light-mode #nova-bottom-nav button.active{color:#00a884;}',
        'body.light-mode .ns-item{color:#0f172a;}',
        '.room-item,.chat-item{color:var(--text-main,#f1f5f9);}',
        'body.light-mode .room-item,body.light-mode .chat-item{color:#0f172a !important;background:#ffffff !important;}',
        'body:not(.light-mode) .room-item,body:not(.light-mode) .chat-item{color:#f1f5f9 !important;}',
        'body:not(.light-mode) .room-name,body:not(.light-mode) .chat-name{color:#ffffff !important;}',
        'body.light-mode .room-name,body.light-mode .chat-name{color:#0f172a !important;}',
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
            '<div class="ng-status" id="ng-status">Start a game</div>' +
            '<div class="ng-board" id="ng-board"></div>' +
            '<div style="text-align:center;"><button type="button" class="ng-btn" id="ng-restart">🔄 New Game</button></div>';
        document.body.appendChild(panel);

        var invite = document.createElement('div');
        invite.id = 'nova-game-invite';
        invite.innerHTML = '<div style="font-weight:900;margin-bottom:10px;">🎮 Your friend sent a TicTacToe challenge!</div>' +
            '<div style="display:flex;gap:8px;justify-content:center;">' +
            '<button type="button" class="ng-btn" id="ng-accept" style="background:#00a884;">✅ Play</button>' +
            '<button type="button" class="ng-btn" id="ng-decline">❌ Decline</button></div>';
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
            if (game.status === 'invite') st.innerText = 'Waiting for your friend...';
            else if (w === 'draw') st.innerText = '🤝 Draw!';
            else if (w) st.innerText = (w === mySymbol() ? '🏆 You won!' : '😅 Friend won');
            else st.innerText = game.turn === mySymbol() ? '👉 Your move (' + mySymbol() + ')' : '⏳ Friend move...';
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
                    /* Game opens only when user taps the game button or accepts invite */
                    render();
                }, function () {});
            }).catch(function () {});
        }
        setInterval(watch, 4000);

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

    try {
        var sStyle = document.createElement('style');
        sStyle.textContent = [
            '#nova-status-row{display:flex;gap:14px;padding:12px 14px 6px;overflow-x:auto;scrollbar-width:none;}',
            '#nova-status-row::-webkit-scrollbar{display:none;}',
            '.ns-item{display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:none;cursor:pointer;color:#e2e8f0;font-size:11px;font-weight:700;flex-shrink:0;}',
            '.ns-ring{width:58px;height:58px;border-radius:50%;padding:3px;background:conic-gradient(from 210deg,#00f2fe,#00a884,#a855f7,#00f2fe);display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px rgba(0,242,254,.45);}',
            '.ns-ring.seen{background:rgba(255,255,255,.18);box-shadow:none;}',
            '.ns-face{width:100%;height:100%;border-radius:50%;background:#0f2233;border:2px solid #050b14;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;color:#fff;overflow:hidden;background-size:cover;background-position:center;}',
            '.ns-plus{position:relative;}',
            '#nova-status-viewer{position:fixed;inset:0;z-index:600;background:#000;display:none;flex-direction:column;}',
            '#nova-status-viewer.open{display:flex;}',
            '#nsv-bar{height:3px;background:rgba(255,255,255,.25);margin:12px 12px 0;border-radius:99px;overflow:hidden;}',
            '#nsv-fill{height:100%;width:0;background:#00f2fe;}',
            '#nsv-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;padding:20px;text-align:center;}',
            '#nsv-body img{max-width:100%;max-height:62vh;border-radius:18px;}',
        ].join('\n');
        document.head.appendChild(sStyle);

        var myName = function () { try { return localStorage.getItem('nova_username') || 'Main'; } catch (e) { return 'Main'; } };
        var myCode2 = function () { try { return localStorage.getItem('nova_account_code') || ''; } catch (e) { return ''; } };

        // Status row chat list ke upar
        var row = document.createElement('div');
        row.id = 'nova-status-row';
        var sidebar = document.querySelector('.sidebar');
        var chatList = $('chat-list');
        if (sidebar && chatList) sidebar.insertBefore(row, chatList);
        else if (sidebar) sidebar.appendChild(row);

        var viewer = document.createElement('div');
        viewer.id = 'nova-status-viewer';
        viewer.innerHTML = '<div id="nsv-bar"><div id="nsv-fill"></div></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;color:#fff;">' +
            '<b id="nsv-name">Status</b><button type="button" class="ng-btn" id="nsv-close">✕</button></div>' +
            '<div id="nsv-body"></div>';
        document.body.appendChild(viewer);
        var nsvTimer = null;
        function closeViewer() {
            viewer.classList.remove('open');
            clearInterval(nsvTimer);
            var a = viewer.querySelector('audio');
            if (a) a.pause();
        }
        $('nsv-close').addEventListener('click', closeViewer);
        function openStatus(st) {
            $('nsv-name').innerText = (st.name || 'Status') + (st.songName ? '  🎵 ' + st.songName : '');
            var body = $('nsv-body');
            body.innerHTML = '';
            if (st.mediaUrl && st.type === 'video') {
                var vid = document.createElement('video');
                vid.src = st.mediaUrl;
                vid.controls = true;
                vid.autoplay = true;
                vid.playsInline = true;
                vid.style.cssText = 'max-width:100%;max-height:62vh;border-radius:18px;';
                body.appendChild(vid);
                vid.play().catch(function () {});
            }
            if (st.mediaUrl && st.type === 'image') {
                var img = document.createElement('img');
                img.src = st.mediaUrl;
                body.appendChild(img);
            }
            if (st.text) {
                var t = document.createElement('div');
                t.style.cssText = 'font-size:20px;font-weight:800;';
                t.innerText = st.text;
                body.appendChild(t);
            }
            if (st.songUrl) {
                var au = document.createElement('audio');
                au.src = st.songUrl;
                au.controls = true;
                au.autoplay = true;
                body.appendChild(au);
                au.play().catch(function () {});
            }
            viewer.classList.add('open');
            try { localStorage.setItem('nova_status_seen_' + (st.accountCode || st.name), String(st.createdAtMs || Date.now())); } catch (e) {}
            var fill = $('nsv-fill');
            var start = Date.now();
            clearInterval(nsvTimer);
            nsvTimer = setInterval(function () {
                var pct = Math.min(100, (Date.now() - start) / 150);
                fill.style.width = pct + '%';
                if (pct >= 100) closeViewer();
            }, 100);
        }

        function addStatus() {
            var text = prompt('Write your status (can leave empty)');
            if (text === null) return;
            var songName = prompt('Song name? (leave empty if none)');
            if (songName === null) return;
            var songUrl = '';
            if (songName) {
                songUrl = prompt('Paste the song link (mp3)') || '';
            }
            import('./chat-shared.js').then(function (mod) {
                return mod.addDoc(mod.collection(mod.db, 'novahub_stories'), {
                    uid: localStorage.getItem('nova_uid') || '',
                    accountCode: myCode2(), name: myName(),
                    type: songUrl ? 'music' : 'text',
                    text: text || '', songName: songName || '', songUrl: songUrl,
                    mediaUrl: '', createdAtMs: Date.now(), views: [],
                    timestamp: mod.serverTimestamp()
                });
            }).then(function () { loadStatusRow(); alert('✅ Status posted!'); })
              .catch(function () { alert('⚠️ Status failed, try again'); });
        }

        function addVideoStatus() {
            var inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'video/*';
            inp.onchange = function () {
                var file = inp.files && inp.files[0];
                if (!file) return;
                if (file.size > 8 * 1024 * 1024) { alert('⚠️ Video too big. Please choose a video under 8 MB.'); return; }
                var caption = prompt('Caption for video status (can leave empty)') || '';
                var rd = new FileReader();
                rd.onload = function () {
                    import('./chat-shared.js').then(function (mod) {
                        return mod.addDoc(mod.collection(mod.db, 'novahub_stories'), {
                            uid: localStorage.getItem('nova_uid') || '',
                            accountCode: myCode2(), name: myName(),
                            type: 'video', mediaUrl: rd.result, text: caption,
                            songName: '', songUrl: '',
                            createdAtMs: Date.now(), views: [],
                            timestamp: mod.serverTimestamp()
                        });
                    }).then(function () { loadStatusRow(); alert('✅ Video status posted!'); })
                      .catch(function () { alert('⚠️ Video status failed'); });
                };
                rd.readAsDataURL(file);
            };
            inp.click();
        }
        function loadStatusRow() {
            row.innerHTML = '';
            var mine = document.createElement('button');
            mine.type = 'button';
            mine.className = 'ns-item';
            mine.innerHTML = '<span class="ns-ring seen"><span class="ns-face">➕</span></span><span>My Status</span>';
            mine.addEventListener('click', function () {
                import('./chat-shared.js').then(function (mod) {
                    var q = mod.query(mod.collection(mod.db, 'novahub_stories'), mod.orderBy('createdAtMs', 'desc'), mod.limit(40));
                    return mod.getDocs(q).then(function (snap) {
                        var cutoff = Date.now() - 24 * 3600 * 1000;
                        var mineDocs = [];
                        snap.forEach(function (d) {
                            var data = d.data();
                            if ((data.accountCode === myCode2() || data.name === myName() || (data.uid && data.uid === localStorage.getItem('nova_uid'))) && data.createdAtMs >= cutoff) mineDocs.push({ id: d.id, data: data });
                        });
                        if (!mineDocs.length) { addStatus(); return; }
                        var choice = prompt('You have ' + mineDocs.length + ' status. Type:\n1 = View my status\n2 = Delete my status\n3 = Add new status\n4 = Add video from phone');
                        if (choice === '1') openStatus(mineDocs[0].data);
                        else if (choice === '2') {
                            if (!confirm('Delete your status?')) return;
                            Promise.all(mineDocs.map(function (m) {
                                return mod.deleteDoc(mod.doc(mod.db, 'novahub_stories', m.id));
                            })).then(function () {
                                alert('🗑️ Status deleted');
                                loadStatusRow();
                            }).catch(function () { alert('⚠️ Could not delete, try again'); });
                        } else if (choice === '3') addStatus();
                        else if (choice === '4') addVideoStatus();
                    });
                }).catch(function () { addStatus(); });
            });
            row.appendChild(mine);
            import('./chat-shared.js').then(function (mod) {
                var q = mod.query(mod.collection(mod.db, 'novahub_stories'), mod.orderBy('createdAtMs', 'desc'), mod.limit(40));
                return mod.getDocs(q);
            }).then(function (snap) {
                var byUser = {};
                var cutoff = Date.now() - 24 * 3600 * 1000;
                snap.forEach(function (docSnap) {
                    var d = docSnap.data();
                    if (!d.createdAtMs || d.createdAtMs < cutoff) return;
                    var key = d.accountCode || d.name;
                    if (!byUser[key]) byUser[key] = d;
                });
                Object.keys(byUser).forEach(function (key) {
                    var st = byUser[key];
                    var seenAt = 0;
                    try { seenAt = Number(localStorage.getItem('nova_status_seen_' + key) || 0); } catch (e) {}
                    var seen = seenAt >= (st.createdAtMs || 0);
                    var item = document.createElement('button');
                    item.type = 'button';
                    item.className = 'ns-item';
                    var initial = (st.name || '?').charAt(0).toUpperCase();
                    item.innerHTML = '<span class="ns-ring' + (seen ? ' seen' : '') + '"><span class="ns-face">' +
                        (st.songUrl ? '🎵' : initial) + '</span></span><span>' + (st.name || 'Status') + '</span>';
                    item.addEventListener('click', function () { openStatus(st); loadStatusRow(); });
                    row.appendChild(item);
                });
            }).catch(function () {});
        }
        loadStatusRow();
        setInterval(loadStatusRow, 60000);

    } catch (e) {}

    // ============================================================ v10: STATUS REPLY, SECURITY, MAP
    try {
        // Status reply button in viewer
        var viewer = $('nova-status-viewer');
        if (viewer && !$('nsv-reply')) {
            var replyBar = document.createElement('div');
            replyBar.style.cssText = 'display:flex;gap:8px;padding:12px 14px max(14px,env(safe-area-inset-bottom,14px));background:rgba(0,0,0,.6);';
            replyBar.innerHTML = '<input id="nsv-reply-inp" placeholder="Reply to status..." style="flex:1;padding:12px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;outline:none;">' +
                '<button type="button" id="nsv-reply" class="ng-btn" style="background:#00a884;padding:12px 18px;">Send</button>';
            viewer.appendChild(replyBar);
            $('nsv-reply').addEventListener('click', function () {
                var txt = $('nsv-reply-inp').value.trim();
                if (!txt) return;
                var ownerName = ($('nsv-name').innerText || '').split('🎵')[0].trim();
                import('./chat-shared.js').then(function (mod) {
                    return mod.addDoc(mod.collection(mod.db, 'novahub_status_replies'), {
                        fromCode: localStorage.getItem('nova_account_code') || '',
                        fromName: localStorage.getItem('nova_username') || '',
                        toName: ownerName, text: '↩️ Status reply: ' + txt,
                        createdAtMs: Date.now(), timestamp: mod.serverTimestamp()
                    });
                }).then(function () {
                    $('nsv-reply-inp').value = '';
                    alert('✅ Reply sent');
                }).catch(function () { alert('⚠️ Reply failed'); });
            });
        }

        // Security section + Map, inside profile drawer
        var drawer = $('contact-info-drawer');
        if (drawer && !$('di-security')) {
            var group = drawer.querySelector('.info-group') || drawer;
            var secRow = document.createElement('div');
            secRow.id = 'di-security';
            secRow.className = 'info-item';
            secRow.innerHTML = '<div class="info-item-left"><span class="material-icons" style="color:#10b981;">security</span><span>Security</span></div><div class="info-item-right"><span class="material-icons">chevron_right</span></div>';
            group.appendChild(secRow);
            var mapRow = document.createElement('div');
            mapRow.id = 'di-map';
            mapRow.className = 'info-item';
            mapRow.innerHTML = '<div class="info-item-left"><span class="material-icons" style="color:#38bdf8;">map</span><span>Live Map</span></div><div class="info-item-right"><span class="material-icons">chevron_right</span></div>';
            group.appendChild(mapRow);

            var secModal = document.createElement('div');
            secModal.id = 'nova-security-modal';
            secModal.style.cssText = 'position:fixed;inset:0;z-index:700;background:rgba(0,0,0,.7);display:none;align-items:flex-end;justify-content:center;';
            secModal.innerHTML = '<div style="width:100%;max-width:480px;background:#0b1626;color:#f1f5f9;border-radius:24px 24px 0 0;padding:18px 16px max(20px,env(safe-area-inset-bottom,20px));">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><b style="font-size:17px;">🛡️ Security</b>' +
                '<button type="button" class="ng-btn" id="sec-close">✕</button></div>' +
                '<div id="sec-list" style="display:flex;flex-direction:column;gap:8px;"></div></div>';
            document.body.appendChild(secModal);
            var secItems = [
                ['🔒 App Lock (PIN)', 'btn-app-lock-toggle'],
                ['🌙 Sleep Guard', 'btn-sleep-guard-top'],
                ['🛡️ Fake Notice Shield', 'btn-panic-now'],
                ['🎨 Light / Dark Mode', 'btn-theme-mode']
            ];
            var secList = secModal.querySelector('#sec-list');
            secItems.forEach(function (item) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'ng-btn';
                b.style.cssText = 'text-align:left;padding:14px 16px;font-size:14px;border-radius:14px;background:rgba(255,255,255,.07);';
                b.innerText = item[0];
                b.addEventListener('click', function () {
                    secModal.style.display = 'none';
                    var target = $(item[1]);
                    if (target) target.click();
                });
                secList.appendChild(b);
            });
            var note = document.createElement('div');
            note.style.cssText = 'font-size:12px;color:#94a3b8;margin-top:10px;line-height:1.5;';
            note.innerText = 'Privacy Blur is always on: chat hides when the app goes to background. Chat lock and vanish timer are inside each chat profile.';
            secModal.querySelector('#sec-list').appendChild(note);
            secRow.addEventListener('click', function (e) { e.stopPropagation(); secModal.style.display = 'flex'; });
            secModal.querySelector('#sec-close').addEventListener('click', function () { secModal.style.display = 'none'; });
            secModal.addEventListener('click', function (e) { if (e.target === secModal) secModal.style.display = 'none'; });

            // Live Map modal (Google Maps inside the app)
            var mapModal = document.createElement('div');
            mapModal.id = 'nova-map-modal';
            mapModal.style.cssText = 'position:fixed;inset:0;z-index:700;background:#050b14;display:none;flex-direction:column;';
            mapModal.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;color:#fff;">' +
                '<b>🗺️ Live Map</b><span id="map-status" style="font-size:12px;color:#94a3b8;">Finding location...</span>' +
                '<button type="button" class="ng-btn" id="map-close">✕</button></div>' +
                '<iframe id="nova-map-frame" style="flex:1;border:0;width:100%;" loading="lazy"></iframe>';
            document.body.appendChild(mapModal);
            var mapWatch = null, lastMapUpdate = 0;
            function closeMap() {
                mapModal.style.display = 'none';
                if (mapWatch !== null && navigator.geolocation) navigator.geolocation.clearWatch(mapWatch);
                mapWatch = null;
            }
            mapModal.querySelector('#map-close').addEventListener('click', closeMap);
            mapRow.addEventListener('click', function (e) {
                e.stopPropagation();
                mapModal.style.display = 'flex';
                var frame = $('nova-map-frame');
                var status = $('map-status');
                if (!navigator.geolocation) { status.innerText = 'Location not available'; return; }
                mapWatch = navigator.geolocation.watchPosition(function (pos) {
                    var now = Date.now();
                    if (now - lastMapUpdate < 8000 && frame.src) return;
                    lastMapUpdate = now;
                    var lat = pos.coords.latitude, lng = pos.coords.longitude;
                    frame.src = 'https://maps.google.com/maps?q=' + lat + ',' + lng + '&z=16&output=embed';
                    status.innerText = '🔴 Live location on';
                }, function () { status.innerText = 'Location permission denied'; },
                { enableHighAccuracy: true, maximumAge: 5000 });
            });
        }
    } catch (e) {}
})();
