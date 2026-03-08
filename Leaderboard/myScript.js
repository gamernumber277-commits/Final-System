// Get game from URL parameter (default to maze)
const urlParams = new URLSearchParams(window.location.search);
const requestedGame = (urlParams.get('game') || 'maze').toLowerCase();
const currentGame = (requestedGame === 'platform' || requestedGame === 'maze') ? requestedGame : 'maze';
const isMazeLeaderboard = currentGame === 'maze';
const fromAdmin = urlParams.get('from') === 'admin';
let canManageEntries = false;
const showLeaderboardNotice = (() => {
    let overlay = null;
    let titleEl = null;
    let bodyEl = null;
    let okBtn = null;
    const ensureUi = () => {
        if (overlay) return;
        overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.display = 'none';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.zIndex = '2300';
        overlay.style.background = 'rgba(8, 18, 35, 0.65)';
        overlay.style.backdropFilter = 'blur(2px)';
        overlay.style.padding = '16px';

        const card = document.createElement('div');
        card.style.width = 'min(430px, 95vw)';
        card.style.background = 'linear-gradient(180deg, rgba(245,248,255,0.98), rgba(233,241,253,0.98))';
        card.style.border = '1px solid rgba(74, 111, 165, 0.6)';
        card.style.borderRadius = '12px';
        card.style.boxShadow = '0 20px 36px rgba(0, 0, 0, 0.28)';
        card.style.padding = '14px';
        card.style.color = '#1a3353';

        titleEl = document.createElement('div');
        titleEl.style.fontSize = '16px';
        titleEl.style.fontWeight = '700';
        titleEl.style.marginBottom = '8px';
        titleEl.style.color = '#204c84';

        bodyEl = document.createElement('div');
        bodyEl.style.fontSize = '14px';
        bodyEl.style.lineHeight = '1.45';
        bodyEl.style.whiteSpace = 'pre-wrap';

        const actions = document.createElement('div');
        actions.style.marginTop = '12px';
        actions.style.display = 'flex';
        actions.style.justifyContent = 'flex-end';

        okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.textContent = 'OK';
        okBtn.style.border = '1px solid rgba(75, 127, 197, 0.65)';
        okBtn.style.background = 'rgba(67, 138, 236, 0.2)';
        okBtn.style.color = '#1a3353';
        okBtn.style.borderRadius = '8px';
        okBtn.style.padding = '7px 14px';
        okBtn.style.cursor = 'pointer';

        actions.appendChild(okBtn);
        card.appendChild(titleEl);
        card.appendChild(bodyEl);
        card.appendChild(actions);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
    };

    return (message, title = 'Notice') => new Promise((resolve) => {
        ensureUi();
        titleEl.textContent = title;
        bodyEl.textContent = String(message || '');
        overlay.style.display = 'flex';
        okBtn.focus();

        const close = () => {
            overlay.style.display = 'none';
            okBtn.removeEventListener('click', onOk);
            overlay.removeEventListener('click', onOverlay);
            document.removeEventListener('keydown', onEsc);
            resolve();
        };
        const onOk = () => close();
        const onOverlay = (event) => {
            if (event.target === overlay) close();
        };
        const onEsc = (event) => {
            if (event.key === 'Escape') close();
        };
        okBtn.addEventListener('click', onOk);
        overlay.addEventListener('click', onOverlay);
        document.addEventListener('keydown', onEsc);
    });
})();

function showLeaderboardConfirm(message, title = 'Confirm') {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.zIndex = '2310';
        overlay.style.background = 'rgba(8, 18, 35, 0.65)';
        overlay.style.backdropFilter = 'blur(2px)';
        overlay.style.padding = '16px';

        const card = document.createElement('div');
        card.style.width = 'min(430px, 95vw)';
        card.style.background = 'linear-gradient(180deg, rgba(245,248,255,0.98), rgba(233,241,253,0.98))';
        card.style.border = '1px solid rgba(74, 111, 165, 0.6)';
        card.style.borderRadius = '12px';
        card.style.boxShadow = '0 20px 36px rgba(0, 0, 0, 0.28)';
        card.style.padding = '14px';
        card.style.color = '#1a3353';

        const titleEl = document.createElement('div');
        titleEl.textContent = title;
        titleEl.style.fontSize = '16px';
        titleEl.style.fontWeight = '700';
        titleEl.style.marginBottom = '8px';
        titleEl.style.color = '#204c84';

        const bodyEl = document.createElement('div');
        bodyEl.textContent = String(message || '');
        bodyEl.style.fontSize = '14px';
        bodyEl.style.lineHeight = '1.45';
        bodyEl.style.whiteSpace = 'pre-wrap';

        const actions = document.createElement('div');
        actions.style.marginTop = '12px';
        actions.style.display = 'flex';
        actions.style.justifyContent = 'flex-end';
        actions.style.gap = '8px';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.style.border = '1px solid rgba(74, 111, 165, 0.5)';
        cancelBtn.style.background = 'rgba(58, 87, 129, 0.12)';
        cancelBtn.style.color = '#1a3353';
        cancelBtn.style.borderRadius = '8px';
        cancelBtn.style.padding = '7px 12px';
        cancelBtn.style.cursor = 'pointer';

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.textContent = 'Remove';
        okBtn.style.border = '1px solid rgba(190, 70, 70, 0.6)';
        okBtn.style.background = 'rgba(207, 72, 72, 0.2)';
        okBtn.style.color = '#5c1717';
        okBtn.style.borderRadius = '8px';
        okBtn.style.padding = '7px 12px';
        okBtn.style.cursor = 'pointer';

        const close = (value) => {
            cancelBtn.removeEventListener('click', onCancel);
            okBtn.removeEventListener('click', onOk);
            overlay.removeEventListener('click', onOverlay);
            document.removeEventListener('keydown', onEsc);
            overlay.remove();
            resolve(value);
        };
        const onCancel = () => close(false);
        const onOk = () => close(true);
        const onOverlay = (event) => {
            if (event.target === overlay) close(false);
        };
        const onEsc = (event) => {
            if (event.key === 'Escape') close(false);
        };

        cancelBtn.addEventListener('click', onCancel);
        okBtn.addEventListener('click', onOk);
        overlay.addEventListener('click', onOverlay);
        document.addEventListener('keydown', onEsc);

        actions.appendChild(cancelBtn);
        actions.appendChild(okBtn);
        card.appendChild(titleEl);
        card.appendChild(bodyEl);
        card.appendChild(actions);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        cancelBtn.focus();
    });
}

// Current user data
let currentUser = null;
let currentUserIdNumber = '';

// Fetch user session
async function fetchUserSession() {
    try {
        const response = await fetch('../Login/session_user.php', { credentials: 'include' });
        const data = await response.json();
        if (data.ok) {
            currentUser = data.username;
            currentUserIdNumber = data.user_id_number || '';
        }
    } catch (e) {
        console.log('Not logged in');
    }
}

// Fetch leaderboard data from API
async function fetchLeaderboard() {
    try {
        const response = await fetch(`leaderboard_api.php?action=get&game=${currentGame}`, { credentials: 'include' });
        const data = await response.json();
        if (data.ok && data.leaderboard) {
            return data;
        }
    } catch (e) {
        console.error('Failed to fetch leaderboard:', e);
    }
    return { leaderboard: [], can_manage: false };
}

async function deleteEntry(entryId) {
    const body = new URLSearchParams();
    body.set('id', String(entryId));

    const response = await fetch(`leaderboard_api.php?action=delete&game=${currentGame}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
    });
    return response.json();
}

// Render table with database data
async function renderTable(filter = "") {
    const tableBody = document.getElementById('tableBody');
    const timeHeader = document.getElementById('timeHeader');
    const actionHeader = document.getElementById('actionHeader');
    const showAdminActions = canManageEntries;

    if (actionHeader) {
        actionHeader.classList.toggle('hidden', !showAdminActions);
    }
    if (timeHeader) {
        timeHeader.innerText = isMazeLeaderboard ? 'TIME / BOOKS' : 'TIME / POINTS';
    }
    tableBody.innerHTML = `<tr><td colspan="${showAdminActions ? 5 : 4}">Loading...</td></tr>`;
    
    const leaderboardData = await fetchLeaderboard();
    canManageEntries = !!leaderboardData.can_manage;
    const allowDelete = canManageEntries;
    if (actionHeader) {
        actionHeader.classList.toggle('hidden', !allowDelete);
    }

    const leaderboard = Array.isArray(leaderboardData.leaderboard) ? leaderboardData.leaderboard : [];
    tableBody.innerHTML = "";
    
    const filteredData = leaderboard.filter(row => 
        row.username.toLowerCase().includes(filter.toLowerCase())
    );
    
    filteredData.forEach((row, index) => {
        const timeDisplay = isMazeLeaderboard && row.level_reached !== null && row.level_reached !== undefined
            ? `${row.time_recorded} | ${row.level_reached} books`
            : `${row.time_recorded} | ${(Number(row.score_points || 0))} pts`;
        const tr = document.createElement('tr');
        const actionCell = allowDelete
            ? `<td><button type="button" class="remove-entry-btn" data-id="${row.id}">Remove</button></td>`
            : '';
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${row.username}</td>
            <td>${row.display_id || row.user_id_number || row.user_id || ''}</td>
            <td>${timeDisplay}</td>
            ${actionCell}
        `;
        tableBody.appendChild(tr);
    });
    
    if (filteredData.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="${allowDelete ? 5 : 4}">No records yet. Play the game to set a time!</td></tr>`;
    }
}

// Search functionality
const searchInput = document.getElementById('searchInput');
searchInput.onkeyup = () => {
    renderTable(searchInput.value);
};

document.querySelectorAll('.game-top-nav-btn[data-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
        const game = btn.dataset.game;
        const next = new URLSearchParams();
        next.set('game', game);
        if (canManageEntries) next.set('from', 'admin');
        window.location.href = `leaderboard.html?${next.toString()}`;
    });
});

document.getElementById('tableBody').addEventListener('click', async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.classList.contains('remove-entry-btn')) {
        return;
    }
    if (!canManageEntries) {
        return;
    }

    const entryId = Number(target.dataset.id || 0);
    if (!entryId) {
        return;
    }

    const ok = await showLeaderboardConfirm('Remove this leaderboard entry?', 'Delete Entry');
    if (!ok) {
        return;
    }

    target.setAttribute('disabled', 'true');
    const result = await deleteEntry(entryId);
    if (!result.ok) {
        await showLeaderboardNotice(result.error || 'Failed to remove leaderboard entry.', 'Delete Failed');
    }
    await renderTable(searchInput.value);
});

const exitBtn = document.getElementById('exitBtn');
if (exitBtn) {
    exitBtn.addEventListener('click', () => {
        window.location.href = canManageEntries ? '../Admin/test.html' : '../Home/home.html';
    });
}

// Initialize
fetchUserSession().then(() => {
    renderTable();
});
