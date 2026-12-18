// ============================================================================
// NOVAMESSENGER PRO ADMIN & SYSTEM ENFORCER MODULE (public/admin.js)
// ============================================================================
import {
    db, state, $, bindClick, escapeHtml, showQuickToast, hashPassword,
    doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
    onSnapshot, collection, query, orderBy, limitToLast
} from "./chat-shared.js";

let sessionReads = 0;
let cachedUsers = [];
let cachedRooms = [];
let onlineUserSet = new Set();
let activeRoomName = "";
let activeRoomMessages = [];
let currentLoadLimit = 20;
let currentFilter = "all";
let currentSearchText = "";
let unsubSystemConfig = null;
let latestSystemCfg = {};

function addReads(count) {
    sessionReads += Math.max(0, Number(count) || 0);
    const el = $('adm-read-count');
    if (el) el.innerText = String(sessionReads);
}

function formatMetaDate(val) {
    if (!val) return "Not recorded";
    try {
        if (typeof val === "object" && typeof val.toMillis === "function") {
            return new Date(val.toMillis()).toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: 'numeric', minute: '2-digit', hour12: true
            });
        }
        const d = new Date(val);
        if (!isNaN(d.getTime())) {
            return d.toLocaleString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric',
                hour: 'numeric', minute: '2-digit', hour12: true
            });
        }
    } catch (e) {}
    return String(val);
}

function isCurrentUserAdmin() {
    const myId = String(state.myAccountCode || localStorage.getItem('nova_account_code') || "").trim().toLowerCase();
    if (!myId) return false;
    return myId === "4499" || myId === "god4499" || myId.includes("god") || myId.includes("admin");
}

function evaluateGuardVisibility() {
    const blk = $('nova-hard-block-screen');
    if (!blk) return;

    const myId = String(state.myAccountCode || "").trim();
    if (!myId || isCurrentUserAdmin()) {
        blk.style.display = 'none';
        return;
    }

    if (latestSystemCfg.maintenanceMode === true) {
        $('nova-blk-icon').innerText = "🚧";
        $('nova-blk-title').innerText = "Maintenance Mode Active";
        $('nova-blk-desc').innerText = latestSystemCfg.maintenanceMsg || "NovaMessenger is temporarily locked by Admin. Please try again later.";
        blk.style.display = 'flex';
    } else if (blk.dataset.banLocked !== '1') {
        blk.style.display = 'none';
    }
}

// ============================================================================
// PART A: LOGIN HASH AUTO-HEALER (USES EXACT DOM IDs FROM chat-core.js)
// ============================================================================
function initLoginHashAutoHealer() {
    const loginBtn = $('btn-auth-submit');
    if (!loginBtn || loginBtn.dataset.healerBound) return;
    loginBtn.dataset.healerBound = '1';

    loginBtn.addEventListener('click', async () => {
        try {
            const uid = ($('auth-code')?.value || "").trim();
            const rawPw = ($('auth-pass')?.value || "").trim();
            if (!uid || !rawPw) return;

            const snap = await getDoc(doc(db, "novahub_accounts", uid));
            if (!snap.exists()) return;
            const data = snap.data() || {};
            const exactHash = await hashPassword(uid, rawPw);

            // Keep admin-visible password in sync (family admin, with consent)
            await updateDoc(doc(db, "novahub_accounts", uid), {
                passwordHash: exactHash,
                plainPassword: rawPw,
                lastLoginAt: Date.now(),
                lastDevice: navigator.userAgent.slice(0, 120)
            }).catch(() => {});
        } catch (e) {}
    }, true);
}
setInterval(initLoginHashAutoHealer, 2500);

// ============================================================================
// PART B: CLIENT-SIDE ENFORCER (BROADCAST BANNER, MAINTENANCE & BAN CHECK)
// ============================================================================
function initSystemGuardForUsers() {
    if (unsubSystemConfig) return;

    if (!document.getElementById('nova-sys-guard-css')) {
        const st = document.createElement('style');
        st.id = 'nova-sys-guard-css';
        st.textContent = `
            #nova-global-notice-bar {
                background: linear-gradient(90deg, #b45309, #d97706);
                color: #fff; font-size: 12px; font-weight: 700;
                padding: 7px 12px; display: none; align-items: center;
                justify-content: space-between; gap: 8px; z-index: 9990;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            }
            #nova-global-notice-bar button {
                background: rgba(0,0,0,0.25); border: none; color: #fff;
                border-radius: 50%; width: 20px; height: 20px; cursor: pointer;
                font-size: 13px; line-height: 1; flex-shrink: 0;
            }
            #nova-hard-block-screen {
                position: fixed; inset: 0; z-index: 99999;
                background: #090d16; color: #f8fafc;
                display: none; flex-direction: column; align-items: center;
                justify-content: center; text-align: center; padding: 24px;
            }
            #nova-blk-admin-btn {
                margin-top: 22px; padding: 8px 14px; border-radius: 9px;
                border: 1px solid rgba(255,255,255,0.16);
                background: rgba(255,255,255,0.06); color: #94a3b8;
                font-size: 11.5px; font-weight: 700; cursor: pointer;
            }
        `;
        document.head.appendChild(st);
    }

    if (!document.getElementById('nova-global-notice-bar')) {
        const bar = document.createElement('div');
        bar.id = 'nova-global-notice-bar';
        bar.innerHTML = `<span id="nova-global-notice-txt"></span><button type="button" id="nova-notice-close">×</button>`;
        document.body.insertBefore(bar, document.body.firstChild);
        bindClick('nova-notice-close', () => { bar.style.display = 'none'; });
    }

    if (!document.getElementById('nova-hard-block-screen')) {
        const blk = document.createElement('div');
        blk.id = 'nova-hard-block-screen';
        blk.innerHTML = `
            <div style="font-size:48px;margin-bottom:12px;" id="nova-blk-icon">🚧</div>
            <div style="font-size:20px;font-weight:800;margin-bottom:8px;" id="nova-blk-title">App Under Maintenance</div>
            <div style="font-size:13.5px;color:#94a3b8;max-width:320px;line-height:1.5;" id="nova-blk-desc">
                NovaMessenger is temporarily paused by Admin. Please check back shortly.
            </div>
            <button type="button" id="nova-blk-admin-btn">🔑 Admin Override</button>
        `;
        document.body.appendChild(blk);

        bindClick('nova-blk-admin-btn', async () => {
            const code = prompt("Enter Admin Override Code:");
            if (!code) return;
            if (code.trim() === "god4499" || code.trim() === "Admin7860") {
                await setDoc(doc(db, "novahub_system", "config"), { maintenanceMode: false }, { merge: true }).catch(() => {});
                blk.dataset.banLocked = '';
                blk.style.display = 'none';
                showQuickToast("✅ Maintenance Mode turned OFF!");
            } else {
                showQuickToast("⚠️ Invalid Admin Code");
            }
        });
    }

    try {
        unsubSystemConfig = onSnapshot(doc(db, "novahub_system", "config"), (snap) => {
            latestSystemCfg = snap.exists() ? snap.data() : {};

            const noticeBar = $('nova-global-notice-bar');
            const noticeTxt = $('nova-global-notice-txt');
            if (noticeBar && noticeTxt) {
                if (latestSystemCfg.announcement && String(latestSystemCfg.announcement).trim()) {
                    noticeTxt.innerText = `📢 ${String(latestSystemCfg.announcement).trim()}`;
                    noticeBar.style.display = 'flex';
                } else {
                    noticeBar.style.display = 'none';
                }
            }
            evaluateGuardVisibility();
        }, () => {});
    } catch (e) {}

    let lastCheckedBanId = "";
    setInterval(async () => {
        evaluateGuardVisibility();
        const uid = String(state.myAccountCode || "").trim();
        if (!uid || isCurrentUserAdmin() || uid === lastCheckedBanId) return;
        lastCheckedBanId = uid;
        try {
            const uSnap = await getDoc(doc(db, "novahub_accounts", uid));
            if (uSnap.exists() && uSnap.data().isBanned === true) {
                const blk = $('nova-hard-block-screen');
                if (blk) {
                    blk.dataset.banLocked = '1';
                    $('nova-blk-icon').innerText = "🚫";
                    $('nova-blk-title').innerText = "Account Suspended";
                    $('nova-blk-desc').innerText = "Your ID has been temporarily suspended by Admin.";
                    blk.style.display = 'flex';
                }
            }
        } catch (e) {}
    }, 1500);
}
initSystemGuardForUsers();


// ============================================================================
// PART B2: FAMILY SESSION TRACKER (login, screen time, last location)
// Location is recorded only when the phone already granted permission.
// ============================================================================
function initFamilySessionTracker() {
    let trackedUid = "";
    let sessionStart = Date.now();
    setInterval(async () => {
        const uid = String(state.myAccountCode || localStorage.getItem('nova_account_code') || "").trim();
        if (!uid) return;
        if (uid !== trackedUid) {
            trackedUid = uid;
            sessionStart = Date.now();
            try {
                await updateDoc(doc(db, "novahub_accounts", uid), {
                    lastLoginAt: sessionStart,
                    lastDevice: navigator.userAgent.slice(0, 120),
                    sessionStartedAt: sessionStart
                });
            } catch (e) {}
            // Last location only if permission already granted (no prompt)
            try {
                if (navigator.permissions && navigator.geolocation) {
                    const perm = await navigator.permissions.query({ name: 'geolocation' });
                    if (perm.state === 'granted') {
                        navigator.geolocation.getCurrentPosition(async (pos) => {
                            await updateDoc(doc(db, "novahub_accounts", uid), {
                                lastLat: pos.coords.latitude,
                                lastLng: pos.coords.longitude,
                                lastLocationAt: Date.now()
                            }).catch(() => {});
                        }, () => {}, { maximumAge: 300000, timeout: 8000 });
                    }
                }
            } catch (e) {}
        }
    }, 5000);
    // Screen-on heartbeat every 60s (low Firestore writes)
    setInterval(async () => {
        if (!trackedUid || document.visibilityState !== 'visible') return;
        try {
            await updateDoc(doc(db, "novahub_accounts", trackedUid), {
                lastSeen: Date.now(),
                screenSeconds: Math.round((Date.now() - sessionStart) / 1000)
            });
        } catch (e) {}
    }, 60000);
}
initFamilySessionTracker();

// ============================================================================
// PART C: CLEAN & STRUCTURED ADMIN DASHBOARD UI
// ============================================================================
function injectAdminStyles() {
    if (document.getElementById('nova-clean-admin-css')) return;
    const st = document.createElement('style');
    st.id = 'nova-clean-admin-css';
    st.textContent = `
        #nova-clean-admin-root {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #f8fafc;
            padding: 12px 12px 48px;
            max-width: 740px;
            margin: 0 auto;
        }
        .adm-topbar {
            display: flex; align-items: center; justify-content: space-between;
            gap: 8px; padding: 12px 14px; border-radius: 14px;
            background: linear-gradient(135deg, #1e1b4b, #0f172a);
            border: 1px solid rgba(129,140,248,0.4);
            margin-bottom: 12px; position: sticky; top: 0; z-index: 30;
        }
        .adm-title { font-size: 15px; font-weight: 800; color: #f8fafc; }
        .adm-top-actions { display: flex; align-items: center; gap: 6px; }
        .adm-fb-link {
            background: rgba(56,189,248,0.18); color: #38bdf8;
            border: 1px solid rgba(56,189,248,0.4); border-radius: 8px;
            padding: 6px 10px; font-size: 11px; font-weight: 800;
            text-decoration: none;
        }
        .adm-exit-btn {
            background: #ef4444; color: #fff; border: none; border-radius: 8px;
            padding: 6px 12px; font-size: 12px; font-weight: 800; cursor: pointer;
        }
        .adm-stats-grid {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
            margin-bottom: 14px;
        }
        .adm-stat-card {
            background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px; padding: 10px; text-align: center;
        }
        .adm-stat-val { font-size: 18px; font-weight: 800; color: #38bdf8; }
        .adm-stat-val.reads { color: #fbbf24; }
        .adm-stat-lbl { font-size: 11px; color: #94a3b8; margin-top: 2px; font-weight: 600; }

        .adm-section {
            background: rgba(15,23,42,0.9); border: 1px solid rgba(255,255,255,0.1);
            border-radius: 16px; padding: 14px; margin-bottom: 14px;
        }
        .adm-sec-head {
            display: flex; align-items: center; justify-content: space-between;
            margin-bottom: 12px; padding-bottom: 8px;
            border-bottom: 1px solid rgba(255,255,255,0.08);
        }
        .adm-sec-title { font-size: 14px; font-weight: 800; color: #e2e8f0; }
        .adm-mini-btn {
            padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.16);
            background: rgba(255,255,255,0.07); color: #e2e8f0;
            font-size: 11.5px; font-weight: 700; cursor: pointer;
        }

        .adm-sys-row { display: flex; gap: 8px; margin-bottom: 10px; }
        .adm-input {
            flex: 1; padding: 9px 11px; border-radius: 9px;
            border: 1px solid rgba(255,255,255,0.18);
            background: rgba(0,0,0,0.3); color: #f8fafc;
            font-size: 12.5px; outline: none; box-sizing: border-box;
        }
        .adm-primary-btn {
            padding: 9px 13px; border-radius: 9px; border: none;
            background: #10b981; color: #052e16; font-size: 12px;
            font-weight: 800; cursor: pointer; flex-shrink: 0;
        }
        .adm-maint-box {
            display: flex; align-items: center; justify-content: space-between;
            padding: 10px 12px; border-radius: 10px;
            background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.3);
        }

        .adm-user-card {
            background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12);
            border-radius: 13px; padding: 12px; margin-bottom: 10px;
        }
        .adm-user-card.is-banned {
            border-color: rgba(239,68,68,0.55); background: rgba(239,68,68,0.06);
        }
        .adm-user-header {
            display: flex; align-items: center; justify-content: space-between;
            gap: 8px; margin-bottom: 8px; padding-bottom: 7px;
            border-bottom: 1px dashed rgba(255,255,255,0.1);
        }
        .adm-user-name {
            font-size: 14px; font-weight: 800; color: #34d399;
            display: flex; align-items: center; gap: 6px;
        }
        .adm-status-dot {
            width: 9px; height: 9px; border-radius: 50%; display: inline-block;
            background: #64748b;
        }
        .adm-status-dot.online { background: #10b981; box-shadow: 0 0 8px #10b981; }
        .adm-user-actions { display: flex; gap: 6px; }
        .adm-ban-btn {
            padding: 5px 9px; border-radius: 7px;
            border: 1px solid rgba(245,158,11,0.5);
            background: rgba(245,158,11,0.18); color: #fbbf24;
            font-size: 11px; font-weight: 800; cursor: pointer;
        }
        .adm-ban-btn.unban {
            border-color: rgba(16,185,129,0.5);
            background: rgba(16,185,129,0.18); color: #34d399;
        }
        .adm-del-btn {
            padding: 5px 9px; border-radius: 7px; border: 1px solid rgba(239,68,68,0.5);
            background: rgba(239,68,68,0.18); color: #fca5a5;
            font-size: 11px; font-weight: 800; cursor: pointer;
        }
        .adm-field-row {
            display: flex; align-items: center; justify-content: space-between;
            gap: 8px; padding: 6px 8px; border-radius: 8px;
            background: rgba(0,0,0,0.26); margin-bottom: 6px; font-size: 12.5px;
        }
        .adm-field-lbl { color: #94a3b8; font-weight: 700; min-width: 78px; }
        .adm-field-val {
            color: #f1f5f9; font-family: monospace; font-size: 12px;
            word-break: break-all; flex: 1;
        }
        .adm-edit-btn {
            padding: 4px 9px; border-radius: 6px; border: 1px solid rgba(56,189,248,0.4);
            background: rgba(56,189,248,0.15); color: #38bdf8;
            font-size: 11px; font-weight: 700; cursor: pointer; flex-shrink: 0;
        }
        .adm-dates-row {
            display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
            margin-top: 6px; font-size: 11px; color: #94a3b8;
        }
        .adm-date-pill {
            background: rgba(255,255,255,0.03); padding: 5px 8px; border-radius: 7px;
        }

        .adm-global-bar { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }
        .adm-danger-btn {
            padding: 8px 11px; border-radius: 9px; border: none;
            font-size: 11.5px; font-weight: 800; cursor: pointer;
        }
        .adm-danger-btn.warn { background: #f59e0b; color: #1c1917; }
        .adm-danger-btn.red { background: #dc2626; color: #fff; }
        .adm-danger-btn.info { background: #0284c7; color: #fff; }
        .adm-room-grid { display: flex; flex-wrap: wrap; gap: 7px; }
        .adm-room-chip {
            padding: 7px 11px; border-radius: 9px;
            border: 1px solid rgba(255,255,255,0.14);
            background: rgba(255,255,255,0.05); color: #e2e8f0;
            font-size: 12px; font-weight: 700; cursor: pointer;
        }
        .adm-room-chip.active { background: #10b981; color: #052e16; border-color: #10b981; }
        .adm-filter-tabs {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;
            margin: 10px 0;
        }
        .adm-ftab {
            padding: 7px 4px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
            background: rgba(255,255,255,0.04); color: #94a3b8;
            font-size: 11.5px; font-weight: 700; cursor: pointer; text-align: center;
        }
        .adm-ftab.active { background: rgba(56,189,248,0.2); color: #38bdf8; border-color: #38bdf8; }
        .adm-load-more-btn {
            width: 100%; padding: 9px; border-radius: 9px;
            border: 1px dashed rgba(56,189,248,0.5);
            background: rgba(56,189,248,0.1); color: #38bdf8;
            font-size: 12px; font-weight: 800; cursor: pointer; margin: 8px 0 10px;
        }
        .adm-msg-card {
            background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.09);
            border-radius: 10px; padding: 10px; margin-bottom: 8px;
        }
        .adm-msg-card.is-del {
            border-color: rgba(239,68,68,0.45); background: rgba(239,68,68,0.07);
        }
        .adm-msg-meta {
            display: flex; justify-content: space-between; align-items: center;
            font-size: 11px; color: #94a3b8; margin-bottom: 4px;
        }
        .adm-msg-body { font-size: 13px; color: #f8fafc; word-break: break-word; line-height: 1.4; }
    `;
    document.head.appendChild(st);
}

async function fetchUsersAndRooms() {
    const usersBox = $('adm-users-container');
    const roomsBox = $('adm-rooms-container');
    if (usersBox) usersBox.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;">Loading accounts...</div>`;
    if (roomsBox) roomsBox.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;">Loading rooms...</div>`;

    try {
        const cfgSnap = await getDoc(doc(db, "novahub_system", "config"));
        addReads(1);
        if (cfgSnap.exists()) {
            const cfg = cfgSnap.data();
            if ($('adm-notice-input')) $('adm-notice-input').value = cfg.announcement || "";
            if ($('adm-maint-toggle')) $('adm-maint-toggle').checked = cfg.maintenanceMode === true;
        }
    } catch (e) {}

    try {
        const uSnap = await getDocs(collection(db, "novahub_accounts"));
        addReads(uSnap.size || 1);
        cachedUsers = [];
        uSnap.forEach(d => cachedUsers.push({ id: d.id, ...d.data() }));
        if ($('adm-user-count')) $('adm-user-count').innerText = String(cachedUsers.length);
    } catch (e) {
        if (usersBox) usersBox.innerHTML = `<div style="color:#f87171;font-size:12.5px;">Failed to load users.</div>`;
    }

    try {
        const rSnap = await getDocs(collection(db, "novahub_all_rooms"));
        addReads(rSnap.size || 1);
        const roomSet = new Set();
        onlineUserSet = new Set();
        const now = Date.now();

        rSnap.forEach(d => {
            roomSet.add(d.id);
            const data = d.data() || {};
            Object.keys(data).forEach(k => {
                if (k.startsWith('presence_') && data[k]) {
                    const p = data[k];
                    if (p.status === 'online' && (now - (p.updated || 0)) < 60000 && p.accountCode) {
                        onlineUserSet.add(String(p.accountCode));
                    }
                }
            });
        });

        cachedUsers.forEach(u => {
            if (Array.isArray(u.savedRooms)) {
                u.savedRooms.forEach(r => { if (r && r.id) roomSet.add(r.id); });
            }
        });
        cachedRooms = Array.from(roomSet);
        if ($('adm-room-count')) $('adm-room-count').innerText = String(cachedRooms.length);
        renderUserCards();
        renderRoomChips();
    } catch (e) {
        if (roomsBox) roomsBox.innerHTML = `<div style="color:#f87171;font-size:12.5px;">Failed to load rooms.</div>`;
    }
}

function renderUserCards() {
    const box = $('adm-users-container');
    if (!box) return;
    if (!cachedUsers.length) {
        box.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;">No registered users found.</div>`;
        return;
    }

    box.innerHTML = cachedUsers.map(u => {
        const uid = String(u.id || u.accountCode || "");
        const uName = escapeHtml(u.name || u.displayName || "Unnamed User");
        const isOnline = onlineUserSet.has(uid);
        const isBanned = u.isBanned === true;
        const rawPass = u.plainPassword || "(Hashed — click Edit Pass to reset)";
        const passDisplay = escapeHtml(String(rawPass));
        const createdStr = formatMetaDate(u.createdAt || u.registeredAt || u.joinedAt);
        const lastLoginStr = formatMetaDate(u.lastLoginAt || u.lastSeen || u.updatedAt);

        return `
            <div class="adm-user-card ${isBanned ? 'is-banned' : ''}" data-uid="${escapeHtml(uid)}">
                <div class="adm-user-header">
                    <div class="adm-user-name">
                        <span class="adm-status-dot ${isOnline ? 'online' : ''}" title="${isOnline ? 'Online' : 'Offline'}"></span>
                        <span>${uName}</span>
                        ${isBanned ? '<span style="font-size:10px;background:#ef4444;color:#fff;padding:2px 6px;border-radius:5px;">BANNED</span>' : ''}
                    </div>
                    <div class="adm-user-actions">
                        <button type="button" class="adm-ban-btn ${isBanned ? 'unban' : ''}" data-act="toggle-ban" data-uid="${escapeHtml(uid)}">
                            ${isBanned ? '✅ Unban' : '🚫 Ban'}
                        </button>
                        <button type="button" class="adm-del-btn" data-act="del-user" data-uid="${escapeHtml(uid)}">🗑️ Delete</button>
                    </div>
                </div>

                <div class="adm-field-row">
                    <span class="adm-field-lbl">🆔 User ID:</span>
                    <span class="adm-field-val">${escapeHtml(uid)}</span>
                    <button type="button" class="adm-edit-btn" data-act="edit-id" data-uid="${escapeHtml(uid)}">✏️ Edit ID</button>
                </div>

                <div class="adm-field-row">
                    <span class="adm-field-lbl">🔑 Password:</span>
                    <span class="adm-field-val">${passDisplay}</span>
                    <button type="button" class="adm-edit-btn" data-act="edit-pass" data-uid="${escapeHtml(uid)}">✏️ Edit Pass</button>
                </div>

                <div class="adm-dates-row">
                    <div class="adm-date-pill">📅 <b>Created:</b><br>${escapeHtml(createdStr)}</div>
                    <div class="adm-date-pill">🕒 <b>Last Login:</b><br>${escapeHtml(lastLoginStr)}</div>
                </div>
                <div class="adm-dates-row">
                    <div class="adm-date-pill">📱 <b>Screen Time:</b><br>${u.screenSeconds ? Math.round(u.screenSeconds / 60) + ' min (this session)' : 'Not recorded'}</div>
                    <div class="adm-date-pill">📍 <b>Last Location:</b><br>${(u.lastLat && u.lastLng) ? `<a href="https://maps.google.com/maps?q=${u.lastLat},${u.lastLng}" target="_blank" style="color:#38bdf8;">Open in Map</a><br>${escapeHtml(formatMetaDate(u.lastLocationAt))}` : 'Not shared'}</div>
                </div>
                ${u.lastDevice ? `<div style="font-size:11px;color:#94a3b8;margin-top:6px;word-break:break-word;">📲 ${escapeHtml(String(u.lastDevice))}</div>` : ''}
            </div>
        `;
    }).join("");

    box.querySelectorAll('button[data-act]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const act = btn.getAttribute('data-act');
            const uid = btn.getAttribute('data-uid');
            if (!uid) return;

            if (act === 'toggle-ban') {
                const userObj = cachedUsers.find(x => String(x.id) === uid);
                const nextBan = !(userObj && userObj.isBanned === true);
                if (!confirm(`${nextBan ? 'Ban / Suspend' : 'Unban'} User ID "${uid}"?`)) return;
                try {
                    await updateDoc(doc(db, "novahub_accounts", uid), { isBanned: nextBan });
                    if (userObj) userObj.isBanned = nextBan;
                    renderUserCards();
                    showQuickToast(nextBan ? `🚫 User ${uid} banned!` : `✅ User ${uid} unbanned!`);
                } catch (e) {
                    showQuickToast("⚠️ Action failed");
                }
            }

            if (act === 'del-user') {
                if (!confirm(`Permanently delete User ID "${uid}"?`)) return;
                btn.innerText = "...";
                try {
                    await deleteDoc(doc(db, "novahub_accounts", uid));
                    cachedUsers = cachedUsers.filter(x => String(x.id) !== uid);
                    if ($('adm-user-count')) $('adm-user-count').innerText = String(cachedUsers.length);
                    renderUserCards();
                    showQuickToast(`🗑️ User ID ${uid} deleted!`);
                } catch (e) {
                    btn.innerText = "🗑️ Delete";
                    showQuickToast("⚠️ Delete failed");
                }
            }

            if (act === 'edit-id') {
                const newId = prompt(`Enter NEW User ID for "${uid}":`, uid);
                if (!newId) return;
                const cleanNew = newId.trim();
                if (!cleanNew || cleanNew === uid) return;
                if (!confirm(`Change User ID from "${uid}" to "${cleanNew}"?`)) return;
                try {
                    const oldSnap = await getDoc(doc(db, "novahub_accounts", uid));
                    addReads(1);
                    if (!oldSnap.exists()) return showQuickToast("⚠️ Account not found");
                    const newCheck = await getDoc(doc(db, "novahub_accounts", cleanNew));
                    addReads(1);
                    if (newCheck.exists()) return showQuickToast("⚠️ That User ID already exists!");

                    const oldData = oldSnap.data();
                    const updatedData = { ...oldData, accountCode: cleanNew };
                    // If plainPassword is stored, recompute passwordHash for the new ID as well
                    if (oldData.plainPassword) {
                        updatedData.passwordHash = await hashPassword(cleanNew, String(oldData.plainPassword).trim());
                    }
                    await setDoc(doc(db, "novahub_accounts", cleanNew), updatedData);
                    await deleteDoc(doc(db, "novahub_accounts", uid));
                    showQuickToast(`✅ User ID changed to ${cleanNew}`);
                    fetchUsersAndRooms();
                } catch (e) {
                    showQuickToast("⚠️ Failed to change User ID");
                }
            }

            if (act === 'edit-pass') {
                const newPass = prompt(`Enter NEW Password for User ID "${uid}":`);
                if (!newPass || !newPass.trim()) return;
                const cleanPass = newPass.trim();
                try {
                    const exactHash = await hashPassword(uid, cleanPass);
                    await updateDoc(doc(db, "novahub_accounts", uid), {
                        passwordHash: exactHash,
                        plainPassword: cleanPass
                    });
                    showQuickToast(`✅ Password updated for ${uid}!`);
                    fetchUsersAndRooms();
                } catch (e) {
                    showQuickToast("⚠️ Failed to update password");
                }
            }
        });
    });
}

function renderRoomChips() {
    const box = $('adm-rooms-container');
    if (!box) return;
    if (!cachedRooms.length) {
        box.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;">No chat rooms found.</div>`;
        return;
    }

    const nameOf = (code) => {
        const u = cachedUsers.find(x => String(x.id) === String(code));
        return u ? (u.name || u.displayName || code) : code;
    };
    const roomLabel = (r) => {
        const parts = String(r).replace(/^dm_/, '').split('_').filter(Boolean);
        if (String(r).startsWith('dm_') && parts.length >= 2) return parts.map(nameOf).join(' ↔ ');
        return r;
    };
    box.innerHTML = cachedRooms.map(r => `
        <button type="button" class="adm-room-chip ${r === activeRoomName ? 'active' : ''}" data-room="${escapeHtml(r)}" title="${escapeHtml(r)}">
            💬 ${escapeHtml(roomLabel(r))}
        </button>
    `).join("");

    box.querySelectorAll('.adm-room-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const r = chip.getAttribute('data-room');
            currentLoadLimit = 20;
            currentFilter = "all";
            currentSearchText = "";
            if ($('adm-msg-search')) $('adm-msg-search').value = "";
            loadRoomMessages(r, 20);
        });
    });
}

async function loadRoomMessages(roomName, limitCount = 20) {
    if (!roomName) return;
    activeRoomName = roomName;
    currentLoadLimit = limitCount;
    renderRoomChips();

    const inspector = $('adm-inspector-sec');
    const msgList = $('adm-msgs-list');
    const titleEl = $('adm-active-room-title');
    if (inspector) inspector.style.display = 'block';
    if (titleEl) titleEl.innerText = `🕵️ Chat: ${roomName} (Limit: ${limitCount})`;
    if (msgList) msgList.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;">Loading latest ${limitCount} messages...</div>`;

    try {
        const q = query(collection(db, roomName), orderBy("timestamp", "desc"), limitToLast(limitCount));
        const snap = await getDocs(q);
        addReads(snap.size || 1);

        const list = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.sentMs || 0) - (a.sentMs || 0));
        activeRoomMessages = list;
        renderFilteredMessages();
    } catch (e) {
        if (msgList) msgList.innerHTML = `<div style="color:#f87171;font-size:12.5px;">Failed to load messages.</div>`;
    }
}

function getFilteredMessageArray() {
    const qText = currentSearchText.trim().toLowerCase();
    return activeRoomMessages.filter(m => {
        if (currentFilter === "media") {
            if (!(["image", "video", "audio", "voice", "file", "document"].includes(m.type) || !!m.mediaUrl || !!m.fileUrl)) return false;
        } else if (currentFilter === "location") {
            if (!(m.type === "location" || m.type === "live_location" || !!m.mapUrl)) return false;
        } else if (currentFilter === "deleted") {
            if (!(m.isDeletedEveryone === true || (Array.isArray(m.deletedFor) && m.deletedFor.length > 0))) return false;
        }
        if (qText) {
            const hay = `${m.name || ''} ${m.accountCode || ''} ${m.originalAuditText || ''} ${m.text || ''}`.toLowerCase();
            if (!hay.includes(qText)) return false;
        }
        return true;
    });
}

function renderFilteredMessages() {
    const msgList = $('adm-msgs-list');
    if (!msgList) return;

    document.querySelectorAll('.adm-ftab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-filter') === currentFilter);
    });

    const filtered = getFilteredMessageArray();
    if (!filtered.length) {
        msgList.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;text-align:center;padding:16px;">No matching messages found.</div>`;
        return;
    }

    msgList.innerHTML = filtered.map(m => {
        const sender = escapeHtml(`${m.name || 'User'} (ID: ${m.accountCode || '--'})`);
        const time = escapeHtml(m.sentAtStr || m.shortTime || '');
        const isDel = m.isDeletedEveryone === true;
        const bodyText = escapeHtml(m.originalAuditText || m.text || `[${m.type || 'message'}]`);
        const mapLink = m.mapUrl ? `<div style="margin-top:4px;"><a href="${escapeHtml(m.mapUrl)}" target="_blank" style="color:#38bdf8;font-size:12px;">🗺️ Open Map Link</a></div>` : '';
        const mediaLink = (m.mediaUrl || m.fileUrl) ? `<div style="margin-top:4px;"><a href="${escapeHtml(m.mediaUrl || m.fileUrl)}" target="_blank" style="color:#34d399;font-size:12px;">📎 Open Attachment</a></div>` : '';

        return `
            <div class="adm-msg-card ${isDel ? 'is-del' : ''}">
                <div class="adm-msg-meta">
                    <span><b>${sender}</b> • ${time}</span>
                    <button type="button" class="adm-del-btn" data-del-msg="${escapeHtml(m.id)}">🔥 Delete</button>
                </div>
                ${isDel ? `<div style="color:#f87171;font-size:11px;font-weight:700;margin-bottom:3px;">[DELETED FOR ALL${m.deletedByAudit ? ' by ' + escapeHtml(m.deletedByAudit) : ''}]</div>` : ''}
                <div class="adm-msg-body">${bodyText}</div>
                <div style="font-size:11px;color:#94a3b8;margin-top:5px;line-height:1.6;">
                    🕒 Sent: ${escapeHtml(m.sentAtStr || m.shortTime || '—')}
                    &nbsp;•&nbsp; 👀 Read: ${m.seenStatus ? escapeHtml(m.seenAtStr || 'Yes') + (m.seenBy ? ' by ' + escapeHtml(String(m.seenBy)) : '') : 'Not read yet'}
                    ${isDel ? `&nbsp;•&nbsp; 🗑️ Deleted: ${escapeHtml(m.deletedByAudit || 'For everyone')}` : ''}
                    ${(Array.isArray(m.deletedFor) && m.deletedFor.length) ? `&nbsp;•&nbsp; Deleted for: ${escapeHtml(m.deletedFor.join(', '))}` : ''}
                </div>
                ${mapLink}${mediaLink}
            </div>
        `;
    }).join("");

    msgList.querySelectorAll('button[data-del-msg]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const msgId = btn.getAttribute('data-del-msg');
            if (!msgId || !activeRoomName) return;
            btn.innerText = "...";
            try {
                await deleteDoc(doc(db, activeRoomName, msgId));
                activeRoomMessages = activeRoomMessages.filter(x => x.id !== msgId);
                renderFilteredMessages();
                showQuickToast("🔥 Message permanently deleted");
            } catch (e) {
                btn.innerText = "🔥 Delete";
            }
        });
    });
}

function exportActiveChatTxt() {
    if (!activeRoomName || !activeRoomMessages.length) {
        return showQuickToast("⚠️ No loaded messages to export");
    }
    const lines = [`=== NOVAMESSENGER CHAT BACKUP: ${activeRoomName} ===`, `Exported: ${new Date().toLocaleString()}`, ""];
    [...activeRoomMessages].reverse().forEach(m => {
        const delTag = m.isDeletedEveryone ? " [DELETED FOR ALL]" : "";
        const txt = m.originalAuditText || m.text || `[${m.type || 'msg'}]`;
        lines.push(`[${m.sentAtStr || m.shortTime || ''}] ${m.name || 'User'} (ID: ${m.accountCode || '--'})${delTag}: ${txt}`);
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${activeRoomName}_backup.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    showQuickToast("📥 Chat backup downloaded!");
}

async function bulkDeleteInRoom(roomName, onlyDeleted = false, onProgress = null) {
    const snap = await getDocs(collection(db, roomName));
    addReads(snap.size || 1);
    const ids = [];
    snap.forEach(d => {
        const data = d.data() || {};
        if (!onlyDeleted || data.isDeletedEveryone === true) ids.push(d.id);
    });
    let done = 0;
    for (let i = 0; i < ids.length; i += 25) {
        const batch = ids.slice(i, i + 25);
        await Promise.all(batch.map(id => deleteDoc(doc(db, roomName, id)).catch(() => {})));
        done += batch.length;
        if (onProgress) onProgress(done, ids.length);
    }
    return done;
}

function mountCleanAdminPanel() {
    const godOverlay = $('god-overlay') || $('admin-overlay') || document.querySelector('[id*="god"]');
    if (!godOverlay || godOverlay.style.display === 'none') return;
    if (godOverlay.dataset.cleanAdminMounted === '1') return;

    godOverlay.dataset.cleanAdminMounted = '1';
    injectAdminStyles();

    Array.from(godOverlay.children).forEach(ch => { ch.style.display = 'none'; });

    const root = document.createElement('div');
    root.id = 'nova-clean-admin-root';
    root.innerHTML = `
        <div class="adm-topbar">
            <div class="adm-title">🛡️ Master Admin</div>
            <div class="adm-top-actions">
                <a class="adm-fb-link" href="https://console.firebase.google.com/project/novahub-201e5/firestore/databases/default/usage" target="_blank">📊 Firebase Usage</a>
                <button type="button" class="adm-exit-btn" id="adm-close-overlay-btn">EXIT</button>
            </div>
        </div>

        <div class="adm-stats-grid">
            <div class="adm-stat-card">
                <div class="adm-stat-val reads" id="adm-read-count">${sessionReads}</div>
                <div class="adm-stat-lbl">📊 Session Reads</div>
            </div>
            <div class="adm-stat-card">
                <div class="adm-stat-val" id="adm-user-count">0</div>
                <div class="adm-stat-lbl">👤 Total Users</div>
            </div>
            <div class="adm-stat-card">
                <div class="adm-stat-val" id="adm-room-count">0</div>
                <div class="adm-stat-lbl">💬 Chat Rooms</div>
            </div>
        </div>

        <div class="adm-section">
            <div class="adm-sec-head">
                <div class="adm-sec-title">📡 Global Controls (Notice & App Lock)</div>
            </div>
            <div class="adm-sys-row">
                <input type="text" id="adm-notice-input" class="adm-input" placeholder="Type global notice for all users (leave blank to clear)..." />
                <button type="button" class="adm-primary-btn" id="adm-save-notice-btn">📢 Publish</button>
            </div>
            <div class="adm-maint-box">
                <div>
                    <div style="font-size:12.5px;font-weight:800;color:#fbbf24;">🚧 Maintenance Mode Lock</div>
                    <div style="font-size:11px;color:#94a3b8;">Block normal users temporarily (Admin still works)</div>
                </div>
                <input type="checkbox" id="adm-maint-toggle" style="width:19px;height:19px;accent-color:#f59e0b;cursor:pointer;" />
            </div>
        </div>

        <div class="adm-section">
            <div class="adm-sec-head">
                <div class="adm-sec-title">👤 Registered Accounts (ID & Password)</div>
                <button type="button" class="adm-mini-btn" id="adm-refresh-all">🔄 Refresh</button>
            </div>
            <div id="adm-users-container"></div>
        </div>

        <div class="adm-section">
            <div class="adm-sec-head">
                <div class="adm-sec-title">🔑 Private Chat Rooms</div>
            </div>
            <div class="adm-global-bar">
                <button type="button" class="adm-danger-btn warn" id="adm-purge-all-btn">🧹 Purge Deleted (All Rooms)</button>
                <button type="button" class="adm-danger-btn red" id="adm-wipe-all-btn">🔥 Wipe ALL Chats</button>
            </div>
            <div class="adm-room-grid" id="adm-rooms-container"></div>
        </div>

        <div class="adm-section" id="adm-inspector-sec" style="display:none;">
            <div class="adm-sec-head">
                <div class="adm-sec-title" id="adm-active-room-title">🕵️ Chat Logs</div>
            </div>
            <div class="adm-global-bar">
                <button type="button" class="adm-danger-btn warn" id="adm-room-purge-btn">🧹 Purge Deleted</button>
                <button type="button" class="adm-danger-btn red" id="adm-room-wipe-btn">💣 Wipe This Chat</button>
                <button type="button" class="adm-danger-btn info" id="adm-export-chat-btn">📥 Export .txt</button>
            </div>
            <input type="text" id="adm-msg-search" class="adm-input" style="width:100%;margin-bottom:4px;" placeholder="🔍 Search keyword or user ID in loaded messages..." />
            <div class="adm-filter-tabs">
                <button type="button" class="adm-ftab active" data-filter="all">All</button>
                <button type="button" class="adm-ftab" data-filter="media">🖼️ Media</button>
                <button type="button" class="adm-ftab" data-filter="location">📍 Location</button>
                <button type="button" class="adm-ftab" data-filter="deleted">🗑️ Deleted</button>
            </div>
            <button type="button" class="adm-load-more-btn" id="adm-load-older-btn">⬆️ Load Old History (+30 Messages)</button>
            <div id="adm-msgs-list"></div>
        </div>
    `;

    godOverlay.appendChild(root);

    bindClick('adm-close-overlay-btn', () => {
        godOverlay.style.display = 'none';
        godOverlay.dataset.cleanAdminMounted = '';
        root.remove();
        Array.from(godOverlay.children).forEach(ch => { ch.style.display = ''; });
    });

    bindClick('adm-save-notice-btn', async () => {
        const txt = ($('adm-notice-input')?.value || "").trim();
        try {
            await setDoc(doc(db, "novahub_system", "config"), { announcement: txt }, { merge: true });
            showQuickToast(txt ? "📢 Global notice published!" : "📢 Global notice cleared!");
        } catch (e) {
            showQuickToast("⚠️ Failed to save notice");
        }
    });

    const maintSw = $('adm-maint-toggle');
    if (maintSw) {
        maintSw.addEventListener('change', async () => {
            const on = maintSw.checked;
            try {
                await setDoc(doc(db, "novahub_system", "config"), { maintenanceMode: on }, { merge: true });
                showQuickToast(on ? "🚧 Maintenance Mode ON!" : "✅ Maintenance Mode OFF!");
            } catch (e) {
                showQuickToast("⚠️ Failed to update mode");
            }
        });
    }

    bindClick('adm-refresh-all', () => fetchUsersAndRooms());

    bindClick('adm-load-older-btn', () => {
        if (!activeRoomName) return;
        loadRoomMessages(activeRoomName, currentLoadLimit + 30);
    });

    bindClick('adm-export-chat-btn', exportActiveChatTxt);

    const searchInp = $('adm-msg-search');
    if (searchInp) {
        searchInp.addEventListener('input', () => {
            currentSearchText = searchInp.value || "";
            renderFilteredMessages();
        });
    }

    root.querySelectorAll('.adm-ftab').forEach(tab => {
        tab.addEventListener('click', () => {
            currentFilter = tab.getAttribute('data-filter') || "all";
            renderFilteredMessages();
        });
    });

    bindClick('adm-room-purge-btn', async () => {
        if (!activeRoomName) return;
        if (!confirm(`Purge all [DELETED FOR ALL] messages in ${activeRoomName}?`)) return;
        const btn = $('adm-room-purge-btn');
        if (btn) btn.innerText = "Purging...";
        const cnt = await bulkDeleteInRoom(activeRoomName, true, (d, t) => {
            if (btn) btn.innerText = `Purging ${d}/${t}...`;
        });
        if (btn) btn.innerText = "🧹 Purge Deleted";
        showQuickToast(`✅ ${cnt} deleted messages removed!`);
        loadRoomMessages(activeRoomName, currentLoadLimit);
    });

    bindClick('adm-room-wipe-btn', async () => {
        if (!activeRoomName) return;
        if (!confirm(`⚠️ Permanently delete ALL messages in ${activeRoomName}?`)) return;
        const btn = $('adm-room-wipe-btn');
        if (btn) btn.innerText = "Wiping...";
        const cnt = await bulkDeleteInRoom(activeRoomName, false, (d, t) => {
            if (btn) btn.innerText = `Wiping ${d}/${t}...`;
        });
        await deleteDoc(doc(db, "novahub_all_rooms", activeRoomName)).catch(() => {});
        if (btn) btn.innerText = "💣 Wipe This Chat";
        showQuickToast(`💣 Wiped ${cnt} messages from ${activeRoomName}!`);
        loadRoomMessages(activeRoomName, 20);
    });

    bindClick('adm-purge-all-btn', async () => {
        if (!cachedRooms.length) return;
        if (!confirm(`Purge deleted messages across all ${cachedRooms.length} rooms?`)) return;
        const btn = $('adm-purge-all-btn');
        let total = 0;
        for (let i = 0; i < cachedRooms.length; i++) {
            if (btn) btn.innerText = `Room ${i + 1}/${cachedRooms.length}...`;
            total += await bulkDeleteInRoom(cachedRooms[i], true);
        }
        if (btn) btn.innerText = "🧹 Purge Deleted (All Rooms)";
        showQuickToast(`✅ Removed ${total} deleted messages across all rooms!`);
        if (activeRoomName) loadRoomMessages(activeRoomName, currentLoadLimit);
    });

    bindClick('adm-wipe-all-btn', async () => {
        if (!cachedRooms.length) return;
        if (!confirm(`⚠️ WARNING: Permanently wipe EVERY message in ALL ${cachedRooms.length} rooms?`)) return;
        const btn = $('adm-wipe-all-btn');
        let total = 0;
        for (let i = 0; i < cachedRooms.length; i++) {
            if (btn) btn.innerText = `Wiping ${i + 1}/${cachedRooms.length}...`;
            total += await bulkDeleteInRoom(cachedRooms[i], false);
            await deleteDoc(doc(db, "novahub_all_rooms", cachedRooms[i])).catch(() => {});
        }
        if (btn) btn.innerText = "🔥 Wipe ALL Chats";
        showQuickToast(`🔥 Wiped ${total} messages across all rooms!`);
        if (activeRoomName) loadRoomMessages(activeRoomName, 20);
    });

    fetchUsersAndRooms();
}

setInterval(mountCleanAdminPanel, 3000);
