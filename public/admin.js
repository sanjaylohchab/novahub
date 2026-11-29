// ============================================================================
// NOVAMESSENGER CLEAN & MODULAR ADMIN PANEL (public/admin.js)
// ============================================================================
import {
    db, $, bindClick, escapeHtml, showQuickToast,
    doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
    collection, query, orderBy, limitToLast
} from "./chat-shared.js";

let sessionReads = 0;
let cachedUsers = [];
let cachedRooms = [];
let activeRoomName = "";
let activeRoomMessages = [];
let currentLoadLimit = 20;
let currentFilter = "all"; // 'all' | 'media' | 'location' | 'deleted'

function addReads(count) {
    sessionReads += Math.max(0, Number(count) || 0);
    const el = $('adm-read-count');
    if (el) el.innerText = String(sessionReads);
}

// Matches NovaMessenger's native SHA-256 password hash format (novahub_pw_v2)
async function hashNovaPassword(rawPass, userId) {
    const clean = String(rawPass || "").trim();
    if (!clean) return "";
    if (/^[a-f0-9]{64}$/i.test(clean)) return clean.toLowerCase();
    const enc = new TextEncoder().encode(`novahub_pw_v2:${String(userId).trim()}:${clean}`);
    const buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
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

function injectAdminStyles() {
    if (document.getElementById('nova-clean-admin-css')) return;
    const st = document.createElement('style');
    st.id = 'nova-clean-admin-css';
    st.textContent = `
        #nova-clean-admin-root {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #f8fafc;
            padding: 12px 12px 40px;
            max-width: 720px;
            margin: 0 auto;
        }
        .adm-topbar {
            display: flex; align-items: center; justify-content: space-between;
            gap: 10px; padding: 12px 14px; border-radius: 14px;
            background: linear-gradient(135deg, #1e1b4b, #0f172a);
            border: 1px solid rgba(129,140,248,0.35);
            margin-bottom: 12px; position: sticky; top: 0; z-index: 20;
        }
        .adm-title { font-size: 15px; font-weight: 800; color: #f8fafc; letter-spacing: 0.2px; }
        .adm-exit-btn {
            background: #ef4444; color: #fff; border: none; border-radius: 9px;
            padding: 7px 13px; font-size: 12px; font-weight: 800; cursor: pointer;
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
            background: rgba(15,23,42,0.85); border: 1px solid rgba(255,255,255,0.1);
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

        /* User Cards */
        .adm-user-card {
            background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12);
            border-radius: 13px; padding: 12px; margin-bottom: 10px;
        }
        .adm-user-header {
            display: flex; align-items: center; justify-content: space-between;
            margin-bottom: 8px; padding-bottom: 6px;
            border-bottom: 1px dashed rgba(255,255,255,0.1);
        }
        .adm-user-name { font-size: 14.5px; font-weight: 800; color: #34d399; }
        .adm-field-row {
            display: flex; align-items: center; justify-content: space-between;
            gap: 8px; padding: 6px 8px; border-radius: 8px;
            background: rgba(0,0,0,0.24); margin-bottom: 6px; font-size: 12.5px;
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
        .adm-del-btn {
            padding: 5px 10px; border-radius: 7px; border: 1px solid rgba(239,68,68,0.5);
            background: rgba(239,68,68,0.18); color: #fca5a5;
            font-size: 11px; font-weight: 800; cursor: pointer;
        }
        .adm-dates-row {
            display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
            margin-top: 6px; font-size: 11px; color: #94a3b8;
        }
        .adm-date-pill {
            background: rgba(255,255,255,0.03); padding: 5px 8px; border-radius: 7px;
        }

        /* Room Chips & Global Actions */
        .adm-global-bar {
            display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;
        }
        .adm-danger-btn {
            padding: 8px 11px; border-radius: 9px; border: none;
            font-size: 11.5px; font-weight: 800; cursor: pointer;
        }
        .adm-danger-btn.warn { background: #f59e0b; color: #1c1917; }
        .adm-danger-btn.red { background: #dc2626; color: #fff; }
        .adm-room-grid {
            display: flex; flex-wrap: wrap; gap: 7px;
        }
        .adm-room-chip {
            padding: 7px 11px; border-radius: 9px;
            border: 1px solid rgba(255,255,255,0.14);
            background: rgba(255,255,255,0.05); color: #e2e8f0;
            font-size: 12px; font-weight: 700; cursor: pointer;
        }
        .adm-room-chip.active {
            background: #10b981; color: #052e16; border-color: #10b981;
        }

        /* Chat Inspector & Filters */
        .adm-filter-tabs {
            display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;
            margin: 10px 0;
        }
        .adm-ftab {
            padding: 7px 4px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
            background: rgba(255,255,255,0.04); color: #94a3b8;
            font-size: 11.5px; font-weight: 700; cursor: pointer; text-align: center;
        }
        .adm-ftab.active {
            background: rgba(56,189,248,0.2); color: #38bdf8; border-color: #38bdf8;
        }
        .adm-load-more-btn {
            width: 100%; padding: 9px; border-radius: 9px;
            border: 1px dashed rgba(56,189,248,0.5);
            background: rgba(56,189,248,0.1); color: #38bdf8;
            font-size: 12px; font-weight: 800; cursor: pointer; margin-bottom: 10px;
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
        const uSnap = await getDocs(collection(db, "novahub_accounts"));
        addReads(uSnap.size || 1);
        cachedUsers = [];
        uSnap.forEach(d => cachedUsers.push({ id: d.id, ...d.data() }));
        if ($('adm-user-count')) $('adm-user-count').innerText = String(cachedUsers.length);
        renderUserCards();
    } catch (e) {
        if (usersBox) usersBox.innerHTML = `<div style="color:#f87171;font-size:12.5px;">Failed to load users.</div>`;
    }

    try {
        const rSnap = await getDocs(collection(db, "novahub_all_rooms"));
        addReads(rSnap.size || 1);
        const roomSet = new Set();
        rSnap.forEach(d => roomSet.add(d.id));
        cachedUsers.forEach(u => {
            if (Array.isArray(u.savedRooms)) {
                u.savedRooms.forEach(r => { if (r && r.id) roomSet.add(r.id); });
            }
        });
        cachedRooms = Array.from(roomSet);
        if ($('adm-room-count')) $('adm-room-count').innerText = String(cachedRooms.length);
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
        const rawPass = u.plainPassword || u.password || u.pass || "(Hashed / Not set)";
        const passDisplay = escapeHtml(String(rawPass));
        const createdStr = formatMetaDate(u.createdAt || u.registeredAt || u.joinedAt);
        const lastLoginStr = formatMetaDate(u.lastLoginAt || u.lastSeen || u.updatedAt);

        return `
            <div class="adm-user-card" data-uid="${escapeHtml(uid)}">
                <div class="adm-user-header">
                    <div class="adm-user-name">👤 ${uName}</div>
                    <button type="button" class="adm-del-btn" data-act="del-user" data-uid="${escapeHtml(uid)}">🗑️ Delete ID</button>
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
            </div>
        `;
    }).join("");

    box.querySelectorAll('button[data-act]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const act = btn.getAttribute('data-act');
            const uid = btn.getAttribute('data-uid');
            if (!uid) return;

            if (act === 'del-user') {
                if (!confirm(`Permanently delete User ID "${uid}"?`)) return;
                btn.innerText = "Deleting...";
                try {
                    await deleteDoc(doc(db, "novahub_accounts", uid));
                    cachedUsers = cachedUsers.filter(x => String(x.id) !== uid);
                    if ($('adm-user-count')) $('adm-user-count').innerText = String(cachedUsers.length);
                    renderUserCards();
                    showQuickToast(`🗑️ User ID ${uid} deleted!`);
                } catch (e) {
                    btn.innerText = "🗑️ Delete ID";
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

                    const data = { ...oldSnap.data(), accountCode: cleanNew };
                    await setDoc(doc(db, "novahub_accounts", cleanNew), data);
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
                    const hashed = await hashNovaPassword(cleanPass, uid);
                    await updateDoc(doc(db, "novahub_accounts", uid), {
                        passwordHash: hashed,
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

    box.innerHTML = cachedRooms.map(r => `
        <button type="button" class="adm-room-chip ${r === activeRoomName ? 'active' : ''}" data-room="${escapeHtml(r)}">
            🔑 ${escapeHtml(r)}
        </button>
    `).join("");

    box.querySelectorAll('.adm-room-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const r = chip.getAttribute('data-room');
            currentLoadLimit = 20;
            currentFilter = "all";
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
    if (titleEl) titleEl.innerText = `🕵️ Chat: ${roomName} (Showing up to ${limitCount})`;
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

function renderFilteredMessages() {
    const msgList = $('adm-msgs-list');
    if (!msgList) return;

    document.querySelectorAll('.adm-ftab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-filter') === currentFilter);
    });

    const filtered = activeRoomMessages.filter(m => {
        if (currentFilter === "media") {
            return ["image", "video", "audio", "voice", "file", "document"].includes(m.type) || !!m.mediaUrl || !!m.fileUrl;
        }
        if (currentFilter === "location") {
            return m.type === "location" || m.type === "live_location" || !!m.mapUrl;
        }
        if (currentFilter === "deleted") {
            return m.isDeletedEveryone === true || (Array.isArray(m.deletedFor) && m.deletedFor.length > 0);
        }
        return true;
    });

    if (!filtered.length) {
        msgList.innerHTML = `<div style="color:#94a3b8;font-size:12.5px;text-align:center;padding:16px;">No messages in "${currentFilter}" filter.</div>`;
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

    // Hide old cluttered inner children while keeping overlay container intact
    Array.from(godOverlay.children).forEach(ch => { ch.style.display = 'none'; });

    const root = document.createElement('div');
    root.id = 'nova-clean-admin-root';
    root.innerHTML = `
        <div class="adm-topbar">
            <div class="adm-title">🛡️ Master Admin Panel</div>
            <button type="button" class="adm-exit-btn" id="adm-close-overlay-btn">EXIT</button>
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
            </div>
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

    bindClick('adm-refresh-all', () => fetchUsersAndRooms());

    bindClick('adm-load-older-btn', () => {
        if (!activeRoomName) return;
        loadRoomMessages(activeRoomName, currentLoadLimit + 30);
    });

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

setInterval(mountCleanAdminPanel, 800);
