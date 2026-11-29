// ============================================================================
// NOVAMESSENGER MODULE 3: PUSH, PRESENCE, LIVE LOCATION, SMART CLEAR & UI
// ============================================================================
import {
    app, db, FCM_VAPID_KEY, PUSH_RELAY_URL, state, hooks, $, bindClick,
    escapeHtml, openLayer, closeLayer, postToGame, showQuickToast, playAlertBeep,
    isRoomMuted, getRoomMeta, isChatActivelyVisible, getDateGroupLabel,
    getShortTime, formatLastSeen,
    doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, deleteField,
    onSnapshot, collection, addDoc, query, orderBy, limitToLast, serverTimestamp
} from "./chat-shared.js";

let unsubscribePresence = null;
let presenceRefreshTimer = null;
let lastPresStatus = "";
let lastPresMs = 0;
let selectedLiveHours = 1;

function isGlobalNotifOn() {
    if (localStorage.getItem('nova_stealth_notif') === 'false') return false;
    return state.stealthNotifEnabled !== false;
}

function isChatMutedStrict(roomId) {
    if (!roomId) return false;
    if (isRoomMuted(roomId)) return true;
    try {
        const localMuted = JSON.parse(localStorage.getItem('nova_muted_rooms') || '[]');
        if (Array.isArray(localMuted) && localMuted.includes(roomId)) return true;
    } catch (e) {}
    return false;
}

// ============================================================================
// 0. ANDROID FULL-SCREEN APK VIEWPORT FIX
// ============================================================================
function applyAndroidApkViewportFix() {
    if (!document.getElementById('nova-apk-viewport-fix')) {
        const st = document.createElement('style');
        st.id = 'nova-apk-viewport-fix';
        st.textContent = `
            html, body {
                height: 100% !important;
                height: 100dvh !important;
                max-height: 100dvh !important;
                overflow: hidden !important;
            }
            #chat-view.open {
                height: 100% !important;
                height: 100dvh !important;
                max-height: 100dvh !important;
                display: flex !important;
                flex-direction: column !important;
                box-sizing: border-box !important;
                padding-bottom: env(safe-area-inset-bottom, 0px) !important;
            }
            #chat-view.open #msgs-container {
                flex: 1 1 auto !important;
                min-height: 0 !important;
                overflow-y: auto !important;
            }
        `;
        document.head.appendChild(st);
    }
    const inp = $('msg-input');
    if (inp && inp.parentElement) {
        inp.parentElement.style.flexShrink = '0';
        inp.parentElement.style.paddingBottom = 'max(10px, env(safe-area-inset-bottom, 10px))';
    }
}
applyAndroidApkViewportFix();

// ============================================================================
// 1. FCM STEALTH PUSH & STRICT MUTE / LOGOUT CLEANUP
// ============================================================================
export async function clearStealthFCMOnLogout(accountCode) {
    if (!accountCode) return;
    try {
        await updateDoc(doc(db, "novahub_accounts", accountCode), {
            fcmToken: deleteField()
        }).catch(() => {});
    } catch (e) {}
}

export async function initStealthFCM() {
    if (!state.myAccountCode || !isGlobalNotifOn() || !("Notification" in window) || !("serviceWorker" in navigator)) return;
    try {
        if (Notification.permission === "default") {
            await Notification.requestPermission().catch(() => {});
        }
        if (Notification.permission !== "granted") return;

        const reg = await navigator.serviceWorker.register("firebase-messaging-sw.js");
        if (!FCM_VAPID_KEY) return;

        const fcmMod = await import("https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging.js");
        const supported = await fcmMod.isSupported();
        if (!supported) return;

        const messaging = fcmMod.getMessaging(app);
        const token = await fcmMod.getToken(messaging, {
            vapidKey: FCM_VAPID_KEY,
            serviceWorkerRegistration: reg
        });
        if (token && state.myAccountCode && isGlobalNotifOn()) {
            await setDoc(doc(db, "novahub_accounts", state.myAccountCode), {
                fcmToken: token,
                fcmUpdatedAt: Date.now()
            }, { merge: true }).catch(() => {});
        }
        fcmMod.onMessage(messaging, () => {
            if (!state.myAccountCode || !isGlobalNotifOn()) return;
            if (!isChatActivelyVisible()) triggerStealthAlert("text", state.currentRoom);
        });
    } catch (e) {}
}

export async function sendStealthPushToPeer(roomId, kind = "text") {
    if (!PUSH_RELAY_URL || !roomId) return;
    const meta = getRoomMeta(roomId);
    if (!meta || !meta.peerCode) return;
    try {
        const peerSnap = await getDoc(doc(db, "novahub_accounts", meta.peerCode));
        if (!peerSnap.exists()) return;
        const peerData = peerSnap.data();
        if (peerData.notifEnabled === false) return;
        if (Array.isArray(peerData.mutedRooms) && peerData.mutedRooms.includes(roomId)) return;
        const token = peerData.fcmToken || "";
        if (!token) return;

        let body = "New high score challenge! Game khelo **";
        if (kind === "media") body = "Daily spin reward ready! Game khelo ₹₹";
        else if (kind === "call") body = "Multiplayer lobby active! Join now ⭐️⭐️";

        fetch(PUSH_RELAY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ toToken: token, title: "🎮 NovaHub Arcade", body })
        }).catch(() => {});
    } catch (e) {}
}

export async function triggerStealthAlert(type, roomId = state.currentRoom) {
    if (!state.myAccountCode) return;
    if (!isGlobalNotifOn()) return;
    if (isChatMutedStrict(roomId)) return;
    if (type !== 'call' && roomId === state.currentRoom && isChatActivelyVisible()) return;

    if (state.vibrationEnabled && type !== 'call') {
        if ("vibrate" in navigator) { try { navigator.vibrate([150, 70, 150]); } catch (e) {} }
        playAlertBeep();
    }
    let txt = "New high score challenge! Game khelo **";
    if (type === "media") txt = "Daily spin reward ready! Game khelo ₹₹";
    else if (type === "call") txt = "Multiplayer lobby active! Join now ⭐️⭐️";

    if (state.isWidgetMode && !state.isWidgetOpen) {
        if (type === 'call') postToGame({ type: 'NOVA_CALL_INCOMING', toastText: txt });
        else postToGame({ type: 'NOVA_UNREAD', toastText: txt });
    }
    showQuickToast(txt);

    if ("Notification" in window && Notification.permission === "granted" && !isChatActivelyVisible()) {
        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.ready;
                if (reg && reg.showNotification) {
                    await reg.showNotification("🎮 NovaHub Arcade", {
                        body: txt,
                        icon: "https://cdn-icons-png.flaticon.com/512/808/808439.png",
                        vibrate: [180, 80, 180],
                        tag: "novahub-" + Date.now()
                    });
                    return;
                }
            }
            new Notification("🎮 NovaHub Arcade", { body: txt });
        } catch (e) {}
    }
}

hooks.sendStealthPushToPeer = sendStealthPushToPeer;
hooks.triggerStealthAlert = triggerStealthAlert;

// ============================================================================
// 2. ONLINE / TYPING / RECORDING / LAST SEEN PRESENCE
// ============================================================================
export async function updatePresence(statusStr = "online", force = false) {
    if (!state.currentRoom || !state.myUid) return;
    const nowMs = Date.now();
    if (!force && statusStr === lastPresStatus && (nowMs - lastPresMs) < 15000) return;
    lastPresStatus = statusStr;
    lastPresMs = nowMs;
    const timeStr = new Date(nowMs).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
    try {
        await setDoc(doc(db, "novahub_all_rooms", state.currentRoom), {
            roomId: state.currentRoom,
            pinCode: state.currentRoom,
            lastActive: new Date().toLocaleString(),
            [`presence_${state.myUid}`]: {
                accountCode: state.myAccountCode,
                name: state.myName,
                status: statusStr,
                time: timeStr,
                updated: nowMs
            }
        }, { merge: true });
    } catch (e) {}
}

setInterval(() => { if (isChatActivelyVisible()) updatePresence("online", true); }, 25000);
window.addEventListener('pagehide', () => updatePresence("offline", true));

export function detachPresenceListener() {
    if (unsubscribePresence) { unsubscribePresence(); unsubscribePresence = null; }
    if (presenceRefreshTimer) { clearInterval(presenceRefreshTimer); presenceRefreshTimer = null; }
}

export function listenToPresence(roomId) {
    detachPresenceListener();
    let latestPeer = null;

    const paintPresence = () => {
        const statusEl = $('active-room-status');
        if (!statusEl) return;
        if (!latestPeer) { statusEl.innerText = `Tap name for Info & Clear Chat`; return; }
        const recent = (Date.now() - (latestPeer.updated || 0)) < 50000;
        if (recent && (latestPeer.status === "typing..." || latestPeer.status === "recording audio...")) {
            statusEl.innerText = `✍️ ${latestPeer.name} is ${latestPeer.status}`;
        } else if (recent && latestPeer.status === "online") {
            statusEl.innerText = `🟢 Active now`;
        } else {
            statusEl.innerText = formatLastSeen(latestPeer.updated) || `Last active at ${latestPeer.time}`;
        }
    };

    unsubscribePresence = onSnapshot(doc(db, "novahub_all_rooms", roomId), (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        latestPeer = null;
        for (let k in data) {
            if (!k.startsWith('presence_')) continue;
            if (k === `presence_${state.myUid}` || k === `presence_user_${state.myAccountCode}`) continue;
            const p = data[k];
            if (!p || (p.accountCode && String(p.accountCode) === String(state.myAccountCode))) continue;
            if (!latestPeer || (p.updated || 0) > (latestPeer.updated || 0)) latestPeer = p;
        }
        paintPresence();
    });

    presenceRefreshTimer = setInterval(paintPresence, 15000);
}

// ============================================================================
// 3. CROSS-DEVICE LIVE LOCATION
// ============================================================================
export function refreshLiveBanner() {
    const liveBanner = $('active-live-banner');
    if (liveBanner) liveBanner.style.display = 'none';

    const locBtn = $('btn-share-location');
    if (!locBtn) return;

    const isLive = !!state.activeLiveSessions[state.currentRoom];
    locBtn.style.color = isLive ? '#10b981' : '#ef4444';
    locBtn.style.filter = isLive ? 'drop-shadow(0 0 6px rgba(16,185,129,0.8))' : 'none';
    locBtn.title = isLive ? 'Live Location Active' : 'Share Location';
}

export async function saveLiveShareCloud(roomId, shareObj) {
    if (!state.myAccountCode || !roomId) return;
    try {
        await setDoc(doc(db, "novahub_accounts", state.myAccountCode), {
            activeLiveShares: { [roomId]: shareObj }
        }, { merge: true });
    } catch (e) {}
}

export function clearLocalLiveWatcher(roomId) {
    const sess = state.activeLiveSessions[roomId];
    if (!sess) return;
    if (sess.watchId !== null) navigator.geolocation.clearWatch(sess.watchId);
    if (sess.expireTimer) clearTimeout(sess.expireTimer);
    delete state.activeLiveSessions[roomId];
    refreshLiveBanner();
}

export function attachLiveLocationWatcher(targetRoom, msgId, expiresAt, durLabel) {
    if (!navigator.geolocation || !targetRoom || !msgId) return;
    if (state.activeLiveSessions[targetRoom] && state.activeLiveSessions[targetRoom].msgId === msgId) return;
    if (state.activeLiveSessions[targetRoom]) clearLocalLiveWatcher(targetRoom);

    const pushCoords = async (p) => {
        if (!state.activeLiveSessions[targetRoom] || state.activeLiveSessions[targetRoom].msgId !== msgId) return;
        if (expiresAt > 0 && Date.now() >= expiresAt) { stopLiveLocation(targetRoom, msgId); return; }
        const nLat = p.coords.latitude.toFixed(6);
        const nLng = p.coords.longitude.toFixed(6);
        const nUrl = `https://www.google.com/maps?q=${nLat},${nLng}`;
        const updStr = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
        try {
            await updateDoc(doc(db, targetRoom, msgId), {
                lat: nLat, lng: nLng, mapUrl: nUrl, isLiveActive: true, lastUpdatedStr: updStr,
                originalAuditText: `🛰️ Live Location (${durLabel}): ${nUrl}`
            });
        } catch (e) {}
    };

    const session = { msgId, watchId: null, expireTimer: null, label: durLabel, lastUpdateMs: 0 };
    state.activeLiveSessions[targetRoom] = session;

    navigator.geolocation.getCurrentPosition(
        p => { session.lastUpdateMs = Date.now(); pushCoords(p); },
        () => {},
        { enableHighAccuracy: true, timeout: 15000 }
    );
    session.watchId = navigator.geolocation.watchPosition(p => {
        if (Date.now() - session.lastUpdateMs < 8000) return;
        session.lastUpdateMs = Date.now();
        pushCoords(p);
    }, () => {}, { enableHighAccuracy: true, maximumAge: 6000, timeout: 15000 });

    if (expiresAt > 0) {
        const rem = expiresAt - Date.now();
        if (rem <= 0) { stopLiveLocation(targetRoom, msgId); return; }
        session.expireTimer = setTimeout(() => stopLiveLocation(targetRoom, msgId), rem);
    }
    refreshLiveBanner();
}

export async function stopLiveLocation(roomId, msgId) {
    clearLocalLiveWatcher(roomId);
    await saveLiveShareCloud(roomId, null);
    if (roomId && msgId) {
        const endStr = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
        try { await updateDoc(doc(db, roomId, msgId), { isLiveActive: false, lastUpdatedStr: endStr }); } catch (e) {}
    }
    refreshLiveBanner();
}
window.stopLiveLocation = stopLiveLocation;

export function stopAllLiveSessions() {
    Object.keys(state.activeLiveSessions).forEach(rId => clearLocalLiveWatcher(rId));
}

export function initLocationControls() {
    refreshLiveBanner();
    const locModal = $('location-modal');

    bindClick('btn-share-location', () => {
        if (!state.currentRoom) return showQuickToast("Please select a friend first!");
        if (!navigator.geolocation) return showQuickToast("Location not supported on this browser.");
        openLayer(locModal);
    });
    bindClick('btn-close-loc-modal', () => closeLayer(locModal));
    if (locModal) locModal.addEventListener('click', e => { if (e.target === locModal) closeLayer(locModal); });

    bindClick('btn-banner-stop-live', () => {
        const sess = state.activeLiveSessions[state.currentRoom];
        if (sess) stopLiveLocation(state.currentRoom, sess.msgId);
    });

    document.querySelectorAll('.dur-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.dur-chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            selectedLiveHours = Number(chip.getAttribute('data-hours'));
        });
    });

    bindClick('btn-send-current-loc', () => {
        closeLayer(locModal);
        const targetRoom = state.currentRoom;
        const inp = $('msg-input');
        const prevPh = inp ? inp.placeholder : '';
        if (inp) inp.placeholder = "📍 Fetching GPS...";

        navigator.geolocation.getCurrentPosition(async (pos) => {
            if (inp) inp.placeholder = prevPh;
            const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
            const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
            const now = new Date(), meta = getRoomMeta(targetRoom);
            await addDoc(collection(db, targetRoom), {
                type: "location", lat, lng, mapUrl, text: `📍 Current Location (${lat}, ${lng})`,
                originalAuditText: `📍 Current Location: ${mapUrl}`,
                uid: state.myUid, accountCode: state.myAccountCode, name: state.myName,
                shortTime: getShortTime(now), dateLabel: getDateGroupLabel(now), sentAtStr: now.toLocaleString(),
                sentMs: Date.now(), vanishTimer: meta.timer || "off",
                timestamp: serverTimestamp(), replyTo: state.replyTarget || null, seenStatus: false, manualUnseen: false,
                reactions: {}, starredBy: [], deletedFor: [], isDeletedEveryone: false
            });
            state.replyTarget = null;
            if ($('reply-bar')) $('reply-bar').style.display = 'none';
            sendStealthPushToPeer(targetRoom, "media");
        }, () => {
            if (inp) inp.placeholder = prevPh;
            showQuickToast("⚠️ GPS off or Location permission denied!");
        }, { enableHighAccuracy: true, timeout: 12000 });
    });

    bindClick('btn-start-live-loc', () => {
        closeLayer(locModal);
        const targetRoom = state.currentRoom, hours = selectedLiveHours;
        const inp = $('msg-input');
        const prevPh = inp ? inp.placeholder : '';
        if (inp) inp.placeholder = "🛰️ Starting Live GPS...";

        navigator.geolocation.getCurrentPosition(async (pos) => {
            if (inp) inp.placeholder = prevPh;
            if (state.activeLiveSessions[targetRoom]) {
                await stopLiveLocation(targetRoom, state.activeLiveSessions[targetRoom].msgId);
            }
            const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
            const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
            const now = new Date(), meta = getRoomMeta(targetRoom);
            const expiresAt = hours > 0 ? (Date.now() + hours * 3600000) : 0;
            const endStr = hours > 0 ? getShortTime(new Date(expiresAt)) : "";
            const durLabel = hours === 0
                ? "Until turned off"
                : (hours === 1 ? `1 hr (until ${endStr})` : `${hours} hrs (until ${endStr})`);

            const docRef = await addDoc(collection(db, targetRoom), {
                type: "live_location", isLiveActive: true, liveDurationHours: hours, liveDurationLabel: durLabel,
                liveExpiresAt: expiresAt, lastUpdatedStr: getShortTime(now), lat, lng, mapUrl,
                text: `🛰️ Live Location (${durLabel})`, originalAuditText: `🛰️ Live Location (${durLabel}): ${mapUrl}`,
                uid: state.myUid, accountCode: state.myAccountCode, name: state.myName,
                shortTime: getShortTime(now), dateLabel: getDateGroupLabel(now), sentAtStr: now.toLocaleString(),
                sentMs: Date.now(), vanishTimer: meta.timer || "off",
                timestamp: serverTimestamp(), replyTo: state.replyTarget || null, seenStatus: false, manualUnseen: false,
                reactions: {}, starredBy: [], deletedFor: [], isDeletedEveryone: false
            });
            state.replyTarget = null;
            if ($('reply-bar')) $('reply-bar').style.display = 'none';

            await saveLiveShareCloud(targetRoom, { msgId: docRef.id, expiresAt, label: durLabel });
            attachLiveLocationWatcher(targetRoom, docRef.id, expiresAt, durLabel);
            sendStealthPushToPeer(targetRoom, "media");
        }, () => {
            if (inp) inp.placeholder = prevPh;
            showQuickToast("⚠️ GPS off or Location permission denied!");
        }, { enableHighAccuracy: true, timeout: 12000 });
    });
}

// ============================================================================
// 4. STORIES REMOVED (ZERO FIRESTORE READS)
// ============================================================================
export async function loadStories() {
    const feed = $('stories-feed');
    if (feed) {
        feed.innerHTML = `<div class="empty-inbox">Stories turned off to save database reads.</div>`;
    }
}

export function initStoryControls() {
    bindClick('btn-add-status', () => {
        showQuickToast("Stories disabled to save quota");
    });
}

// ============================================================================
// 5. SCHEME 2: 4-DIGIT MOBILE KEYPAD + BIG RETURN + DRAGGABLE PANIC EXIT
// ============================================================================
function exitToArcadeNow() {
    if (state.isWidgetMode) {
        postToGame({ type: 'NOVA_CLOSE_WIDGET' });
    } else {
        window.location.href = 'index.html';
    }
}

function initScheme2KeypadAndPanic() {
    if (!document.getElementById('nova-scheme2-styles')) {
        const st = document.createElement('style');
        st.id = 'nova-scheme2-styles';
        st.textContent = `
            #auth-screen a[href*="index"], #auth-screen .return-btn, #btn-return-arcade-big {
                display: flex !important; align-items: center; justify-content: center; gap: 8px;
                width: 100%; padding: 13px 16px !important; margin-top: 14px !important;
                background: rgba(255,255,255,0.08) !important;
                border: 1px solid rgba(255,255,255,0.18) !important;
                border-radius: 12px !important; color: #e2e8f0 !important;
                font-size: 14px !important; font-weight: 700 !important;
                text-decoration: none !important; cursor: pointer; box-sizing: border-box;
            }
            #auth-screen a[href*="index"]:active, #btn-return-arcade-big:active {
                background: rgba(255,255,255,0.16) !important;
            }
            #nova-keypad-wrap { width: 100%; max-width: 280px; margin: 12px auto 0; text-align: center; }
            .kp-dots { display: flex; justify-content: center; gap: 14px; margin: 14px 0 18px; }
            .kp-dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #38bdf8; background: transparent; transition: all 0.15s; }
            .kp-dot.filled { background: #10b981; border-color: #10b981; transform: scale(1.15); }
            .kp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
            .kp-key {
                height: 54px; border-radius: 14px; border: 1px solid rgba(255,255,255,0.12);
                background: rgba(255,255,255,0.07); color: #f8fafc; font-size: 21px; font-weight: 700;
                cursor: pointer; display: flex; align-items: center; justify-content: center;
                user-select: none; -webkit-tap-highlight-color: transparent;
            }
            .kp-key:active { background: rgba(16,185,129,0.3); transform: scale(0.95); }
            .kp-key.kp-fn { font-size: 15px; color: #94a3b8; }

            #nova-top-arcade-exit {
                position: fixed; bottom: 86px; right: 14px; z-index: 9995;
                background: rgba(15,23,42,0.88); border: 1.5px solid rgba(239,68,68,0.65);
                color: #fca5a5; border-radius: 999px; padding: 7px 12px;
                font-size: 12px; font-weight: 700; cursor: grab;
                display: flex; align-items: center; gap: 5px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.45);
                touch-action: none; user-select: none; -webkit-user-select: none;
            }
            #nova-top-arcade-exit:active { background: rgba(239,68,68,0.35); cursor: grabbing; }
        `;
        document.head.appendChild(st);
    }

    const lockInp = $('lock-pin-input');
    const unlockBtn = $('btn-unlock-app');
    if (lockInp && unlockBtn && !document.getElementById('nova-keypad-wrap')) {
        lockInp.style.display = 'none';
        unlockBtn.style.display = 'none';

        const wrap = document.createElement('div');
        wrap.id = 'nova-keypad-wrap';
        wrap.innerHTML = `
            <div class="kp-dots" id="kp-dots">
                <span class="kp-dot"></span><span class="kp-dot"></span>
                <span class="kp-dot"></span><span class="kp-dot"></span>
            </div>
            <div class="kp-grid">
                ${['1','2','3','4','5','6','7','8','9','🎮','0','⌫'].map(k =>
                    `<button type="button" class="kp-key ${k === '🎮' || k === '⌫' ? 'kp-fn' : ''}" data-k="${k}">${k}</button>`
                ).join('')}
            </div>
            <button type="button" id="btn-return-arcade-big">🎮 Return to Arcade Games</button>
        `;
        lockInp.parentElement.insertBefore(wrap, unlockBtn);

        let pinBuf = '';
        const dots = wrap.querySelectorAll('.kp-dot');
        const paintDots = () => dots.forEach((d, i) => d.classList.toggle('filled', i < pinBuf.length));

        wrap.querySelectorAll('.kp-key').forEach(btn => {
            btn.addEventListener('click', () => {
                const k = btn.getAttribute('data-k');
                if (k === '🎮') { pinBuf = ''; paintDots(); exitToArcadeNow(); return; }
                if (k === '⌫') { pinBuf = pinBuf.slice(0, -1); paintDots(); return; }
                if (pinBuf.length >= 4) return;
                pinBuf += k;
                paintDots();
                if (pinBuf.length === 4) {
                    lockInp.value = pinBuf;
                    setTimeout(() => {
                        unlockBtn.click();
                        pinBuf = '';
                        paintDots();
                    }, 120);
                }
            });
        });
        bindClick('btn-return-arcade-big', exitToArcadeNow);
    }

    if (!document.getElementById('nova-top-arcade-exit')) {
        const exitBtn = document.createElement('button');
        exitBtn.id = 'nova-top-arcade-exit';
        exitBtn.type = 'button';
        exitBtn.innerHTML = '🎮 Exit';
        document.body.appendChild(exitBtn);

        try {
            const saved = JSON.parse(localStorage.getItem('nova_exit_btn_pos') || 'null');
            if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
                exitBtn.style.left = Math.min(Math.max(8, saved.x), window.innerWidth - 78) + 'px';
                exitBtn.style.top = Math.min(Math.max(8, saved.y), window.innerHeight - 44) + 'px';
                exitBtn.style.right = 'auto';
                exitBtn.style.bottom = 'auto';
            }
        } catch (e) {}

        let startX = 0, startY = 0, origX = 0, origY = 0, isDragging = false, moved = false;

        const onStart = (cx, cy) => {
            const rect = exitBtn.getBoundingClientRect();
            startX = cx; startY = cy;
            origX = rect.left; origY = rect.top;
            isDragging = true; moved = false;
        };
        const onMove = (cx, cy) => {
            if (!isDragging) return;
            const dx = cx - startX, dy = cy - startY;
            if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
            if (!moved) return;
            const maxX = window.innerWidth - exitBtn.offsetWidth - 6;
            const maxY = window.innerHeight - exitBtn.offsetHeight - 6;
            const nx = Math.min(Math.max(6, origX + dx), maxX);
            const ny = Math.min(Math.max(6, origY + dy), maxY);
            exitBtn.style.left = nx + 'px';
            exitBtn.style.top = ny + 'px';
            exitBtn.style.right = 'auto';
            exitBtn.style.bottom = 'auto';
        };
        const onEnd = () => {
            if (!isDragging) return;
            isDragging = false;
            if (moved) {
                const r = exitBtn.getBoundingClientRect();
                localStorage.setItem('nova_exit_btn_pos', JSON.stringify({ x: r.left, y: r.top }));
            } else {
                exitToArcadeNow();
            }
        };

        exitBtn.addEventListener('touchstart', (e) => {
            const t = e.touches[0];
            onStart(t.clientX, t.clientY);
        }, { passive: true });
        exitBtn.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            const t = e.touches[0];
            onMove(t.clientX, t.clientY);
            if (moved) e.preventDefault();
        }, { passive: false });
        exitBtn.addEventListener('touchend', onEnd);

        exitBtn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            onStart(e.clientX, e.clientY);
        });
        window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
        window.addEventListener('mouseup', onEnd);
    }

    let lastShakeMs = 0;
    let shakeAttached = false;

    function startShakeListener() {
        if (shakeAttached) return;
        shakeAttached = true;
        window.addEventListener('devicemotion', (e) => {
            const acc = e.accelerationIncludingGravity;
            if (!acc) return;
            const force = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
            if (force > 34 && (Date.now() - lastShakeMs) > 1500) {
                lastShakeMs = Date.now();
                exitToArcadeNow();
            }
        });
    }

    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const askIosMotion = async () => {
            try {
                const res = await DeviceMotionEvent.requestPermission();
                if (res === 'granted') {
                    startShakeListener();
                    showQuickToast('📱 Shake-to-Exit Enabled!');
                }
            } catch (e) {}
        };
        document.addEventListener('click', askIosMotion, { once: true });
    } else {
        startShakeListener();
    }
}
initScheme2KeypadAndPanic();

// ============================================================================
// 6. SLEEP GUARD (INACTIVITY AUTO-EXIT TIMER - 100% ENGLISH UI)
// ============================================================================
function initSleepGuard() {
    let sgEnabled = localStorage.getItem('nova_sg_enabled') !== 'false';
    let sgMinutes = Math.max(1, parseInt(localStorage.getItem('nova_sg_minutes') || '2', 10) || 2);
    let sgTimer = null;

    if (!document.getElementById('nova-sg-styles')) {
        const st = document.createElement('style');
        st.id = 'nova-sg-styles';
        st.textContent = `
            #btn-sleep-guard-top {
                display: inline-flex; align-items: center; gap: 4px;
                padding: 5px 9px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.16);
                background: rgba(16,185,129,0.16); color: #34d399;
                font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 4px;
            }
            #btn-sleep-guard-top.sg-off { background: rgba(255,255,255,0.06); color: #94a3b8; }
            #sleep-guard-modal {
                position: fixed; inset: 0; background: rgba(0,0,0,0.75);
                backdrop-filter: blur(3px); z-index: 9996; display: none;
                align-items: center; justify-content: center; padding: 16px;
            }
            #sleep-guard-modal.is-open { display: flex; }
            .sg-card {
                width: 100%; max-width: 340px; background: #0f172a;
                border: 1px solid rgba(255,255,255,0.14); border-radius: 18px;
                padding: 18px; color: #f8fafc; box-shadow: 0 20px 50px rgba(0,0,0,0.65);
            }
            body.light-mode .sg-card { background: #ffffff; color: #0f172a; border-color: rgba(15,23,42,0.14); }
            .sg-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
            .sg-title { font-size: 15px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
            .sg-close { width: 28px; height: 28px; border-radius: 999px; border: none; background: rgba(255,255,255,0.1); color: inherit; font-size: 18px; cursor: pointer; }
            .sg-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.05); margin-bottom: 12px; }
            .sg-chips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
            .sg-chip {
                padding: 8px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.15);
                background: rgba(255,255,255,0.05); color: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
            }
            .sg-chip.active { background: #10b981; color: #052e16; border-color: #10b981; }
            .sg-input {
                width: 100%; padding: 10px 12px; border-radius: 10px; box-sizing: border-box;
                border: 1px solid rgba(255,255,255,0.18); background: rgba(0,0,0,0.25);
                color: inherit; font-size: 14px; font-weight: 600; outline: none; margin-bottom: 12px;
            }
            .sg-save-btn {
                width: 100%; padding: 11px; border-radius: 12px; border: none;
                background: #10b981; color: #052e16; font-size: 13.5px; font-weight: 800; cursor: pointer;
            }
        `;
        document.head.appendChild(st);
    }

    const lockBtn = $('btn-app-lock-toggle');
    let sgBtn = document.getElementById('btn-sleep-guard-top');
    if (!sgBtn && lockBtn && lockBtn.parentElement) {
        sgBtn = document.createElement('button');
        sgBtn.id = 'btn-sleep-guard-top';
        sgBtn.type = 'button';
        sgBtn.title = 'Sleep Guard Settings';
        lockBtn.parentElement.insertBefore(sgBtn, lockBtn);
    }

    if (!document.getElementById('sleep-guard-modal')) {
        const modal = document.createElement('div');
        modal.id = 'sleep-guard-modal';
        modal.innerHTML = `
            <div class="sg-card">
                <div class="sg-head">
                    <div class="sg-title">🌙 Sleep Guard</div>
                    <button type="button" class="sg-close" id="sg-close-btn">×</button>
                </div>
                <p style="font-size:12px; color:#94a3b8; margin:0 0 12px;">
                    Auto-exit to Arcade Games when inactive.
                </p>
                <div class="sg-row">
                    <span style="font-size:13.5px; font-weight:600;">Enable Sleep Guard</span>
                    <input type="checkbox" id="sg-toggle-sw" style="width:18px; height:18px; accent-color:#10b981; cursor:pointer;">
                </div>
                <div style="font-size:11.5px; color:#94a3b8; margin-bottom:6px; font-weight:600;">Quick Presets</div>
                <div class="sg-chips">
                    <button type="button" class="sg-chip" data-min="2">2 min</button>
                    <button type="button" class="sg-chip" data-min="5">5 min</button>
                    <button type="button" class="sg-chip" data-min="10">10 min</button>
                </div>
                <div style="font-size:11.5px; color:#94a3b8; margin-bottom:6px; font-weight:600;">Custom Minutes</div>
                <input type="number" id="sg-custom-min" min="1" max="120" class="sg-input" placeholder="Enter minutes (e.g. 3)" />
                <button type="button" class="sg-save-btn" id="sg-save-btn">Save Settings</button>
            </div>
        `;
        document.body.appendChild(modal);
    }

    const modal = $('sleep-guard-modal');
    const sw = $('sg-toggle-sw');
    const customInp = $('sg-custom-min');
    const chips = modal ? modal.querySelectorAll('.sg-chip') : [];

    function updateBadgeUI() {
        if (!sgBtn) return;
        sgBtn.innerText = sgEnabled ? `🌙 ${sgMinutes}m` : '🌙 Off';
        sgBtn.classList.toggle('sg-off', !sgEnabled);
    }

    function syncModalUI() {
        if (sw) sw.checked = sgEnabled;
        if (customInp) customInp.value = sgMinutes;
        chips.forEach(c => c.classList.toggle('active', Number(c.getAttribute('data-min')) === sgMinutes));
    }

    function resetSleepTimer() {
        clearTimeout(sgTimer);
        if (!sgEnabled || !state.myAccountCode) return;
        sgTimer = setTimeout(() => {
            updatePresence("offline", true);
            exitToArcadeNow();
        }, sgMinutes * 60 * 1000);
    }

    if (sgBtn) {
        sgBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            syncModalUI();
            openLayer(modal);
        });
    }
    bindClick('sg-close-btn', () => closeLayer(modal));
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeLayer(modal); });

    chips.forEach(c => {
        c.addEventListener('click', () => {
            const m = Number(c.getAttribute('data-min'));
            if (customInp) customInp.value = m;
            chips.forEach(x => x.classList.toggle('active', x === c));
        });
    });

    bindClick('sg-save-btn', () => {
        const val = parseInt(customInp?.value || '2', 10);
        sgEnabled = !!(sw && sw.checked);
        sgMinutes = (isNaN(val) || val < 1) ? 2 : Math.min(val, 120);
        localStorage.setItem('nova_sg_enabled', String(sgEnabled));
        localStorage.setItem('nova_sg_minutes', String(sgMinutes));
        updateBadgeUI();
        resetSleepTimer();
        closeLayer(modal);
        showQuickToast(sgEnabled ? `🌙 Sleep Guard ON (${sgMinutes} min)` : '🌙 Sleep Guard OFF');
    });

    ['touchstart', 'click', 'keydown', 'scroll', 'input'].forEach(evt => {
        window.addEventListener(evt, resetSleepTimer, { passive: true });
    });

    updateBadgeUI();
    resetSleepTimer();
}
initSleepGuard();

// ============================================================================
// 7. SMART CLEAR CHAT (USES IN-MEMORY CACHE FIRST - ZERO EXTRA READS!)
// ============================================================================
function initSmartClearChat() {
    const clearModal = $('clear-chat-modal');
    if (!clearModal || document.getElementById('nova-smart-clear-card')) return;

    if (!document.getElementById('nova-smart-clear-styles')) {
        const st = document.createElement('style');
        st.id = 'nova-smart-clear-styles';
        st.textContent = `
            .scc-card {
                width: 100%; max-width: 350px; background: #0f172a;
                border: 1px solid rgba(255,255,255,0.14); border-radius: 18px;
                padding: 18px; color: #f8fafc; box-shadow: 0 20px 50px rgba(0,0,0,0.65);
            }
            body.light-mode .scc-card { background: #ffffff; color: #0f172a; border-color: rgba(15,23,42,0.14); }
            .scc-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
            .scc-title { font-size: 15.5px; font-weight: 800; }
            .scc-close { width: 28px; height: 28px; border-radius: 999px; border: none; background: rgba(255,255,255,0.1); color: inherit; font-size: 18px; cursor: pointer; }
            .scc-box {
                background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
                border-radius: 13px; padding: 12px; margin-bottom: 11px;
            }
            body.light-mode .scc-box { background: #f8fafc; border-color: rgba(15,23,42,0.12); }
            .scc-box-title { font-size: 13px; font-weight: 700; margin-bottom: 3px; }
            .scc-box-sub { font-size: 11.5px; color: #94a3b8; margin-bottom: 10px; }
            .scc-btn-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
            .scc-btn {
                padding: 9px 10px; border-radius: 10px; border: none;
                font-size: 12px; font-weight: 700; cursor: pointer;
            }
            .scc-btn.me { background: rgba(56,189,248,0.18); color: #38bdf8; border: 1px solid rgba(56,189,248,0.35); }
            .scc-btn.all { background: rgba(239,68,68,0.18); color: #f87171; border: 1px solid rgba(239,68,68,0.38); }
            .scc-cancel {
                width: 100%; padding: 10px; border-radius: 11px; border: none;
                background: rgba(255,255,255,0.08); color: #94a3b8; font-size: 13px; font-weight: 700; cursor: pointer;
            }
        `;
        document.head.appendChild(st);
    }

    clearModal.innerHTML = `
        <div class="scc-card" id="nova-smart-clear-card">
            <div class="scc-head">
                <div class="scc-title">🧹 Clear Chat</div>
                <button type="button" class="scc-close" id="scc-close-x">×</button>
            </div>

            <div class="scc-box">
                <div class="scc-box-title" style="color:#eab308;">⭐ Keep Starred Messages</div>
                <div class="scc-box-sub">Delete unstarred messages only. Starred messages stay safe.</div>
                <div class="scc-btn-row">
                    <button type="button" class="scc-btn me" id="scc-unstarred-me">For Me</button>
                    <button type="button" class="scc-btn all" id="scc-unstarred-all">For Everyone</button>
                </div>
            </div>

            <div class="scc-box">
                <div class="scc-box-title" style="color:#f87171;">🗑️ Delete All Messages</div>
                <div class="scc-box-sub">Clear entire chat including starred messages.</div>
                <div class="scc-btn-row">
                    <button type="button" class="scc-btn me" id="scc-all-me">For Me</button>
                    <button type="button" class="scc-btn all" id="scc-all-everyone">For Everyone</button>
                </div>
            </div>

            <button type="button" class="scc-cancel" id="scc-cancel-btn">Cancel</button>
        </div>
    `;

    async function executeSmartClear(keepStarred, forEveryone) {
        const roomId = state.clearTargetRoomId || state.currentRoom;
        if (!roomId) return closeLayer(clearModal);

        const label = keepStarred ? "all UNSTARRED messages" : "ALL messages (including starred)";
        const scope = forEveryone ? "for EVERYONE" : "for YOU only";
        if (!confirm(`Delete ${label} ${scope}?`)) return;

        closeLayer(clearModal);
        showQuickToast("🧹 Clearing chat...");

        try {
            let entries = [];
            if (roomId === state.currentRoom && state.cachedMessages && Object.keys(state.cachedMessages).length > 0) {
                entries = Object.entries(state.cachedMessages);
            } else {
                const snap = await getDocs(query(collection(db, roomId), orderBy("timestamp", "asc"), limitToLast(60)));
                snap.forEach(d => entries.push([d.id, d.data()]));
            }

            let count = 0;
            const jobs = [];

            for (const [id, m] of entries) {
                if (!m || m.isDeletedEveryone) continue;
                if (Array.isArray(m.deletedFor) && m.deletedFor.includes(state.myUid)) continue;
                if (keepStarred && Array.isArray(m.starredBy) && m.starredBy.includes(state.myUid)) continue;

                count++;
                if (forEveryone) {
                    jobs.push(updateDoc(doc(db, roomId, id), {
                        isDeletedEveryone: true,
                        deletedByAudit: state.myName
                    }).catch(() => {}));
                } else {
                    const delArr = Array.isArray(m.deletedFor) ? [...m.deletedFor] : [];
                    if (!delArr.includes(state.myUid)) delArr.push(state.myUid);
                    jobs.push(updateDoc(doc(db, roomId, id), { deletedFor: delArr }).catch(() => {}));
                }
            }

            await Promise.all(jobs);
            showQuickToast(
                count === 0
                    ? "ℹ️ No messages to delete."
                    : (keepStarred ? `✅ Deleted ${count} messages (Starred kept)` : `🗑️ Deleted all ${count} messages`)
            );
        } catch (e) {
            showQuickToast("⚠️ Clear chat failed. Check connection.");
        }
    }

    bindClick('scc-close-x', () => closeLayer(clearModal));
    bindClick('scc-cancel-btn', () => closeLayer(clearModal));
    bindClick('scc-unstarred-me', () => executeSmartClear(true, false));
    bindClick('scc-unstarred-all', () => executeSmartClear(true, true));
    bindClick('scc-all-me', () => executeSmartClear(false, false));
    bindClick('scc-all-everyone', () => executeSmartClear(false, true));
}
initSmartClearChat();

// ============================================================================
// 8. WHATSAPP-STYLE REDESIGN (4 TABS + WORKING + BUTTON - NO STORY POLLING)
// ============================================================================
function initWhatsAppRedesign() {
    if (document.getElementById('nova-wa-redesign-styles')) return;

    const st = document.createElement('style');
    st.id = 'nova-wa-redesign-styles';
    st.textContent = `
        #active-strip, .active-strip, .nav-tabs, #tab-messages, #tab-stories {
            display: none !important;
        }
        .sidebar-header, .side-header {
            padding: 12px 14px 6px !important;
            border-bottom: none !important;
            background: transparent !important;
        }
        #wa-top-bar {
            display: flex; align-items: center; justify-content: space-between;
            padding: 12px 16px 6px; flex-shrink: 0;
        }
        #wa-page-title {
            font-size: 24px; font-weight: 800; letter-spacing: -0.3px;
            color: var(--text-main, #f8fafc);
        }
        #wa-add-fab {
            width: 34px; height: 34px; border-radius: 50%; border: none;
            background: #10b981; color: #052e16; font-size: 22px; font-weight: 800;
            display: flex; align-items: center; justify-content: center; cursor: pointer;
            box-shadow: 0 3px 10px rgba(16,185,129,0.35);
        }
        .search-bar, .search-wrap { padding: 6px 14px 10px !important; }
        .search-bar button, #btn-add-friend { display: none !important; }
        #search-friends, .search-bar input {
            width: 100% !important; border-radius: 999px !important;
            padding: 10px 16px !important; font-size: 14px !important;
        }
        #wa-bottom-nav {
            display: grid; grid-template-columns: repeat(4, 1fr);
            background: rgba(15,23,42,0.96); backdrop-filter: blur(12px);
            border-top: 1px solid rgba(255,255,255,0.08);
            padding: 6px 4px max(8px, env(safe-area-inset-bottom, 8px));
            flex-shrink: 0; z-index: 30;
        }
        body.light-mode #wa-bottom-nav {
            background: rgba(255,255,255,0.96); border-top-color: rgba(15,23,42,0.1);
        }
        .wa-nav-btn {
            background: none; border: none; color: #94a3b8;
            display: flex; flex-direction: column; align-items: center; gap: 3px;
            font-size: 11px; font-weight: 600; cursor: pointer; padding: 4px 0;
        }
        .wa-nav-btn .material-icons { font-size: 22px; }
        .wa-nav-btn.active { color: #10b981; }
        .wa-nav-btn.active .material-icons {
            background: rgba(16,185,129,0.16); padding: 2px 14px; border-radius: 999px;
        }
        .wa-extra-tab {
            flex: 1; overflow-y: auto; padding: 12px 14px 20px; display: none;
        }
        .wa-extra-tab.active { display: block; }
        .wa-you-card {
            background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
            border-radius: 16px; padding: 14px; margin-bottom: 12px;
        }
        body.light-mode .wa-you-card { background: #f8fafc; border-color: rgba(15,23,42,0.1); }
        .wa-you-row {
            display: flex; align-items: center; justify-content: space-between;
            padding: 11px 6px; border-bottom: 1px solid rgba(255,255,255,0.07);
            cursor: pointer; font-size: 14px; font-weight: 600;
        }
        .wa-you-row:last-child { border-bottom: none; }
        .wa-list-presence {
            font-size: 10.5px; color: #94a3b8; margin-top: 2px;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .wa-list-presence.is-online { color: #10b981; font-weight: 600; }
    `;
    document.head.appendChild(st);

    const sidebar = $('sidebar') || document.querySelector('.sidebar');
    if (!sidebar) return;

    const oldHeader = sidebar.querySelector('.sidebar-header, .side-header, header');
    if (oldHeader) oldHeader.style.display = 'none';

    const topBar = document.createElement('div');
    topBar.id = 'wa-top-bar';
    topBar.innerHTML = `
        <div id="wa-page-title">Chats</div>
        <button type="button" id="wa-add-fab" title="Add Friend ID">+</button>
    `;
    sidebar.insertBefore(topBar, sidebar.firstChild);

    function triggerAddFriend() {
        const oldAdd = $('btn-add-friend') || $('btn-add-room') || $('btn-new-chat') || $('btn-add-id')
            || document.querySelector('.search-bar button, .search-wrap button');
        if (oldAdd) oldAdd.click();
    }

    const callsTab = document.createElement('div');
    callsTab.id = 'wa-calls-tab';
    callsTab.className = 'wa-extra-tab';
    callsTab.innerHTML = `
        <div class="wa-you-card" style="text-align:center; padding:28px 16px;">
            <span class="material-icons" style="font-size:40px; color:#10b981; margin-bottom:8px;">call</span>
            <div style="font-size:15px; font-weight:700; margin-bottom:4px;">Call History</div>
            <div style="font-size:12.5px; color:#94a3b8;">Recent voice & video call logs will appear here.</div>
        </div>
    `;

    const youTab = document.createElement('div');
    youTab.id = 'wa-you-tab';
    youTab.className = 'wa-extra-tab';
    youTab.innerHTML = `
        <div class="wa-you-card" id="wa-you-profile-box" style="display:flex; align-items:center; gap:12px; cursor:pointer;">
            <div class="avatar" style="width:52px; height:52px; font-size:22px; background:#10b981; color:#052e16;">
                <span class="material-icons">person</span>
            </div>
            <div style="flex:1; min-width:0;">
                <div id="wa-you-name" style="font-size:16px; font-weight:800;">My Profile</div>
                <div id="wa-you-id" style="font-size:12.5px; color:#38bdf8; margin-top:2px;">My ID: --</div>
            </div>
            <span class="material-icons" style="color:#94a3b8;">chevron_right</span>
        </div>
        <div class="wa-you-card">
            <div class="wa-you-row" id="wa-row-sg"><span>🌙 Sleep Guard</span><span id="wa-row-sg-val" style="color:#10b981; font-size:12px;">2m</span></div>
            <div class="wa-you-row" id="wa-row-lock"><span>🔒 App Entry Lock</span><span class="material-icons" style="font-size:18px; color:#94a3b8;">chevron_right</span></div>
            <div class="wa-you-row" id="wa-row-shield"><span>🛡️ Fake Notice Shield</span><span class="material-icons" style="font-size:18px; color:#eab308;">shield</span></div>
            <div class="wa-you-row" id="wa-row-theme"><span>🎨 Switch Light / Dark Mode</span><span class="material-icons" style="font-size:18px; color:#94a3b8;">contrast</span></div>
            <div class="wa-you-row" id="wa-row-settings"><span>⚙️ Account & Privacy Settings</span><span class="material-icons" style="font-size:18px; color:#94a3b8;">settings</span></div>
            <div class="wa-you-row" id="wa-row-logout" style="color:#f87171;"><span>🚪 Logout</span><span class="material-icons" style="font-size:18px;">logout</span></div>
        </div>
    `;

    const bottomNav = document.createElement('div');
    bottomNav.id = 'wa-bottom-nav';
    bottomNav.innerHTML = `
        <button type="button" class="wa-nav-btn" data-tab="updates"><span class="material-icons">donut_large</span><span>Updates</span></button>
        <button type="button" class="wa-nav-btn" data-tab="calls"><span class="material-icons">call</span><span>Calls</span></button>
        <button type="button" class="wa-nav-btn active" data-tab="chats"><span class="material-icons">chat</span><span>Chats</span></button>
        <button type="button" class="wa-nav-btn" data-tab="you"><span class="material-icons">person</span><span>You</span></button>
    `;

    sidebar.appendChild(callsTab);
    sidebar.appendChild(youTab);
    sidebar.appendChild(bottomNav);

    bindClick('wa-you-profile-box', () => { window.location.href = 'chat-settings.html'; });
    bindClick('wa-row-sg', () => $('btn-sleep-guard-top')?.click());
    bindClick('wa-row-lock', () => $('btn-app-lock-toggle')?.click());
    bindClick('wa-row-shield', () => $('btn-panic-now')?.click());
    bindClick('wa-row-theme', () => $('btn-theme-mode')?.click());
    bindClick('wa-row-settings', () => { window.location.href = 'chat-settings.html'; });
    bindClick('wa-row-logout', () => $('btn-logout-now')?.click());

    const chatListEl = $('chat-list');
    const searchBarEl = sidebar.querySelector('.search-bar, .search-wrap');
    const storiesPanel = $('stories-panel') || $('stories-feed')?.parentElement;

    function switchWaTab(tab) {
        bottomNav.querySelectorAll('.wa-nav-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
        const titleMap = { updates: 'Updates', calls: 'Calls', chats: 'Chats', you: 'You' };
        if ($('wa-page-title')) $('wa-page-title').innerText = titleMap[tab] || 'Chats';
        if ($('wa-add-fab')) {
            $('wa-add-fab').style.display = (tab === 'chats') ? 'flex' : 'none';
            $('wa-add-fab').onclick = triggerAddFriend;
        }

        if (chatListEl) chatListEl.style.display = (tab === 'chats') ? '' : 'none';
        if (searchBarEl) searchBarEl.style.display = (tab === 'chats') ? '' : 'none';
        if (storiesPanel && storiesPanel !== sidebar) storiesPanel.style.display = (tab === 'updates') ? 'block' : 'none';
        callsTab.classList.toggle('active', tab === 'calls');
        youTab.classList.toggle('active', tab === 'you');

        if (tab === 'updates') loadStories();
        if (tab === 'you') {
            if ($('wa-you-name')) $('wa-you-name').innerText = state.myName || 'My Profile';
            if ($('wa-you-id')) $('wa-you-id').innerText = `My ID: ${state.myAccountCode || '--'}`;
            const sgTop = $('btn-sleep-guard-top');
            if ($('wa-row-sg-val') && sgTop) $('wa-row-sg-val').innerText = sgTop.innerText;
        }
    }

    bottomNav.querySelectorAll('.wa-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchWaTab(btn.getAttribute('data-tab')));
    });
    switchWaTab('chats');

    const presenceByRoom = {};

    function decorateChatListItems() {
        if (!chatListEl) return;
        const items = chatListEl.querySelectorAll('.chat-item');
        items.forEach((item, idx) => {
            const room = state.savedRooms.filter(r => !r.locked)[idx];
            if (!room) return;

            const info = item.querySelector('.chat-item-info');
            if (info && presenceByRoom[room.id]) {
                let pEl = info.querySelector('.wa-list-presence');
                if (!pEl) {
                    pEl = document.createElement('div');
                    pEl.className = 'wa-list-presence';
                    info.appendChild(pEl);
                }
                const p = presenceByRoom[room.id];
                pEl.innerText = p.text;
                pEl.classList.toggle('is-online', p.online);
            }
        });
    }

    setInterval(() => {
        if (!state.savedRooms || !state.savedRooms.length) return;
        state.savedRooms.forEach(r => {
            if (r._waPresListening) return;
            r._waPresListening = true;
            onSnapshot(doc(db, "novahub_all_rooms", r.id), (snap) => {
                if (!snap.exists()) return;
                const data = snap.data();
                let peer = null;
                for (let k in data) {
                    if (!k.startsWith('presence_')) continue;
                    if (k === `presence_${state.myUid}` || k === `presence_user_${state.myAccountCode}`) continue;
                    const p = data[k];
                    if (!p || (p.accountCode && String(p.accountCode) === String(state.myAccountCode))) continue;
                    if (!peer || (p.updated || 0) > (peer.updated || 0)) peer = p;
                }
                if (peer) {
                    const recent = (Date.now() - (peer.updated || 0)) < 50000;
                    if (recent && (peer.status === 'typing...' || peer.status === 'recording audio...')) {
                        presenceByRoom[r.id] = { text: `✍️ ${peer.status}`, online: true };
                    } else if (recent && peer.status === 'online') {
                        presenceByRoom[r.id] = { text: '🟢 Online', online: true };
                    } else {
                        presenceByRoom[r.id] = { text: formatLastSeen(peer.updated) || `Last seen ${peer.time || ''}`, online: false };
                    }
                    decorateChatListItems();
                }
            });
        });
    }, 3000);

    if (chatListEl) {
        new MutationObserver(() => decorateChatListItems()).observe(chatListEl, { childList: true });
    }
}
initWhatsAppRedesign();

import("./chat-filters.js").catch(() => {});
import("./chat-extras.js").catch(() => {});
import("./chat-premium-ui.js").catch(() => {});
import("./themes/chat-themes.js").catch(() => {});

// ============================================================================
// 9. GOD MODE UPGRADE: WORKING BULK PURGE, WIPE ALL CHATS & DELETE USER ID
// ============================================================================
function initGodModeEnhancer() {
    if (document.getElementById('nova-god-enhancer-styles')) return;
    const st = document.createElement('style');
    st.id = 'nova-god-enhancer-styles';
    st.textContent = `
        #nova-god-global-bar {
            display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 12px;
            padding: 10px; border-radius: 12px;
            background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.35);
        }
        .god-pro-btn {
            padding: 8px 12px; border-radius: 9px; border: none;
            font-size: 12px; font-weight: 800; cursor: pointer;
            display: inline-flex; align-items: center; gap: 5px;
        }
        .god-pro-btn.orange { background: #f59e0b; color: #1c1917; }
        .god-pro-btn.red { background: #ef4444; color: #ffffff; }
        .god-pro-btn.dark { background: #7f1d1d; color: #fecaca; border: 1px solid #ef4444; }
        .god-del-user-btn {
            margin-top: 6px; padding: 5px 10px; border-radius: 7px;
            border: 1px solid rgba(239,68,68,0.65); background: rgba(239,68,68,0.22);
            color: #fca5a5; font-size: 11.5px; font-weight: 800; cursor: pointer;
            display: inline-flex; align-items: center; gap: 4px;
        }
    `;
    document.head.appendChild(st);

    async function deleteDocsInChunks(roomName, onlyDeletedFlag = false, onProgress = null) {
        const snap = await getDocs(collection(db, roomName));
        const targets = [];
        snap.forEach(d => {
            const data = d.data() || {};
            if (!onlyDeletedFlag || data.isDeletedEveryone === true) {
                targets.push(d.id);
            }
        });
        let done = 0;
        for (let i = 0; i < targets.length; i += 25) {
            const slice = targets.slice(i, i + 25);
            await Promise.all(slice.map(id => deleteDoc(doc(db, roomName, id)).catch(() => {})));
            done += slice.length;
            if (onProgress) onProgress(done, targets.length);
        }
        return done;
    }

    function getActiveGodRoomName() {
        const godOverlay = $('god-overlay') || $('admin-overlay') || document.body;
        const headers = godOverlay.querySelectorAll('h2, h3, h4, div, span');
        for (const el of headers) {
            const txt = (el.textContent || '').trim();
            const m = txt.match(/^🕵️?\s*Chat:\s*([a-zA-Z0-9_@.-]+)$/);
            if (m && m[1]) return m[1];
        }
        return '';
    }

    function enhanceGodUI() {
        const godOverlay = $('god-overlay') || $('admin-overlay') || document.querySelector('[id*="god"]');
        if (!godOverlay || godOverlay.style.display === 'none') return;

        // 1. Add "Delete ID" button inside every registered user box
        const userListBox = $('god-users-list') || godOverlay;
        const candidates = userListBox.querySelectorAll('div, li');
        candidates.forEach(box => {
            if (box.dataset.godUserEnhanced) return;
            const txt = (box.textContent || '').trim();
            if (!txt.includes('SHA-256 Protected')) return;
            const idMatch = txt.match(/ID:\s*([a-zA-Z0-9_@.-]+)/);
            if (!idMatch || !idMatch[1]) return;
            // Ensure this is the individual user card, not the outer container holding multiple IDs
            const allIdsInBox = txt.match(/ID:\s*[a-zA-Z0-9_@.-]+/g) || [];
            if (allIdsInBox.length !== 1) return;

            const uid = idMatch[1];
            box.dataset.godUserEnhanced = '1';

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'god-del-user-btn';
            delBtn.innerText = `🗑️ Delete ID (${uid})`;
            delBtn.onclick = async (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!confirm(`Permanently delete account ID "${uid}"?`)) return;
                delBtn.innerText = 'Deleting...';
                try {
                    await deleteDoc(doc(db, "novahub_accounts", uid));
                    box.remove();
                    showQuickToast(`🗑️ Account ID ${uid} deleted!`);
                } catch (err) {
                    delBtn.innerText = `🗑️ Delete ID (${uid})`;
                    showQuickToast('⚠️ Failed to delete ID');
                }
            };
            box.appendChild(delBtn);
        });

        // 2. Fix Purge Deleted & Wipe Chat buttons
        const oldPurge = $('god-purge-btn');
        const oldWipe = $('god-wipe-btn');

        if (oldPurge && !oldPurge.dataset.proFixed) {
            oldPurge.dataset.proFixed = '1';
            const newPurge = oldPurge.cloneNode(true);
            oldPurge.parentNode.replaceChild(newPurge, oldPurge);
            newPurge.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const rName = getActiveGodRoomName();
                if (!rName) return showQuickToast('⚠️ Pehle upar kisi chat room par tap karein!');
                if (!confirm(`Purge all [DELETED FOR ALL] messages in ${rName}?`)) return;
                newPurge.innerText = 'Purging...';
                const cnt = await deleteDocsInChunks(rName, true, (d, t) => {
                    newPurge.innerText = `Purging ${d}/${t}...`;
                });
                newPurge.innerText = '🧹 Purge Deleted';
                showQuickToast(`✅ ${cnt} deleted messages permanently removed!`);
                const roomBtn = Array.from(godOverlay.querySelectorAll('button')).find(b => b.textContent.includes(rName));
                if (roomBtn) roomBtn.click();
            });
        }

        if (oldWipe && !oldWipe.dataset.proFixed) {
            oldWipe.dataset.proFixed = '1';
            const newWipe = oldWipe.cloneNode(true);
            oldWipe.parentNode.replaceChild(newWipe, oldWipe);
            newWipe.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const rName = getActiveGodRoomName();
                if (!rName) return showQuickToast('⚠️ Pehle upar kisi chat room par tap karein!');
                if (!confirm(`⚠️ Permanently delete ALL messages in ${rName}?`)) return;
                newWipe.innerText = 'Wiping...';
                const cnt = await deleteDocsInChunks(rName, false, (d, t) => {
                    newWipe.innerText = `Wiping ${d}/${t}...`;
                });
                await deleteDoc(doc(db, "novahub_all_rooms", rName)).catch(() => {});
                newWipe.innerText = '💣 Wipe Chat';
                showQuickToast(`💣 Wiped ${cnt} messages from ${rName}!`);
                const roomBtn = Array.from(godOverlay.querySelectorAll('button')).find(b => b.textContent.includes(rName));
                if (roomBtn) roomBtn.click();
            });
        }

        // 3. Global "Wipe ALL Chats" bar
        if (!document.getElementById('nova-god-global-bar')) {
            const roomBtns = Array.from(godOverlay.querySelectorAll('button')).filter(b =>
                /^(🔑\s*)?(dm_|pinned_chat_)/.test((b.textContent || '').trim())
            );
            if (roomBtns.length > 0 && roomBtns[0].parentElement) {
                const bar = document.createElement('div');
                bar.id = 'nova-god-global-bar';
                bar.innerHTML = `
                    <button type="button" class="god-pro-btn orange" id="god-purge-all-rooms">🧹 Purge Deleted in ALL Chats</button>
                    <button type="button" class="god-pro-btn dark" id="god-wipe-all-rooms">🔥 Wipe ALL Chats (Sabke Msg Delete)</button>
                `;
                roomBtns[0].parentElement.parentElement.insertBefore(bar, roomBtns[0].parentElement);

                const getAllRoomNames = () => Array.from(godOverlay.querySelectorAll('button'))
                    .map(b => (b.textContent || '').replace(/^🔑\s*/, '').trim())
                    .filter(t => /^(dm_|pinned_chat_)/.test(t));

                bindClick('god-purge-all-rooms', async () => {
                    const rooms = getAllRoomNames();
                    if (!rooms.length) return;
                    if (!confirm(`Purge [DELETED FOR ALL] messages across all ${rooms.length} chats?`)) return;
                    const btn = $('god-purge-all-rooms');
                    let total = 0;
                    for (let i = 0; i < rooms.length; i++) {
                        if (btn) btn.innerText = `Purging room ${i + 1}/${rooms.length}...`;
                        total += await deleteDocsInChunks(rooms[i], true);
                    }
                    if (btn) btn.innerText = '🧹 Purge Deleted in ALL Chats';
                    showQuickToast(`✅ Total ${total} deleted messages removed from all rooms!`);
                });

                bindClick('god-wipe-all-rooms', async () => {
                    const rooms = getAllRoomNames();
                    if (!rooms.length) return;
                    if (!confirm(`⚠️ WARNING: Permanently delete EVERY message from ALL ${rooms.length} chats?`)) return;
                    const btn = $('god-wipe-all-rooms');
                    let total = 0;
                    for (let i = 0; i < rooms.length; i++) {
                        if (btn) btn.innerText = `Wiping room ${i + 1}/${rooms.length}...`;
                        total += await deleteDocsInChunks(rooms[i], false);
                        await deleteDoc(doc(db, "novahub_all_rooms", rooms[i])).catch(() => {});
                    }
                    if (btn) btn.innerText = '🔥 Wipe ALL Chats (Sabke Msg Delete)';
                    showQuickToast(`🔥 Wiped ${total} messages across all ${rooms.length} chats!`);
                });
            }
        }
    }

    setInterval(enhanceGodUI, 1000);
}
initGodModeEnhancer();
