// ============================================================================
// NOVAMESSENGER DEDICATED ADMIN / GOD MODE MODULE (public/admin.js)
// ============================================================================
import {
    db, $, bindClick, showQuickToast,
    doc, getDocs, deleteDoc, collection
} from "./chat-shared.js";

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

        // 1. Har Registered User card mein "Delete ID" button jodein
        const userListBox = $('god-users-list') || godOverlay;
        const candidates = userListBox.querySelectorAll('div, li');
        candidates.forEach(box => {
            if (box.dataset.godUserEnhanced) return;
            const txt = (box.textContent || '').trim();
            if (!txt.includes('SHA-256 Protected')) return;
            const idMatch = txt.match(/ID:\s*([a-zA-Z0-9_@.-]+)/);
            if (!idMatch || !idMatch[1]) return;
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

        // 2. Purge Deleted aur Wipe Chat buttons ko working banayein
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
