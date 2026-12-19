// ============================================================================
// NOVAMESSENGER ADVANCE MODULE v2 (chat-advance.js)
// Client-only extras on top of v1: Pin message, Chat wallpaper (personal),
// Voice-note speed, Draft save/restore, Scroll-to-bottom new-message count.
// - No backend / Firestore changes. Everything is saved in localStorage.
// - Loaded as a separate plain script: if this file fails, chat still works.
// - Per-chat key = localStorage 'nova_last_room', which chat-core's
//   selectRoom() sets to state.currentRoom every time a chat is opened.
// ============================================================================
(function () {
    'use strict';
    if (window.__novaAdvanceV2) return;
    window.__novaAdvanceV2 = true;

    function $(id) { return document.getElementById(id); }
    function roomKey() {
        try { return localStorage.getItem('nova_last_room') || 'default'; }
        catch (e) { return 'default'; }
    }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
    function guard(name, fn) {
        try { fn(); } catch (e) { try { console.warn('[nova-advance]', name, e); } catch (x) {} }
    }

    var msgsBox = $('msgs-container');
    var chatView = $('chat-view');
    if (!msgsBox || !chatView) return; // not the chat page; do nothing

    // ------------------------------------------------------------------ CSS
    guard('css', function () {
        if ($('nova-adv-styles')) return;
        var st = document.createElement('style');
        st.id = 'nova-adv-styles';
        st.textContent = [
            '#na-pin-banner{display:none;align-items:center;gap:8px;padding:7px 12px;background:rgba(0,168,132,.14);border-bottom:1px solid rgba(0,168,132,.45);cursor:pointer;flex-shrink:0;position:relative;z-index:41;font-size:12px;color:var(--text-main,#f1f5f9);}',
            '#na-pin-banner.show{display:flex;animation:naSlideDown .18s ease-out;}',
            '@keyframes naSlideDown{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}',
            '#na-pin-banner .na-pin-ico{font-size:15px;flex-shrink:0;}',
            '#na-pin-banner .na-pin-txt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
            '#na-pin-banner .na-pin-txt b{color:#00c9a7;font-size:10.5px;display:block;letter-spacing:.4px;}',
            '#na-pin-unpin{background:rgba(255,255,255,.1);border:none;color:inherit;width:26px;height:26px;border-radius:50%;cursor:pointer;flex-shrink:0;font-size:13px;line-height:1;}',
            '.msg-wrap.na-flash .msg-bubble{animation:naFlash 1.5s ease-out;}',
            '@keyframes naFlash{0%,55%{outline:2px solid #00c9a7;box-shadow:0 0 16px rgba(0,201,167,.75)}100%{outline:2px solid transparent;box-shadow:none}}',
            '.na-pin-badge{position:absolute;top:-9px;right:6px;font-size:11px;background:var(--bg-nav,#131e31);border:1px solid rgba(0,201,167,.6);border-radius:999px;padding:0 5px;line-height:16px;z-index:3;pointer-events:none;}',
            '.msg-wrap.me .na-pin-badge{right:auto;left:6px;}',
            '.na-vn-speed{display:inline-flex;align-items:center;justify-content:center;min-width:40px;height:26px;margin:2px 0 2px 6px;padding:0 8px;border-radius:999px;border:1px solid rgba(0,201,167,.55);background:rgba(0,168,132,.16);color:#00c9a7;font-size:11.5px;font-weight:800;cursor:pointer;vertical-align:middle;touch-action:manipulation;}',
            '.na-vn-speed:active{transform:scale(.93);}',
            '#na-wall-modal{position:fixed;inset:0;background:rgba(0,0,0,.68);z-index:9997;display:none;align-items:flex-end;justify-content:center;}',
            '#na-wall-modal.open{display:flex;}',
            '.na-wall-sheet{width:100%;max-width:480px;max-height:92dvh;display:flex;flex-direction:column;background:rgba(15,23,34,.97);border-top:1px solid rgba(255,255,255,.14);border-radius:24px 24px 0 0;padding:16px 14px max(18px,env(safe-area-inset-bottom,18px));color:#f8fafc;animation:naSlideUp .2s ease-out;}',
            'body.light-mode .na-wall-sheet{background:#fff;color:#0f172a;}',
            '@keyframes naSlideUp{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}',
            '.na-wall-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px;overflow-y:auto;max-height:58dvh;padding-bottom:6px;}',
            '.na-wall-opt{border:2px solid rgba(128,128,128,.35);border-radius:18px;height:168px;cursor:pointer;color:#fff;font-size:10.5px;font-weight:700;display:flex;align-items:flex-end;padding:6px;text-align:left;text-shadow:0 1px 3px rgba(0,0,0,.8);transition:transform .13s ease,border-color .13s;}',
            '.na-wall-opt:active{transform:scale(.95);}',
            '.na-wall-opt.active{border-color:#00c9a7;box-shadow:0 0 0 2px rgba(0,201,167,.35);}',
            '#na-scroll-down{position:absolute;right:14px;bottom:72px;z-index:38;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(15,23,34,.88);color:#e2e8f0;display:none;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4);}',
            '#na-scroll-down.show{display:flex;}',
            '.na-new-badge{position:absolute;top:-7px;right:-7px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#00a884;color:#fff;font-size:10.5px;font-weight:800;display:none;align-items:center;justify-content:center;border:2px solid rgba(15,23,34,.9);pointer-events:none;}',
            '.na-new-badge.show{display:flex;animation:naPop .18s ease-out;}',
            '@keyframes naPop{from{transform:scale(.4)}to{transform:scale(1)}}',
            '#na-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%) translateY(8px);background:rgba(15,23,34,.95);color:#f1f5f9;border:1px solid rgba(0,201,167,.55);padding:8px 16px;border-radius:999px;font-size:12.5px;font-weight:600;z-index:9999;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;}',
            '#na-toast.show{opacity:1;transform:translateX(-50%);}'
        ].join('\n');
        document.head.appendChild(st);
    });

    var toastTimer = null;
    function toast(txt) {
        guard('toast', function () {
            var t = $('na-toast');
            if (!t) { t = document.createElement('div'); t.id = 'na-toast'; document.body.appendChild(t); }
            t.textContent = txt;
            t.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
        });
    }

    function distFromBottom() {
        return msgsBox.scrollHeight - msgsBox.scrollTop - msgsBox.clientHeight;
    }
    function chatIsOpen() { return chatView.classList.contains('open'); }

    // ============================================================ 1. PIN ====
    var lastMenuMsg = null; // {id, text, sender} captured when a bubble is tapped

    function getPin(room) {
        try {
            var raw = lsGet('nova_adv_pin_' + room);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function msgTextOf(wrap) {
        var body = wrap.querySelector('.msg-body');
        if (body) {
            if (body.querySelector('audio')) return '🎙️ Voice Note';
            if (body.querySelector('img.msg-media')) return '📷 Photo';
            if (body.querySelector('video')) return '🎥 Video';
            var txt = (body.textContent || '').replace(/\s+/g, ' ').trim();
            if (txt) return txt.slice(0, 160);
        }
        return 'Message';
    }

    // Remember which message the existing context menu was opened for.
    // Capture phase runs before chat-core's bubble click handler opens it.
    msgsBox.addEventListener('click', function (e) {
        guard('pin-capture', function () {
            if (e.target.closest('.na-vn-speed') || e.target.closest('audio') ||
                e.target.closest('a') || e.target.closest('button')) return;
            var wrap = e.target.closest('.msg-wrap[data-msg-id]');
            if (!wrap) return;
            var senderEl = wrap.querySelector('.msg-sender');
            lastMenuMsg = {
                id: wrap.getAttribute('data-msg-id'),
                text: msgTextOf(wrap),
                sender: senderEl ? (senderEl.textContent || '').trim() : ''
            };
            refreshPinMenuLabel();
        });
    }, true);

    var pinBanner = null, pinBannerTxt = null;
    guard('pin-banner-build', function () {
        pinBanner = document.createElement('div');
        pinBanner.id = 'na-pin-banner';
        pinBanner.title = 'Pinned message par jao';
        var ico = document.createElement('span');
        ico.className = 'na-pin-ico'; ico.textContent = '📌';
        pinBannerTxt = document.createElement('div');
        pinBannerTxt.className = 'na-pin-txt';
        var unpinBtn = document.createElement('button');
        unpinBtn.id = 'na-pin-unpin'; unpinBtn.type = 'button';
        unpinBtn.title = 'Unpin karo'; unpinBtn.textContent = '✕';
        unpinBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            lsDel('nova_adv_pin_' + roomKey());
            refreshPinUI();
            toast('📌 Pin hata diya');
        });
        pinBanner.appendChild(ico);
        pinBanner.appendChild(pinBannerTxt);
        pinBanner.appendChild(unpinBtn);
        pinBanner.addEventListener('click', function () {
            guard('pin-jump', function () {
                var pin = getPin(roomKey());
                if (!pin) return;
                var el = msgsBox.querySelector('.msg-wrap[data-msg-id="' + CSS.escape(pin.id) + '"]');
                if (!el) { toast('📌 Pinned message purana hai, abhi load nahi hua'); return; }
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.classList.remove('na-flash');
                void el.offsetWidth; // restart animation
                el.classList.add('na-flash');
                setTimeout(function () { el.classList.remove('na-flash'); }, 1600);
            });
        });
        chatView.insertBefore(pinBanner, msgsBox);
    });

    var pinMenuItem = null, pinMenuLabel = null;
    function refreshPinMenuLabel() {
        if (!pinMenuLabel) return;
        var pin = getPin(roomKey());
        var isPinned = !!(pin && lastMenuMsg && pin.id === lastMenuMsg.id);
        pinMenuLabel.textContent = isPinned ? 'Unpin Message' : 'Pin Message';
    }
    guard('pin-menu-build', function () {
        var menu = $('ctx-menu');
        if (!menu || $('cm-pin')) return;
        pinMenuItem = document.createElement('div');
        pinMenuItem.className = 'ctx-item';
        pinMenuItem.id = 'cm-pin';
        var ico = document.createElement('span');
        ico.className = 'material-icons';
        ico.style.fontSize = '18px'; ico.style.color = '#00c9a7';
        ico.textContent = 'push_pin';
        pinMenuLabel = document.createElement('span');
        pinMenuLabel.textContent = 'Pin Message';
        pinMenuItem.appendChild(ico);
        pinMenuItem.appendChild(pinMenuLabel);
        var anchor = $('cm-del');
        if (anchor && anchor.parentElement === menu) menu.insertBefore(pinMenuItem, anchor);
        else menu.appendChild(pinMenuItem);
        pinMenuItem.addEventListener('click', function (e) {
            e.stopPropagation();
            guard('pin-toggle', function () {
                var overlay = $('msg-overlay');
                if (overlay) overlay.classList.remove('is-open');
                if (!lastMenuMsg) return;
                var room = roomKey();
                var pin = getPin(room);
                if (pin && pin.id === lastMenuMsg.id) {
                    lsDel('nova_adv_pin_' + room);
                    toast('📌 Pin hata diya');
                } else {
                    lsSet('nova_adv_pin_' + room, JSON.stringify({
                        id: lastMenuMsg.id, text: lastMenuMsg.text,
                        sender: lastMenuMsg.sender || '', ts: Date.now()
                    }));
                    toast('📌 Message pin ho gaya');
                }
                refreshPinUI();
            });
        });
    });

    function refreshPinUI() {
        guard('pin-refresh', function () {
            var pin = getPin(roomKey());
            if (pinBanner && pinBannerTxt) {
                if (pin && pin.text) {
                    pinBannerTxt.textContent = '';
                    var b = document.createElement('b');
                    b.textContent = 'PINNED' + (pin.sender ? ' • ' + pin.sender : '');
                    pinBannerTxt.appendChild(b);
                    pinBannerTxt.appendChild(document.createTextNode(pin.text));
                    pinBanner.classList.add('show');
                } else {
                    pinBanner.classList.remove('show');
                }
            }
            refreshPinBadges(pin);
            refreshPinMenuLabel();
        });
    }

    function refreshPinBadges(pin) {
        if (pin === undefined) pin = getPin(roomKey());
        msgsBox.querySelectorAll('.msg-wrap[data-msg-id]').forEach(function (wrap) {
            var isPinned = !!(pin && wrap.getAttribute('data-msg-id') === pin.id);
            var badge = wrap.querySelector(':scope > .na-pin-badge');
            if (isPinned && !badge) {
                badge = document.createElement('span');
                badge.className = 'na-pin-badge';
                badge.textContent = '📌';
                wrap.appendChild(badge);
            } else if (!isPinned && badge) {
                badge.remove();
            }
        });
    }

    // ====================================================== 2. WALLPAPER ====
    // Personal wallpaper on #msgs-container only. The existing synced Chat
    // Themes paint #chat-view, so the two never fight: "Default" clears this
    // layer and the theme shows through exactly as before.
    var WALLPAPERS = [
        { id: 'default', name: 'Default (WhatsApp)', css: '', size: '', color: '' },
        { id: 'dots', name: 'Dots', css: 'radial-gradient(rgba(255,255,255,.13) 1.2px, transparent 1.3px)', size: '20px 20px', color: '#0a1220' },
        { id: 'midnight', name: 'Midnight', css: 'linear-gradient(160deg,#0b1026 0%,#131a3a 55%,#0a0f1e 100%)', size: '', color: '#0b1026' },
        { id: 'emerald', name: 'Emerald', css: 'radial-gradient(circle at 85% 10%,rgba(16,185,129,.28),transparent 52%),linear-gradient(165deg,#04130f,#06392b)', size: '', color: '#04130f' },
        { id: 'ocean', name: 'Ocean', css: 'radial-gradient(circle at 50% 100%,rgba(14,165,233,.30),transparent 58%),linear-gradient(180deg,#04131c,#0a2e44)', size: '', color: '#04131c' },
        { id: 'rose', name: 'Rose', css: 'radial-gradient(circle at 15% 15%,rgba(236,72,153,.26),transparent 50%),linear-gradient(160deg,#1a0912,#33091d)', size: '', color: '#1a0912' },
        { id: 'carbon', name: 'Carbon', css: 'repeating-linear-gradient(45deg,rgba(255,255,255,.045) 0 10px,transparent 10px 20px),repeating-linear-gradient(-45deg,rgba(255,255,255,.045) 0 10px,transparent 10px 20px)', size: '', color: '#0c0f14' },
        { id: 'sand', name: 'Sand Light', css: 'radial-gradient(rgba(120,90,40,.16) 1.2px,transparent 1.3px),linear-gradient(180deg,#f3ead8,#e9dcc0)', size: '22px 22px,auto', color: '#efe4cb' },
        { id: 'sunset', name: 'Sunset', css: 'radial-gradient(circle at 50% 85%,rgba(249,115,22,.45),transparent 55%),linear-gradient(180deg,#1e1b4b,#7c2d12)', size: '', color: '#2a1638' },
        { id: 'forest', name: 'Forest', css: 'radial-gradient(circle at 20% 20%,rgba(74,222,128,.22),transparent 45%),linear-gradient(170deg,#052e16,#0f2a1a)', size: '', color: '#07281a' },
        { id: 'royal', name: 'Royal Purple', css: 'radial-gradient(circle at 80% 15%,rgba(192,132,252,.35),transparent 50%),linear-gradient(160deg,#2e1065,#120826)', size: '', color: '#1d0b3d' },
        { id: 'gold', name: 'Black Gold', css: 'radial-gradient(rgba(234,179,8,.16) 1.2px,transparent 1.3px),linear-gradient(160deg,#111,#1c1917)', size: '24px 24px,auto', color: '#141210' },
        { id: 'sky', name: 'Sky Light', css: 'radial-gradient(circle at 85% 10%,rgba(255,255,255,.7),transparent 40%),linear-gradient(180deg,#bae6fd,#e0f2fe)', size: '', color: '#d9f1fd' },
        { id: 'hearts', name: 'Soft Pink', css: 'radial-gradient(rgba(244,114,182,.18) 2px,transparent 2.2px),linear-gradient(160deg,#2a0a1a,#3b1024)', size: '26px 26px,auto', color: '#2e0d1e' },
        { id: 'grid', name: 'Neon Grid', css: 'linear-gradient(rgba(0,242,254,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(0,242,254,.10) 1px,transparent 1px),linear-gradient(180deg,#020617,#0f172a)', size: '28px 28px,28px 28px,auto', color: '#050b18' },
        { id: 'plain', name: 'Plain Black', css: '', size: '', color: '#000000' }
    ];
    function wallpaperOf(room) {
        var id = lsGet('nova_adv_wall_' + room) || 'default';
        for (var i = 0; i < WALLPAPERS.length; i++) if (WALLPAPERS[i].id === id) return WALLPAPERS[i];
        return WALLPAPERS[0];
    }
    function applyWallpaper() {
        guard('wall-apply', function () {
            var w = wallpaperOf(roomKey());
            if (w.id === 'default') {
                var light = document.body.classList.contains('light-mode');
                msgsBox.style.backgroundColor = light ? '#efeae2' : '#0b141a';
                msgsBox.style.backgroundImage = light
                    ? 'radial-gradient(rgba(120,100,70,.14) 1.2px,transparent 1.3px)' : '';
                msgsBox.style.backgroundSize = light ? '22px 22px' : '';
            } else {
                var light2 = document.body.classList.contains('light-mode');
                var dim = light2
                    ? 'linear-gradient(rgba(255,255,255,.28),rgba(255,255,255,.28))'
                    : 'linear-gradient(rgba(0,0,0,.38),rgba(0,0,0,.38))';
                msgsBox.style.backgroundImage = dim + (w.css ? ',' + w.css : '');
                msgsBox.style.backgroundSize = 'auto' + (w.size ? ',' + w.size : '');
                msgsBox.style.backgroundColor = w.color || '';
            }
            document.querySelectorAll('.na-wall-opt').forEach(function (el) {
                el.classList.toggle('active', el.getAttribute('data-wall-id') === w.id);
            });
        });
    }
    new MutationObserver(function () { applyWallpaper(); })
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // Synced wallpaper: saved on the room doc, so both phones change.
    var wallSyncRoom = '';
    var wallUnsub = null;
    function syncWallpaper(room) {
        if (!room || room === 'default' || room === wallSyncRoom) return;
        wallSyncRoom = room;
        import('./chat-shared.js').then(function (mod) {
            if (wallUnsub) wallUnsub();
            wallUnsub = mod.onSnapshot(mod.doc(mod.db, 'novahub_all_rooms', room), function (snap) {
                var d = snap.exists() ? snap.data() : null;
                if (d && window.NovaLook) window.NovaLook.fromCloud(room, d);
                else if (d && d.wallpaper) {
                    lsSet('nova_adv_wall_' + room, d.wallpaper);
                    applyWallpaper();
                }
            }, function () {});
        }).catch(function () {});
    }
    function pushWallpaper(room, id) {
        import('./chat-shared.js').then(function (mod) {
            return mod.setDoc(mod.doc(mod.db, 'novahub_all_rooms', room), {
                wallpaper: id,
                wallpaperUpdatedBy: lsGet('nova_username') || 'Friend',
                wallpaperUpdatedAt: Date.now()
            }, { merge: true });
        }).catch(function () {});
    }
    guard('wall-build', function () {
        // Wallpaper option lives inside the profile drawer, not the header.
        var drawer = $('contact-info-drawer');
        if (drawer && !$('di-wallpaper')) {
            var row = document.createElement('div');
            row.id = 'di-wallpaper';
            row.className = 'info-item';
            row.innerHTML = '<div class="info-item-left"><span class="material-icons" style="color:#c084fc;">wallpaper</span><span>Chat Wallpaper</span></div><div class="info-item-right"><span>Both phones</span><span class="material-icons">chevron_right</span></div>';
            row.addEventListener('click', function (e) {
                e.stopPropagation();
                applyWallpaper();
                var m = $('na-wall-modal');
                if (m) m.classList.add('open');
            });
            var anchor = drawer.querySelector('.info-group');
            if (anchor) anchor.appendChild(row); else drawer.appendChild(row);
        }
        // Picker sheet
        if ($('na-wall-modal')) return;
        var modal = document.createElement('div');
        modal.id = 'na-wall-modal';
        var sheet = document.createElement('div');
        sheet.className = 'na-wall-sheet';
        var head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;';
        var titleWrap = document.createElement('div');
        var title = document.createElement('div');
        title.style.cssText = 'font-size:16px;font-weight:800;';
        title.textContent = 'Wallpaper';
        var sub = document.createElement('div');
        sub.style.cssText = 'font-size:11.5px;color:#94a3b8;margin-top:2px;';
        sub.textContent = 'You set this wallpaper for everyone';
        titleWrap.appendChild(title); titleWrap.appendChild(sub);
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button'; closeBtn.textContent = '✕';
        closeBtn.style.cssText = 'width:32px;height:32px;border-radius:50%;border:none;background:rgba(128,128,128,.25);color:inherit;font-size:15px;cursor:pointer;flex-shrink:0;';
        closeBtn.addEventListener('click', function () { modal.classList.remove('open'); });
        head.appendChild(titleWrap); head.appendChild(closeBtn);
        sheet.appendChild(head);
        var topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex;justify-content:space-around;padding:8px 0 4px;';
        topRow.innerHTML =
            '<button type="button" id="na-wall-photos" style="background:none;border:none;color:inherit;font-size:12.5px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:58px;height:44px;border-radius:999px;background:rgba(128,128,128,.18);display:flex;align-items:center;justify-content:center;font-size:20px;">🌸</span>Photos</button>' +
            '<button type="button" id="na-wall-color" style="background:none;border:none;color:inherit;font-size:12.5px;font-weight:600;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="width:58px;height:44px;border-radius:999px;background:linear-gradient(135deg,#38bdf8,#2563eb);display:flex;align-items:center;justify-content:center;font-size:20px;">🎨</span>Color</button>';
        sheet.appendChild(topRow);
        var feat = document.createElement('div');
        feat.style.cssText = 'font-size:15px;font-weight:800;margin:10px 2px 2px;';
        feat.textContent = 'Featured';
        sheet.appendChild(feat);
        var grid = document.createElement('div');
        grid.className = 'na-wall-grid';
        WALLPAPERS.forEach(function (w) {
            var opt = document.createElement('button');
            opt.type = 'button';
            opt.className = 'na-wall-opt';
            opt.setAttribute('data-wall-id', w.id);
            opt.style.backgroundImage = w.css || 'linear-gradient(160deg,#1e293b,#0d1522)';
            opt.style.backgroundSize = w.size || '';
            opt.style.backgroundColor = w.color || '#0d1522';
            opt.innerHTML = '<span style="background:rgba(0,92,75,.92);color:#fff;border-radius:10px 10px 2px 10px;padding:3px 8px;font-size:10px;align-self:flex-end;margin-bottom:auto;">Hello</span><span>' + w.name + '</span>'; opt.style.flexDirection='column'; opt.style.alignItems='stretch';
            opt.addEventListener('click', function () {
                if (window.NovaLook) window.NovaLook.setWallpaper(w.id);
                else { lsSet('nova_adv_wall_' + roomKey(), w.id); pushWallpaper(roomKey(), w.id); applyWallpaper(); }
                modal.classList.remove('open');
                toast('🖼️ Wallpaper: ' + w.name);
            });
            grid.appendChild(opt);
        });
        sheet.appendChild(grid);
        modal.appendChild(sheet);
        modal.addEventListener('click', function (e) {
            if (e.target === modal) modal.classList.remove('open');
        });
        document.body.appendChild(modal);
        var photoBtn = $('na-wall-photos');
        if (photoBtn) photoBtn.addEventListener('click', function () {
            var inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.onchange = function () {
                var file = inp.files && inp.files[0];
                if (!file) return;
                var img = new Image();
                img.onload = function () {
                    var cv = document.createElement('canvas');
                    var scale = Math.min(1, 720 / img.width);
                    cv.width = Math.round(img.width * scale);
                    cv.height = Math.round(img.height * scale);
                    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
                    var url = cv.toDataURL('image/jpeg', 0.72);
                    msgsBox.style.backgroundImage = 'url(' + url + ')';
                    msgsBox.style.backgroundSize = 'cover';
                    msgsBox.style.backgroundPosition = 'center';
                    lsSet('nova_photo_wall_' + roomKey(), url);
                    modal.classList.remove('open');
                    toast('🖼️ Photo wallpaper set');
                };
                img.src = URL.createObjectURL(file);
            };
            inp.click();
        });
        var colorBtn = $('na-wall-color');
        if (colorBtn) colorBtn.addEventListener('click', function () {
            var c = prompt('Colour ka naam ya code likho, jaise: navy, maroon, #123456');
            if (!c) return;
            msgsBox.style.backgroundImage = '';
            msgsBox.style.backgroundColor = c.trim();
            lsSet('nova_color_wall_' + roomKey(), c.trim());
            modal.classList.remove('open');
            toast('🎨 Colour wallpaper set');
        });
    });

    // ============================================== 3. VOICE-NOTE SPEED ====
    var SPEEDS = [1, 1.5, 2];
    function savedSpeed() {
        var v = parseFloat(lsGet('nova_adv_vn_speed') || '1');
        return SPEEDS.indexOf(v) > -1 ? v : 1;
    }
    function speedLabel(v) { return (v === 1 ? '1×' : v + '×'); }
    function decorateAudio() {
        msgsBox.querySelectorAll('.msg-body audio').forEach(function (audio) {
            var next = audio.nextElementSibling;
            if (next && next.classList.contains('na-vn-speed')) return;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'na-vn-speed';
            btn.title = 'Voice note speed';
            var cur = savedSpeed();
            btn.textContent = speedLabel(cur);
            try { audio.playbackRate = cur; } catch (e) {}
            audio.addEventListener('play', function () {
                try { audio.playbackRate = parseFloat(btn.getAttribute('data-speed') || '1'); } catch (e) {}
            });
            btn.setAttribute('data-speed', String(cur));
            btn.addEventListener('click', function (e) {
                e.stopPropagation(); e.preventDefault();
                var now = parseFloat(btn.getAttribute('data-speed') || '1');
                var idx = SPEEDS.indexOf(now);
                var nxt = SPEEDS[(idx + 1) % SPEEDS.length];
                btn.setAttribute('data-speed', String(nxt));
                btn.textContent = speedLabel(nxt);
                try { audio.playbackRate = nxt; } catch (err) {}
                lsSet('nova_adv_vn_speed', String(nxt));
            });
            if (audio.parentNode) audio.parentNode.insertBefore(btn, audio.nextSibling);
        });
        // Cheap speed polish: async image decoding (lazy loading already set)
        msgsBox.querySelectorAll('img.msg-media:not([decoding])').forEach(function (img) {
            img.setAttribute('decoding', 'async');
            if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
        });
    }

    // ========================================================= 4. DRAFT ====
    // Premium UI swaps #msg-input <input> for a <textarea id="msg-input">,
    // so always look the composer up fresh and re-attach when it changes.
    var composerEl = null;
    var draftSaveTimer = null;
    function isEditing() {
        var t = $('reply-title');
        var bar = $('reply-bar');
        return !!(bar && bar.style.display !== 'none' && t && /editing/i.test(t.textContent || ''));
    }
    function saveDraft(room) {
        if (!composerEl) return;
        if (isEditing()) return; // don't save an edit-in-progress as a draft
        var v = composerEl.value || '';
        if (v.trim()) lsSet('nova_adv_draft_' + room, v);
        else lsDel('nova_adv_draft_' + room);
    }
    function restoreDraft(room, onlyIfEmpty) {
        guard('draft-restore', function () {
            ensureComposer();
            if (!composerEl) return;
            if (onlyIfEmpty && (composerEl.value || '').trim()) return;
            var draft = lsGet('nova_adv_draft_' + room) || '';
            if (composerEl.value === draft) return;
            composerEl.value = draft;
            if (composerEl.tagName === 'TEXTAREA') {
                composerEl.style.height = 'auto';
                if (draft) composerEl.style.height = Math.min(105, composerEl.scrollHeight) + 'px';
            }
        });
    }
    function ensureComposer() {
        var el = $('msg-input');
        if (!el || el === composerEl) return;
        composerEl = el;
        if (el.dataset.naDraftReady) return;
        el.dataset.naDraftReady = '1';
        el.addEventListener('input', function () {
            clearTimeout(draftSaveTimer);
            draftSaveTimer = setTimeout(function () { saveDraft(roomKey()); }, 250);
        });
    }
    // Clear the saved draft once a send actually empties the composer.
    document.addEventListener('click', function (e) {
        if (!e.target.closest('#btn-send-msg') && !e.target.closest('#prem-action-btn')) return;
        var room = roomKey();
        setTimeout(function () {
            guard('draft-clear', function () {
                ensureComposer();
                if (composerEl && !(composerEl.value || '').trim()) lsDel('nova_adv_draft_' + room);
            });
        }, 120);
    }, true);

    // ==================================== 5. SCROLL-TO-BOTTOM + COUNT =====
    // Premium UI already has #prem-scroll-down; we add the new-message count
    // badge to it instead of showing a second button. If premium UI never
    // loads, we create our own button with the same behaviour.
    var knownMsgIds = new Set();
    var countingReady = false;
    var newMsgCount = 0;
    var scrollBtn = null, scrollBadge = null, ownScrollBtn = false;
    var moduleStartMs = Date.now();

    function ensureScrollBtn() {
        guard('scroll-btn', function () {
            var prem = $('prem-scroll-down');
            if (prem) {
                if (ownScrollBtn && scrollBtn && scrollBtn !== prem) scrollBtn.remove();
                ownScrollBtn = false;
                if (scrollBtn !== prem) { scrollBtn = prem; scrollBadge = null; }
            } else if (!scrollBtn || !document.body.contains(scrollBtn)) {
                if (Date.now() - moduleStartMs < 2500) return; // give premium UI a chance
                scrollBtn = document.createElement('button');
                scrollBtn.id = 'na-scroll-down';
                scrollBtn.type = 'button';
                scrollBtn.title = 'Neeche jao';
                var ico = document.createElement('span');
                ico.className = 'material-icons';
                ico.style.fontSize = '20px';
                ico.textContent = 'keyboard_arrow_down';
                scrollBtn.appendChild(ico);
                scrollBtn.addEventListener('click', function () {
                    msgsBox.scrollTo({ top: msgsBox.scrollHeight, behavior: 'smooth' });
                });
                chatView.appendChild(scrollBtn);
                ownScrollBtn = true;
                scrollBadge = null;
            }
            if (scrollBtn && !scrollBadge) {
                scrollBadge = document.createElement('span');
                scrollBadge.className = 'na-new-badge';
                scrollBtn.appendChild(scrollBadge);
                scrollBtn.addEventListener('click', function () { setNewCount(0); });
            }
            updateScrollUI();
        });
    }
    function setNewCount(n) {
        newMsgCount = n;
        if (scrollBadge) {
            scrollBadge.textContent = n > 99 ? '99+' : String(n);
            scrollBadge.classList.toggle('show', n > 0);
        }
    }
    function updateScrollUI() {
        var dist = distFromBottom();
        if (ownScrollBtn && scrollBtn) {
            scrollBtn.classList.toggle('show', chatIsOpen() && dist > 220);
        }
        if (dist < 80 && newMsgCount) setNewCount(0);
        if (!countingReady && chatIsOpen() && dist < 140 && knownMsgIds.size) countingReady = true;
    }
    msgsBox.addEventListener('scroll', function () { guard('scroll-ui', updateScrollUI); }, { passive: true });

    function scanMessages() {
        guard('scan', function () {
            decorateAudio();
            refreshPinBadges();
            var scrolledUp = distFromBottom() > 220;
            var fresh = 0;
            msgsBox.querySelectorAll('.msg-wrap[data-msg-id]').forEach(function (wrap) {
                var id = wrap.getAttribute('data-msg-id');
                if (knownMsgIds.has(id)) return;
                knownMsgIds.add(id);
                if (countingReady && scrolledUp && chatIsOpen() && !wrap.classList.contains('me')) fresh++;
            });
            if (fresh) setNewCount(newMsgCount + fresh);
            updateScrollUI();
        });
    }
    var scanQueued = false;
    function queueScan() {
        if (scanQueued) return;
        scanQueued = true;
        requestAnimationFrame(function () { scanQueued = false; scanMessages(); });
    }
    guard('observer', function () {
        new MutationObserver(queueScan).observe(msgsBox, { childList: true, subtree: true });
    });

    // ============================================== ROOM CHANGE WATCHING ====
    var currentRoom = roomKey();
    function onRoomChange(newRoom, first) {
        guard('room-change', function () {
            if (!first) saveDraft(currentRoom); // keep unsent text with its chat
            currentRoom = newRoom;
            knownMsgIds = new Set();
            countingReady = false;
            setNewCount(0);
            lastMenuMsg = null;
            refreshPinUI();
            applyWallpaper();
            restoreDraft(newRoom, first);
            queueScan();
        });
    }
    function checkRoom() {
        ensureComposer();
        ensureScrollBtn();
        var r = roomKey();
        if (r !== currentRoom) onRoomChange(r, false);
    }
    // Header title changes right after selectRoom() writes nova_last_room,
    // so this reacts immediately; the interval is a safety net.
    guard('room-observer', function () {
        var title = $('active-room-title');
        if (title) new MutationObserver(checkRoom).observe(title, { childList: true, characterData: true, subtree: true });
        new MutationObserver(checkRoom).observe(chatView, { attributes: true, attributeFilter: ['class'] });
    });
    setInterval(function () { guard('poll', checkRoom); }, 2500);

    // ---------------------------------------------------------------- init
    guard('init', function () {
        ensureComposer();
        onRoomChange(currentRoom, true);
        scanMessages();
    });

    // ================================================= 6. PROFILE + PRIVACY
    guard('profile-click', function () {
        var head = $('open-contact-info');
        var drawer = $('contact-info-drawer');
        if (head && drawer) {
            head.addEventListener('click', function () {
                if (roomKey() && roomKey() !== 'default') drawer.classList.add('is-open');
            });
        }
    });
    guard('privacy-blur', function () {
        var blur = document.createElement('div');
        blur.id = 'na-privacy-blur';
        blur.style.cssText = 'position:fixed;inset:0;z-index:99998;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;background:rgba(5,10,18,.92);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);color:#e2e8f0;';
        blur.innerHTML = '<div style="font-size:44px;">🔒</div><div style="font-weight:800;font-size:16px;">NovaHub</div><div style="font-size:12px;color:#94a3b8;">Chat is hidden</div>';
        document.body.appendChild(blur);
        function hideChat() { blur.style.display = 'flex'; }
        function showChat() {
            // If app PIN lock is on, demand PIN before showing chat again.
            if (lsGet('nova_app_lock_enabled') === 'true' && lsGet('nova_app_lock_pin')) {
                var lock = $('app-lock-screen');
                if (lock) lock.classList.add('is-open');
            }
            setTimeout(function () { blur.style.display = 'none'; }, 350);
        }
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden') hideChat(); else showChat();
        });
        window.addEventListener('pagehide', hideChat);
        window.addEventListener('blur', hideChat);
        window.addEventListener('focus', showChat);
    });
    // Keep wallpaper sync attached to the open room.
    setInterval(function () { guard('wall-sync', function () { syncWallpaper(roomKey()); }); }, 5000);

    // ================================================= 7. SCHEDULED MESSAGE
    guard('scheduled', function () {
        var sendBtn = $('btn-send-msg');
        var input = $('msg-input');
        if (!sendBtn || sendBtn.getAttribute('data-na-sched')) return;
        sendBtn.setAttribute('data-na-sched', '1');
        var btn = sendBtn; // long-press Send = Send later (no separate button)
        function loadSched() { try { return JSON.parse(lsGet('nova_scheduled') || '[]'); } catch (e) { return []; } }
        function saveSched(list) { lsSet('nova_scheduled', JSON.stringify(list)); }
        var pressTimer = null;
        var longPressed = false;
        function openSchedule() {
            var liveInput = $('msg-input');
            var text = liveInput ? liveInput.value.trim() : '';
            if (!text) { toast('✍️ Pehle message likho'); return; }
            var when = prompt('Message kab bhejna hai? Time likho, jaise 21:30 (raat 9:30)\nYa ghante likho, jaise 2h');
            if (!when) return;
            var at = 0;
            var m = when.trim().match(/^(\d{1,2}):(\d{2})$/);
            var h = when.trim().match(/^(\d+(?:\.\d+)?)\s*h$/i);
            if (m) {
                var d = new Date();
                d.setHours(Number(m[1]), Number(m[2]), 0, 0);
                if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
                at = d.getTime();
            } else if (h) at = Date.now() + Number(h[1]) * 3600000;
            else { toast('⚠️ Time samajh nahi aaya, 21:30 jaisa likho'); return; }
            var list = loadSched();
            list.push({ room: roomKey(), text: text, at: at });
            saveSched(list);
            if (liveInput) liveInput.value = '';
            toast('⏰ Message set: ' + new Date(at).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, day: 'numeric', month: 'short' }));
        }
        btn.addEventListener('touchstart', function () {
            longPressed = false;
            pressTimer = setTimeout(function () { longPressed = true; openSchedule(); }, 550);
        }, { passive: true });
        btn.addEventListener('touchend', function () { clearTimeout(pressTimer); }, { passive: true });
        btn.addEventListener('mousedown', function () {
            longPressed = false;
            pressTimer = setTimeout(function () { longPressed = true; openSchedule(); }, 550);
        });
        btn.addEventListener('mouseup', function () { clearTimeout(pressTimer); });
        btn.addEventListener('click', function (e) {
            if (longPressed) { e.stopImmediatePropagation(); e.preventDefault(); longPressed = false; }
        }, true);
        setInterval(function () {
            var list = loadSched();
            if (!list.length) return;
            var now = Date.now();
            var due = list.filter(function (x) { return x.at <= now; });
            if (!due.length) return;
            saveSched(list.filter(function (x) { return x.at > now; }));
            import('./chat-shared.js').then(function (mod) {
                due.forEach(function (item) {
                    var d = new Date();
                    mod.addDoc(mod.collection(mod.db, item.room), {
                        type: 'text', text: item.text, originalAuditText: item.text,
                        uid: localStorage.getItem('nova_uid') || '',
                        accountCode: localStorage.getItem('nova_account_code') || '',
                        name: localStorage.getItem('nova_username') || '',
                        shortTime: d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }),
                        dateLabel: d.toLocaleDateString('en-IN'),
                        sentAtStr: d.toLocaleString(), sentMs: Date.now(),
                        vanishTimer: 'off', timestamp: mod.serverTimestamp(),
                        seenStatus: false, manualUnseen: false,
                        reactions: {}, starredBy: [], deletedFor: [], isDeletedEveryone: false
                    }).catch(function () {});
                });
                toast('⏰ Scheduled message bhej diya');
            }).catch(function () {});
        }, 20000);
    });

    // ================================================= 8. UNIFIED LOOK
    // One rule: Theme = wallpaper + bubble together.
    // Wallpaper = background only. Bubble = bubble only (colour + design).
    guard('look', function () {
        var DESIGNS = {
            whatsapp: 'border-radius:18px 18px 4px 18px;',
            round: 'border-radius:22px;',
            square: 'border-radius:6px;',
            glass: 'border-radius:18px;box-shadow:0 4px 18px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.35);',
            outline: 'border-radius:16px;border:2px solid rgba(255,255,255,.65);'
        };
        function lookKey(room) { return 'nova_look_' + room; }
        function getLook(room) {
            try { return JSON.parse(lsGet(lookKey(room)) || '{}'); } catch (e) { return {}; }
        }
        function saveLook(room, look) { lsSet(lookKey(room), JSON.stringify(look)); }
        function bubbleStyleEl() {
            var el = $('nova-look-bubble-style');
            if (!el) { el = document.createElement('style'); el.id = 'nova-look-bubble-style'; document.head.appendChild(el); }
            return el;
        }
        function applyLook() {
            var room = roomKey();
            var look = getLook(room);
            // wallpaper part
            if (look.wallpaper) lsSet('nova_adv_wall_' + room, look.wallpaper);
            applyWallpaper();
            // bubble part
            var css = '';
            if (look.bubbleColor && look.bubbleColor !== 'default') {
                look.bubbleColor = look.bubbleColor.replace(/#f97316|#ea580c/gi, '#9a3412').replace(/#ec4899|#db2777/gi, '#9d174d');
                css += '#chat-view .msg-wrap.me .msg-bubble{background:' + look.bubbleColor + ' !important;color:#fff !important;}';
            }
            if (look.bubbleDesign && DESIGNS[look.bubbleDesign]) {
                css += '#chat-view .msg-wrap.me .msg-bubble{' + DESIGNS[look.bubbleDesign] + '}';
                css += '#chat-view .msg-wrap.other .msg-bubble{' + DESIGNS[look.bubbleDesign].replace('18px 18px 4px 18px', '18px 18px 18px 4px') + '}';
            }
            bubbleStyleEl().textContent = css;
        }
        function pushLook(room, look) {
            import('./chat-shared.js').then(function (mod) {
                return mod.setDoc(mod.doc(mod.db, 'novahub_all_rooms', room), {
                    wallpaper: look.wallpaper || 'default',
                    lookBubbleColor: look.bubbleColor || 'default',
                    lookBubbleDesign: look.bubbleDesign || 'whatsapp',
                    lookUpdatedAt: Date.now()
                }, { merge: true });
            }).catch(function () {});
        }
        window.NovaLook = {
            apply: applyLook,
            setWallpaper: function (id) {
                var room = roomKey();
                var look = getLook(room);
                look.wallpaper = id;
                saveLook(room, look);
                applyLook();
                pushLook(room, look);
            },
            setBubble: function (color, design) {
                var room = roomKey();
                var look = getLook(room);
                if (color) look.bubbleColor = color;
                if (design) look.bubbleDesign = design;
                saveLook(room, look);
                applyLook();
                pushLook(room, look);
            },
            setTheme: function (wallpaperId, bubbleColor) {
                var room = roomKey();
                var look = getLook(room);
                look.wallpaper = wallpaperId;
                look.bubbleColor = bubbleColor;
                saveLook(room, look);
                applyLook();
                pushLook(room, look);
            },
            fromCloud: function (room, d) {
                if (!d || (!d.wallpaper && !d.lookBubbleColor && !d.lookBubbleDesign)) return;
                var look = getLook(room);
                if (d.wallpaper) look.wallpaper = d.wallpaper;
                if (d.lookBubbleColor) look.bubbleColor = d.lookBubbleColor;
                if (d.lookBubbleDesign) look.bubbleDesign = d.lookBubbleDesign;
                saveLook(room, look);
                if (room === roomKey()) applyLook();
            }
        };
        applyLook();
        setInterval(function () { guard('look-room', applyLook); }, 3000);
    });

    // ================================================= 9. TYPING + WAVEFORM
    guard('typing-wave', function () {
        var style = document.createElement('style');
        style.textContent =
            '.na-typing{display:none;align-self:flex-start;background:#202c33;color:#e9edef;border-radius:16px 16px 16px 4px;padding:10px 14px;margin:2px 0;gap:4px;align-items:center;}' +
            'body.light-mode .na-typing{background:#fff;color:#111b21;box-shadow:0 1px 1px rgba(0,0,0,.13);}' +
            '.na-typing.show{display:inline-flex;}' +
            '.na-typing i{width:7px;height:7px;border-radius:50%;background:#8696a0;display:block;animation:naBounce 1.2s infinite;}' +
            '.na-typing i:nth-child(2){animation-delay:.15s}.na-typing i:nth-child(3){animation-delay:.3s}' +
            '@keyframes naBounce{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-5px);opacity:1}}' +
            '.na-wave{display:flex;align-items:center;gap:2px;height:30px;margin:2px 0;}' +
            '.na-wave i{width:3px;border-radius:2px;background:currentColor;opacity:.45;display:block;}' +
            '.na-wave.playing i{opacity:.95;}';
        document.head.appendChild(style);
        var typingEl = document.createElement('div');
        typingEl.className = 'na-typing';
        typingEl.innerHTML = '<i></i><i></i><i></i>';
        var lastTypingSent = 0;
        var typingRoom = '';
        var typingUnsub = null;
        function ensureTypingEl() {
            if (msgsBox && typingEl.parentElement !== msgsBox) msgsBox.appendChild(typingEl);
        }
        setInterval(function () {
            ensureTypingEl();
            var room = roomKey();
            if (!room || room === 'default' || room === typingRoom) return;
            typingRoom = room;
            import('./chat-shared.js').then(function (mod) {
                if (typingUnsub) typingUnsub();
                typingUnsub = mod.onSnapshot(mod.doc(mod.db, 'novahub_all_rooms', room), function (snap) {
                    var d = snap.exists() ? snap.data() : null;
                    var me = lsGet('nova_account_code') || '';
                    var show = d && d.typingBy && d.typingBy !== me && (Date.now() - (d.typingAt || 0) < 4000);
                    ensureTypingEl();
                    typingEl.classList.toggle('show', !!show);
                    if (show) msgsBox.scrollTop = msgsBox.scrollHeight;
                }, function () {});
            }).catch(function () {});
        }, 1500);
        document.addEventListener('input', function (e) {
            if (!e.target || e.target.id !== 'msg-input') return;
            var now = Date.now();
            if (now - lastTypingSent < 2500) return;
            lastTypingSent = now;
            var room = roomKey();
            if (!room || room === 'default') return;
            import('./chat-shared.js').then(function (mod) {
                return mod.setDoc(mod.doc(mod.db, 'novahub_all_rooms', room), {
                    typingBy: lsGet('nova_account_code') || '',
                    typingAt: Date.now()
                }, { merge: true });
            }).catch(function () {});
        });
        // Voice waveform bars next to every audio player
        setInterval(function () {
            guard('wave', function () {
                msgsBox.querySelectorAll('.msg-body audio').forEach(function (audio) {
                    if (audio.getAttribute('data-na-wave')) return;
                    audio.setAttribute('data-na-wave', '1');
                    var wave = document.createElement('div');
                    wave.className = 'na-wave';
                    var seed = (audio.src || '').length;
                    for (var i = 0; i < 28; i++) {
                        var bar = document.createElement('i');
                        var h = 6 + Math.abs(Math.sin(seed + i * 1.7)) * 20;
                        bar.style.height = h + 'px';
                        wave.appendChild(bar);
                    }
                    audio.parentNode.insertBefore(wave, audio);
                    audio.addEventListener('play', function () { wave.classList.add('playing'); });
                    audio.addEventListener('pause', function () { wave.classList.remove('playing'); });
                    audio.addEventListener('ended', function () { wave.classList.remove('playing'); });
                });
            });
        }, 2000);
        window.addEventListener('offline', function () { toast('📴 Offline — message queue mein hai'); });
        window.addEventListener('online', function () { toast('✅ Online — queued message bhej diye'); });
    });

    // ================================================= 10. CLEAR DELETED
    guard('clear-deleted', function () {
        var drawer = $('contact-info-drawer');
        if (!drawer || $('di-clear-deleted')) return;
        var row = document.createElement('div');
        row.id = 'di-clear-deleted';
        row.className = 'info-item';
        row.innerHTML = '<div class="info-item-left"><span class="material-icons" style="color:#ef4444;">cleaning_services</span><span>Clear Deleted Messages</span></div><div class="info-item-right"><span>All</span><span class="material-icons">chevron_right</span></div>';
        row.addEventListener('click', function (e) {
            e.stopPropagation();
            if (!confirm('Saare "This message was deleted" wale ek saath saaf kar dein?')) return;
            var room = roomKey();
            import('./chat-shared.js').then(function (mod) {
                return mod.getDocs(mod.collection(mod.db, room)).then(function (snap) {
                    var ops = [];
                    snap.forEach(function (d) {
                        if (d.data().isDeletedEveryone) ops.push(mod.deleteDoc(mod.doc(mod.db, room, d.id)));
                    });
                    return Promise.all(ops).then(function () { return ops.length; });
                });
            }).then(function (n) {
                toast(n ? ('🧹 ' + n + ' deleted message saaf ho gaye') : 'Koi deleted message nahi hai');
            }).catch(function () { toast('⚠️ Saaf nahi ho paya, dobara try karo'); });
        });
        var anchor = drawer.querySelector('.info-group');
        if (anchor) anchor.appendChild(row); else drawer.appendChild(row);
    });
})();