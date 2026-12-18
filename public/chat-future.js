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
            '<button type="button" data-nav="chats" class="active"><span class="material-icons">chat</span>Chats</button>' +
            '<button type="button" data-nav="status"><span class="material-icons">donut_large</span>Status</button>' +
            '<button type="button" data-nav="games"><span class="material-icons">sports_esports</span>Games</button>' +
            '<button type="button" data-nav="profile"><span class="material-icons">person</span>Profile</button>';
        document.body.appendChild(nav);
        nav.addEventListener('click', function (e) {
            var btn = e.target.closest('button[data-nav]');
            if (!btn) return;
            nav.querySelectorAll('button').forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var kind = btn.getAttribute('data-nav');
            if (kind === 'chats' && $('tab-chats')) $('tab-chats').click();
            if (kind === 'status' && $('tab-status')) $('tab-status').click();
            if (kind === 'games') window.location.href = 'index.html';
            if (kind === 'profile' && $('my-profile-chip-btn')) $('my-profile-chip-btn').click();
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
})();
