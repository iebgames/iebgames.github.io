/* ==========================================================
   IEB Studio — Web Storefront & IEB Store Integration
   ========================================================== */

const SUPABASE_URL = 'https://mnrxnzvhirpxigivgkmz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TNKUrTd_4AJieSxWzW1qmQ_Yu-mrpHp';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const IEB_STORE_RELEASES = {
    pc: {
        url: 'https://github.com/iebgames/iebstore/releases/download/1.0.0/IEB_Store_Setup.exe',
        file: 'IEB_Store_Setup.exe',
        label: 'Download IEB Store (PC)'
    },
    mobile: {
        url: 'https://github.com/iebgames/iebstore/releases/download/1.0.0/IEB_Store.apk',
        file: 'IEB_Store.apk',
        label: 'Download IEB Store (APK)'
    }
};

const PROFANITIES = [
    'amk', 'aq', 'mk', 'oç', 'oc', 'piç', 'pic', 'siktir', 'sik', 'yarrak', 'yarak', 'göt', 'got', 'orospu',
    'kahpe', 'pezevenk', 'gavat', 'ibne', 'puşt', 'pust', 'sürtük', 'surtuk', 'mal', 'salak', 'aptal', 'gerizekalı',
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dick', 'pussy', 'whore', 'slut', 'idiot', 'moron', 'stfu', 'wtf'
];

const IC = {
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    like: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>',
    dislike: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>'
};

const S = {
    user: null,
    profile: null,
    apps: [],
    ratings: {},
    searchQuery: '',
    platformFilter: 'all',
    sortBy: 'newest',
    storePlatform: 'pc',
    selectedAppId: null,
    currentView: 'home',
    lightboxMedia: [],
    lightboxIdx: 0,
    reviews: [],
    reviewReactions: {},
    reviewReplies: {},
    userRatingsMap: {},
    myRating: 0,
    filterProfanity: true,
    reviewFilterStars: '',
    reviewSort: 'newest',
    authMode: 'login',
    pendingEmail: '',
    dropdownOpen: false,
    downloadingApp: false
};

// ==================== Utilities ====================
function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toast(msg, type = 'info') {
    const container = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(14px)';
        setTimeout(() => el.remove(), 240);
    }, 3200);
}

function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let val = bytes;
    while (val >= 1024 && i < units.length - 1) {
        val /= 1024;
        i++;
    }
    return `${val.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function timeAgo(d) {
    const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
    if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function isNew(d) {
    return (Date.now() - new Date(d).getTime()) < 7 * 86400000;
}

function starSvg(filled) {
    return `<svg class="star-svg" viewBox="0 0 24 24" fill="${filled ? '#FDE100' : 'none'}" stroke="${filled ? '#FDE100' : '#52525b'}" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
}

function starsHtml(rating) {
    let h = '';
    const rounded = Math.round(rating || 0);
    for (let i = 1; i <= 5; i++) h += starSvg(i <= rounded);
    return h;
}

function isVerifiedUser(username) {
    if (!username) return false;
    const clean = username.trim().toLowerCase();
    return clean === 'icy_turco' || clean === 'efe cavdar';
}

function verifiedBadgeHtml(username) {
    if (!isVerifiedUser(username)) return '';
    return `<span title="Verified" style="display:inline-flex;align-items:center;color:#0099DF;margin-left:3px">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M22.5 12.5c0-1.58-.8-2.97-2-3.8 0-1.78-.9-3.37-2.3-4.3-.9-.6-2-.9-3.2-.9-1.2 0-2.3.3-3.2.9-1.4.9-2.3 2.5-2.3 4.3-1.2.8-2 2.2-2 3.8 0 1.8.9 3.4 2.3 4.3.9.6 2 .9 3.2.9 1.2 0 2.3-.3 3.2-.9 1.4-.9 2.3-2.5 2.3-4.3 1.2-.8 2-2.2 2-3.8zm-11.8 3.7l-4.2-4.2 1.4-1.4 2.8 2.8 6.8-6.8 1.4 1.4-8.2 8.2z"/></svg>
    </span>`;
}

function censorProfanity(text) {
    if (!text || !S.filterProfanity) return text || '';
    let result = text;
    for (const word of PROFANITIES) {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|\\s|[.,!?;:()"])${escaped}($|\\s|[.,!?;:()"])`, 'gi');
        result = result.replace(regex, (m, p1, p2) => p1 + '*'.repeat(word.length) + p2);
    }
    return result;
}

function safeLogo(url, cls = 'app-card-logo') {
    const fallback = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2352525b' stroke-width='1.5'><rect x='3' y='3' width='18' height='18' rx='3'/><path d='M12 8v8M8 12h8'/></svg>`;
    if (!url || !url.trim()) return `<img src="${fallback}" class="${cls}" alt="App logo">`;
    return `<img src="${esc(url)}" class="${cls}" alt="App logo" onerror="this.onerror=null;this.src='${fallback}'">`;
}

function safeAvatar(url, cls = 'avatar-sm') {
    const fallback = `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2'><path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/><circle cx='12' cy='7' r='4'/></svg>`;
    if (!url || !url.trim()) return `<img src="${fallback}" class="${cls}" alt="Avatar">`;
    return `<img src="${esc(url)}" class="${cls}" alt="Avatar" onerror="this.onerror=null;this.src='${fallback}'">`;
}

// ==================== Modals & View Switching ====================
function setModalOpen(el, open, sourceEl = null) {
    if (!el) return;
    const inner = el.querySelector('.modal-box, .cmd-box, .lightbox-body');
    if (inner && open && sourceEl && typeof sourceEl.getBoundingClientRect === 'function') {
        const sr = sourceEl.getBoundingClientRect();
        const cx = window.innerWidth * 0.5;
        const cy = window.innerHeight * 0.5;
        const dx = (sr.left + sr.width * 0.5) - cx;
        const dy = (sr.top + sr.height * 0.5) - cy;
        inner.style.setProperty('--from-dx', `${dx.toFixed(1)}px`);
        inner.style.setProperty('--from-dy', `${dy.toFixed(1)}px`);
    } else if (inner && !open) {
        inner.style.setProperty('--from-dx', '0px');
        inner.style.setProperty('--from-dy', '16px');
    }
    el.classList.toggle('open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
}

const VIEW_ORDER = { home: 0, explore: 1, detail: 2 };

function updateNavIndicator() {
    const ind = document.getElementById('nav-indicator');
    const active = document.querySelector('#nav-links .nav-link.active');
    if (!ind || !active) return;
    ind.style.width = `${active.offsetWidth}px`;
    ind.style.transform = `translate3d(${active.offsetLeft - 4}px, 0, 0)`;
}

function updateFilterIndicator() {
    const ind = document.getElementById('filter-indicator');
    const active = document.querySelector('#platform-filters .filter-pill.active');
    if (!ind || !active || !active.offsetWidth) return;
    ind.style.width = `${active.offsetWidth}px`;
    ind.style.transform = `translate3d(${active.offsetLeft - 3}px, 0, 0)`;
}

function switchView(viewName, scrollToId = null) {
    const prevOrder = VIEW_ORDER[S.currentView] ?? 0;
    const nextOrder = VIEW_ORDER[viewName] ?? 0;
    const goingBack = nextOrder < prevOrder;

    S.currentView = viewName;
    document.querySelectorAll('.page-view').forEach(v => {
        v.classList.remove('active', 'dir-left');
    });
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        if (goingBack) targetView.classList.add('dir-left');
        targetView.classList.add('active');
    }

    document.querySelectorAll('[data-view-link]').forEach(link => {
        const target = link.dataset.viewLink;
        link.classList.toggle('active', target === viewName || (viewName === 'detail' && target === 'explore'));
    });
    updateNavIndicator();
    if (viewName === 'explore') {
        requestAnimationFrame(updateFilterIndicator);
    }

    if (scrollToId) {
        setTimeout(() => {
            document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
    } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

let confirmCb = null;
function showConfirm(title, text, onConfirm) {
    confirmCb = onConfirm;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-text').textContent = text;
    setModalOpen(document.getElementById('confirm-modal'), true);
}

// ==================== Auth & Session ====================
async function checkSession() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
        S.user = session.user;
        await loadProfile();
    }
    renderNavAuth();
}

async function loadProfile() {
    if (!S.user) return;
    const { data } = await sb.from('profiles').select('*').eq('id', S.user.id).single();
    if (data) {
        S.profile = data;
    } else {
        const username = S.user.user_metadata?.username || S.user.email.split('@')[0];
        const { data: created } = await sb.from('profiles').upsert({ id: S.user.id, username }).select().single();
        S.profile = created;
    }
}

function renderNavAuth() {
    const area = document.getElementById('nav-auth-area');
    if (!S.user) {
        area.innerHTML = `
            <button class="btn btn-outline btn-sm" id="open-auth-btn">Sign In</button>
            <div class="auth-inline-card" id="auth-inline-card" aria-hidden="true"></div>
        `;
        document.getElementById('open-auth-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            const card = document.getElementById('auth-inline-card');
            if (card?.classList.contains('open')) closeAuthModal();
            else openAuthModal('login');
        });
        return;
    }

    const name = S.profile?.username || S.user.email.split('@')[0];
    area.innerHTML = `
        <button class="user-pill" id="user-menu-btn">
            ${safeAvatar(S.profile?.avatar_url, 'user-pill-avatar')}
            <span>${esc(name)}</span>
            ${verifiedBadgeHtml(name)}
        </button>
        <div class="user-dropdown ${S.dropdownOpen ? 'open' : ''}" id="user-dropdown">
            <div class="dropdown-header">
                <div class="dropdown-name">${esc(name)} ${verifiedBadgeHtml(name)}</div>
                <div class="dropdown-email">${esc(S.user.email)}</div>
            </div>
            <button class="dropdown-item" id="open-profile-btn">Account Settings</button>
            <button class="dropdown-item danger" id="logout-btn">Sign Out</button>
        </div>
    `;

    document.getElementById('user-menu-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        S.dropdownOpen = !S.dropdownOpen;
        document.getElementById('user-dropdown').classList.toggle('open', S.dropdownOpen);
    });
    document.getElementById('open-profile-btn').addEventListener('click', () => {
        S.dropdownOpen = false;
        renderNavAuth();
        openProfileModal();
    });
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
}

function closeAuthModal() {
    const inline = document.getElementById('auth-inline-card');
    if (inline) {
        inline.classList.remove('open');
        inline.setAttribute('aria-hidden', 'true');
    }
    setModalOpen(document.getElementById('auth-modal'), false);
}

function openAuthModal(mode = 'login') {
    S.authMode = mode;
    const inline = document.getElementById('auth-inline-card');
    const modal = document.getElementById('auth-modal');
    const box = inline || document.getElementById('auth-modal-content');

    if (mode === 'login') {
        box.innerHTML = `
            <button class="modal-close" id="close-auth-modal" aria-label="Close">${IC.close}</button>
            <h3 class="modal-title">Sign In</h3>
            <p class="modal-subtext">Use your IEB Store account to rate and review apps.</p>
            <form id="login-form">
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" name="email" class="form-input" placeholder="you@example.com" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <input type="password" name="password" class="form-input" placeholder="Password" required>
                </div>
                <button type="submit" class="btn btn-blue btn-md" style="width:100%">Sign In</button>
            </form>
            <div class="auth-switch">Don't have an account?<button type="button" id="switch-to-register">Create one</button></div>
        `;
        box.querySelector('#login-form').addEventListener('submit', handleLogin);
        box.querySelector('#switch-to-register').addEventListener('click', (e) => {
            e.stopPropagation();
            openAuthModal('register');
        });
    } else if (mode === 'register') {
        box.innerHTML = `
            <button class="modal-close" id="close-auth-modal" aria-label="Close">${IC.close}</button>
            <h3 class="modal-title">Create Account</h3>
            <p class="modal-subtext">One account works across IEB Studio and IEB Store.</p>
            <form id="register-form">
                <div class="form-group">
                    <label class="form-label">Username</label>
                    <input type="text" name="username" class="form-input" placeholder="username" minlength="2" maxlength="32" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" name="email" class="form-input" placeholder="you@example.com" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Password</label>
                    <input type="password" name="password" class="form-input" placeholder="Minimum 6 characters" minlength="6" required>
                </div>
                <button type="submit" class="btn btn-blue btn-md" style="width:100%">Create Account</button>
            </form>
            <div class="auth-switch">Already have an account?<button type="button" id="switch-to-login">Sign In</button></div>
        `;
        box.querySelector('#register-form').addEventListener('submit', handleRegister);
        box.querySelector('#switch-to-login').addEventListener('click', (e) => {
            e.stopPropagation();
            openAuthModal('login');
        });
    } else if (mode === 'verify') {
        box.innerHTML = `
            <button class="modal-close" id="close-auth-modal" aria-label="Close">${IC.close}</button>
            <h3 class="modal-title">Verify Email</h3>
            <p class="modal-subtext">Enter the 8-digit verification code sent to <strong>${esc(S.pendingEmail)}</strong>.</p>
            <form id="verify-form">
                <div class="otp-grid">
                    ${Array.from({ length: 8 }).map((_, i) => `<input type="text" class="otp-input" maxlength="1" inputmode="numeric" data-idx="${i}">`).join('')}
                </div>
                <button type="submit" class="btn btn-blue btn-md" style="width:100%">Verify &amp; Sign In</button>
            </form>
            <div class="auth-switch"><button type="button" id="switch-to-login">Back to Sign In</button></div>
        `;
        const inputs = box.querySelectorAll('.otp-input');
        inputs.forEach((inp, idx) => {
            inp.addEventListener('input', () => {
                if (inp.value && idx < 7) inputs[idx + 1].focus();
            });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !inp.value && idx > 0) inputs[idx - 1].focus();
            });
            inp.addEventListener('paste', (e) => {
                const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 8);
                if (pasted) {
                    e.preventDefault();
                    pasted.split('').forEach((ch, i) => { if (inputs[i]) inputs[i].value = ch; });
                    if (inputs[Math.min(pasted.length, 7)]) inputs[Math.min(pasted.length, 7)].focus();
                }
            });
        });
        box.querySelector('#verify-form').addEventListener('submit', handleVerify);
        box.querySelector('#switch-to-login').addEventListener('click', (e) => {
            e.stopPropagation();
            openAuthModal('login');
        });
    }

    box.querySelector('#close-auth-modal').addEventListener('click', (e) => {
        e.stopPropagation();
        closeAuthModal();
    });
    if (inline) {
        if (!inline.dataset.stopProp) {
            inline.dataset.stopProp = '1';
            inline.addEventListener('click', (e) => e.stopPropagation());
        }
        inline.classList.add('open');
        inline.setAttribute('aria-hidden', 'false');
    } else {
        setModalOpen(modal, true);
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const f = e.target;
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;
    const { data, error } = await sb.auth.signInWithPassword({
        email: f.email.value.trim(),
        password: f.password.value
    });
    btn.disabled = false;
    if (error) {
        toast(error.message, 'error');
        return;
    }
    S.user = data.user;
    await loadProfile();
    closeAuthModal();
    renderNavAuth();
    toast('Signed in successfully!', 'success');
    if (S.selectedAppId) {
        await loadReviews(S.selectedAppId);
        renderDetailReviews();
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const f = e.target;
    const username = f.username.value.trim();
    const email = f.email.value.trim().toLowerCase();
    const password = f.password.value;
    const btn = f.querySelector('button[type="submit"]');
    btn.disabled = true;

    const { data: existingUser } = await sb.from('profiles').select('id').eq('username', username).maybeSingle();
    if (existingUser) {
        btn.disabled = false;
        toast('This username is already taken.', 'error');
        return;
    }

    const { data: existingEmail } = await sb.from('profiles').select('id').eq('email', email).maybeSingle();
    if (existingEmail) {
        btn.disabled = false;
        toast('This email is already registered. Please sign in.', 'error');
        return;
    }

    const { error } = await sb.auth.signUp({ email, password, options: { data: { username } } });
    btn.disabled = false;
    if (error) {
        toast(error.message, 'error');
        return;
    }

    S.pendingEmail = email;
    toast('Verification code sent to your email.', 'success');
    openAuthModal('verify');
}

async function handleVerify(e) {
    e.preventDefault();
    const token = Array.from(document.querySelectorAll('.otp-input')).map(i => i.value).join('');
    if (token.length < 8) {
        toast('Please enter the 8-digit verification code.', 'error');
        return;
    }
    const { data, error } = await sb.auth.verifyOtp({ email: S.pendingEmail, token, type: 'email' });
    if (error) {
        toast('Invalid or expired verification code.', 'error');
        return;
    }
    S.user = data.user;
    await loadProfile();
    closeAuthModal();
    renderNavAuth();
    toast('Account verified and signed in!', 'success');
    if (S.selectedAppId) {
        await loadReviews(S.selectedAppId);
        renderDetailReviews();
    }
}

async function handleLogout() {
    await sb.auth.signOut();
    S.user = null;
    S.profile = null;
    S.dropdownOpen = false;
    renderNavAuth();
    toast('Signed out.');
    if (S.selectedAppId) {
        await loadReviews(S.selectedAppId);
        renderDetailReviews();
    }
}

function openProfileModal() {
    if (!S.user) return;
    const modal = document.getElementById('profile-modal');
    const box = document.getElementById('profile-modal-content');
    box.innerHTML = `
        <button class="modal-close" id="close-profile-modal" aria-label="Close">${IC.close}</button>
        <h3 class="modal-title">Account Settings</h3>
        <p class="modal-subtext">${esc(S.user.email)}</p>
        <form id="profile-form">
            <div class="form-group">
                <label class="form-label">Username</label>
                <input type="text" name="username" class="form-input" value="${esc(S.profile?.username || '')}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Avatar URL</label>
                <input type="url" name="avatar_url" class="form-input" value="${esc(S.profile?.avatar_url || '')}" placeholder="https://...">
            </div>
            <button type="submit" class="btn btn-white btn-md" style="width:100%">Save Changes</button>
        </form>
    `;
    box.querySelector('#close-profile-modal').addEventListener('click', () => setModalOpen(modal, false));
    box.querySelector('#profile-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = e.target.username.value.trim();
        const avatar_url = e.target.avatar_url.value.trim() || null;
        if (!username) return;
        const { error } = await sb.from('profiles').update({ username, avatar_url }).eq('id', S.user.id);
        if (error) {
            toast(error.message, 'error');
            return;
        }
        await loadProfile();
        renderNavAuth();
        setModalOpen(modal, false);
        toast('Profile updated!', 'success');
    });
    setModalOpen(modal, true);
}

// ==================== IEB Store Hero Downloader ====================
function updateStoreHeroButton() {
    const cfg = IEB_STORE_RELEASES[S.storePlatform] || IEB_STORE_RELEASES.pc;
    const btn = document.getElementById('download-store-btn');
    const label = document.getElementById('download-store-label');
    const fileLabel = document.getElementById('store-file-label');
    if (btn) btn.href = cfg.url;
    if (label) label.textContent = cfg.label;
    if (fileLabel) fileLabel.textContent = cfg.file;
}

// ==================== Apps Loading & Downloads ====================
async function loadApps() {
    const { data, error } = await sb
        .from('apps')
        .select('*,app_media(*),app_files(*)')
        .order('created_at', { ascending: false });

    if (error) {
        document.getElementById('apps-grid').innerHTML = `<div class="empty-state"><p>Failed to load apps: ${esc(error.message)}</p></div>`;
        return;
    }

    S.apps = data || [];

    const { data: ratings } = await sb.from('app_ratings').select('*');
    S.ratings = {};
    if (ratings) ratings.forEach(r => { S.ratings[r.app_id] = r; });

    updateFilterCounts();
    updateFooterMeta();
    renderAppsGrid();
    renderHomeFeatured();
    handleHashRoute();
}

function updateFilterCounts() {
    const allCount = S.apps.length;
    const pcCount = S.apps.filter(a => a.has_pc).length;
    const mobCount = S.apps.filter(a => a.has_mobile).length;
    const map = { all: `All (${allCount})`, pc: `PC (${pcCount})`, mobile: `Mobile (${mobCount})` };
    document.querySelectorAll('#platform-filters .filter-pill').forEach(p => {
        if (map[p.dataset.filter]) p.textContent = map[p.dataset.filter];
    });
    updateFilterIndicator();
}

function updateFooterMeta() {
    const el = document.getElementById('footer-live-meta');
    if (el) el.textContent = `${S.apps.length} ${S.apps.length === 1 ? 'APP' : 'APPS'} LIVE`;
}

function getWebsiteDirectUrl(app, platform) {
    const key = platform === 'mobile' ? 'web_mobile' : 'web_pc';
    return (app.app_files || []).find(f => f.platform === key)?.file_url || '';
}

async function downloadAppForWeb(app, platform, progressEls) {
    const directUrl = getWebsiteDirectUrl(app, platform);
    if (directUrl) {
        if (S.user) {
            sb.from('downloads').insert({
                app_id: app.id,
                user_id: S.user.id,
                platform,
                status: 'started'
            }).then(() => {});
        }
        window.open(directUrl, '_blank', 'noopener,noreferrer');
        toast(`Opening download for ${app.name}...`, 'success');
        return;
    }

    if (S.downloadingApp) {
        toast('A download is already in progress.', 'error');
        return;
    }

    const files = (app.app_files || []).filter(f => f.platform === platform);
    if (!files.length) {
        toast(`No ${platform === 'mobile' ? 'Android APK' : 'PC'} files available for ${app.name}.`, 'error');
        return;
    }

    if (S.user) {
        sb.from('downloads').insert({
            app_id: app.id,
            user_id: S.user.id,
            platform,
            status: 'started'
        }).then(() => {});
    }

    if (files.length === 1) {
        const f = files[0];
        const a = document.createElement('a');
        a.href = f.file_url;
        a.download = f.file_name.split('/').pop();
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast(`Downloading ${app.name}...`, 'success');
        return;
    }

    if (typeof window.JSZip === 'undefined') {
        toast('ZIP bundler failed to load.', 'error');
        return;
    }

    S.downloadingApp = true;
    const { wrap, fill, text } = progressEls;
    if (wrap) wrap.style.display = 'flex';

    try {
        const zip = new window.JSZip();
        let completed = 0;
        const total = files.length;

        for (const f of files) {
            if (text) text.textContent = `Fetching ${completed + 1} / ${total}: ${f.file_name}`;
            const res = await fetch(f.file_url);
            if (!res.ok) throw new Error(`Failed to fetch ${f.file_name}`);
            const blob = await res.blob();
            zip.file(f.file_name, blob);
            completed++;
            if (fill) fill.style.width = `${Math.round((completed / total) * 85)}%`;
        }

        if (text) text.textContent = 'Compressing ZIP archive...';
        const zipBlob = await zip.generateAsync({ type: 'blob' }, (meta) => {
            if (fill) fill.style.width = `${85 + Math.round(meta.percent * 0.15)}%`;
        });

        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${app.slug || 'app'}-v${app.version}-${platform}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);

        toast(`${app.name} downloaded!`, 'success');
    } catch (err) {
        toast(err.message || 'Download failed.', 'error');
    } finally {
        S.downloadingApp = false;
        setTimeout(() => {
            if (wrap) wrap.style.display = 'none';
            if (fill) fill.style.width = '0%';
        }, 1200);
    }
}

function highlightMatch(text, query) {
    const safe = esc(text || '');
    if (!query) return safe;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark class="search-hl">$1</mark>');
}

function buildAppCardHtml(app, idx = 0, query = '') {
    const r = S.ratings[app.id];
    const hasWebLink = Boolean(getWebsiteDirectUrl(app, 'pc') || getWebsiteDirectUrl(app, 'mobile'));
    const ratingHtml = r && r.review_count > 0
        ? `<span class="card-rating">${starSvg(true)} ${r.avg_rating} <span style="color:var(--text-muted);font-weight:400">(${r.review_count})</span></span>`
        : `<span class="card-rating" style="color:var(--text-muted);font-weight:400">No ratings</span>`;

    const media = (app.app_media || []).slice(0, 2);

    return `
        <article class="app-card spotlight-card tilt-card app-card-stagger" style="animation-delay:${Math.min(idx, 12) * 35}ms" data-app-id="${esc(app.id)}">
            <div class="app-card-top">
                ${safeLogo(app.logo_url, 'app-card-logo')}
                <div class="app-card-title-wrap">
                    <div class="app-card-name-row">
                        <h3 class="app-card-name">${highlightMatch(app.name, query)}</h3>
                        ${isNew(app.created_at) ? '<span class="badge badge-new">NEW</span>' : ''}
                        ${app.is_upcoming ? '<span class="badge badge-upcoming">UPCOMING</span>' : ''}
                        ${!app.is_upcoming && !hasWebLink ? '<span class="badge badge-store-only">IEB Store Exclusive</span>' : ''}
                    </div>
                    <div class="app-card-version">v${esc(app.version)}</div>
                </div>
                <div class="quick-preview-wrap">
                    <span class="card-quick-btn" data-quick-preview="${esc(app.id)}" aria-label="Preview ${esc(app.name)}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    </span>
                    <div class="quick-hover-display">
                        <div style="display:flex;align-items:center;justify-content:space-between">
                            <span style="font-weight:600;font-size:0.84rem">${esc(app.name)}</span>
                            <span class="mono" style="font-size:0.7rem;color:var(--text-muted)">v${esc(app.version)}</span>
                        </div>
                        ${media.length ? `
                            <div class="qhd-shots">
                                ${media.map(m => m.media_type === 'video'
                                    ? `<video src="${esc(m.media_url)}" muted></video>`
                                    : `<img src="${esc(m.media_url)}" alt="Screenshot">`
                                ).join('')}
                            </div>
                        ` : ''}
                        <p class="qhd-desc">${esc(app.description || 'No description provided.')}</p>
                    </div>
                </div>
            </div>
            <p class="app-card-desc">${highlightMatch(app.description || 'No description provided.', query)}</p>
            <div class="app-card-footer">
                <div class="platform-badges">
                    ${app.has_pc ? '<span class="badge badge-platform">PC</span>' : ''}
                    ${app.has_mobile ? '<span class="badge badge-platform">Android</span>' : ''}
                </div>
                ${ratingHtml}
            </div>
        </article>
    `;
}

function bindCardInteractions(container) {
    container.querySelectorAll('.app-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.closest('.quick-preview-wrap')) return;
            openAppDetail(card.dataset.appId);
        });
    });
    bindSpotlightCards();
    bindTiltCards();
}

function renderHomeFeatured() {
    const grid = document.getElementById('home-featured-grid');
    if (!grid) return;
    const featured = S.apps.slice(0, 3);
    if (!featured.length) {
        grid.innerHTML = `<div class="empty-state"><p>No applications published yet.</p></div>`;
        return;
    }
    grid.innerHTML = featured.map((a, i) => buildAppCardHtml(a, i)).join('');
    bindCardInteractions(grid);
    observeGhostGroup(grid, '.app-card');
}

// ==================== Explore Apps Grid ====================
function renderAppsGrid() {
    const grid = document.getElementById('apps-grid');
    const countBadge = document.getElementById('explore-count');
    let apps = [...S.apps];

    if (S.platformFilter === 'pc') {
        apps = apps.filter(a => a.has_pc);
    } else if (S.platformFilter === 'mobile') {
        apps = apps.filter(a => a.has_mobile);
    }

    if (S.searchQuery) {
        const q = S.searchQuery.toLowerCase();
        apps = apps.filter(a =>
            (a.name || '').toLowerCase().includes(q) ||
            (a.description || '').toLowerCase().includes(q)
        );
    }

    if (S.sortBy === 'rated') {
        apps.sort((a, b) => (S.ratings[b.id]?.avg_rating || 0) - (S.ratings[a.id]?.avg_rating || 0));
    } else if (S.sortBy === 'name') {
        apps.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    if (countBadge) countBadge.textContent = String(apps.length);

    if (!apps.length) {
        grid.innerHTML = `<div class="empty-state"><p>${S.searchQuery ? 'No applications match your search.' : 'No applications published yet.'}</p></div>`;
        return;
    }

    grid.innerHTML = apps.map((a, i) => buildAppCardHtml(a, i, S.searchQuery)).join('');
    bindCardInteractions(grid);
}

// ==================== Quick-Preview Drawer (#3) ====================
function openQuickPreview(appId) {
    const app = S.apps.find(a => a.id === appId);
    if (!app) return;
    const drawer = document.getElementById('quick-preview-drawer');
    const content = document.getElementById('quick-preview-content');
    const r = S.ratings[app.id];
    const media = (app.app_media || []).slice(0, 3);
    const webPcUrl = getWebsiteDirectUrl(app, 'pc');
    const webMobileUrl = getWebsiteDirectUrl(app, 'mobile');
    const hasDirect = (app.has_pc && webPcUrl) || (app.has_mobile && webMobileUrl);

    content.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid var(--border)">
            <span class="mono-label" style="margin:0">QUICK PREVIEW</span>
            <button type="button" class="modal-close" style="position:static" id="close-quick-preview" aria-label="Close">${IC.close}</button>
        </div>
        <div style="display:flex;align-items:center;gap:14px">
            ${safeLogo(app.logo_url, 'app-card-logo')}
            <div>
                <h3 style="font-size:1.3rem;font-weight:700">${esc(app.name)}</h3>
                <div class="mono" style="font-size:0.78rem;color:var(--text-muted)">v${esc(app.version)} · ${r && r.review_count ? `${r.avg_rating} ★ (${r.review_count})` : 'No ratings'}</div>
            </div>
        </div>
        <div class="platform-badges">
            ${app.has_pc ? '<span class="badge badge-platform">PC</span>' : ''}
            ${app.has_mobile ? '<span class="badge badge-platform">Android</span>' : ''}
            ${!app.is_upcoming && !hasDirect ? '<span class="badge badge-store-only">IEB Store Exclusive</span>' : ''}
        </div>
        <p style="font-size:0.9rem;color:var(--text-secondary);line-height:1.6">${esc(app.description || 'No description provided.')}</p>
        ${media.length ? `
            <div style="display:grid;grid-template-columns:repeat(${Math.min(media.length, 2)},1fr);gap:8px">
                ${media.map(m => m.media_type === 'video'
                    ? `<video src="${esc(m.media_url)}" muted style="width:100%;height:110px;object-fit:cover;border-radius:6px;border:1px solid var(--border)"></video>`
                    : `<img src="${esc(m.media_url)}" alt="Preview" style="width:100%;height:110px;object-fit:cover;border-radius:6px;border:1px solid var(--border)">`
                ).join('')}
            </div>
        ` : ''}
        <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px;padding-top:14px;border-top:1px solid var(--border)">
            <button type="button" class="btn btn-white btn-md" id="qp-open-full" style="width:100%">Open Full App Page</button>
            ${app.has_pc && webPcUrl ? `<button type="button" class="btn btn-blue btn-md" id="qp-dl-pc" style="width:100%">Download for PC</button>` : ''}
            ${app.has_mobile && webMobileUrl ? `<button type="button" class="btn btn-yellow btn-md" id="qp-dl-mob" style="width:100%">Download APK</button>` : ''}
        </div>
    `;

    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');

    content.querySelector('#close-quick-preview').addEventListener('click', closeQuickPreview);
    content.querySelector('#qp-open-full').addEventListener('click', () => {
        closeQuickPreview();
        openAppDetail(app.id);
    });
    content.querySelector('#qp-dl-pc')?.addEventListener('click', () => downloadAppForWeb(app, 'pc', {}));
    content.querySelector('#qp-dl-mob')?.addEventListener('click', () => downloadAppForWeb(app, 'mobile', {}));
}

function closeQuickPreview() {
    const drawer = document.getElementById('quick-preview-drawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
}

// ==================== Full-Screen App Detail Page ====================
async function openAppDetail(appId, updateHash = true) {
    const app = S.apps.find(a => a.id === appId);
    if (!app) return;

    S.selectedAppId = app.id;
    if (updateHash) history.pushState(null, '', `#app/${app.slug}`);

    const box = document.getElementById('app-detail-content');
    const r = S.ratings[app.id];
    const media = app.app_media || [];
    const webPcUrl = getWebsiteDirectUrl(app, 'pc');
    const webMobileUrl = getWebsiteDirectUrl(app, 'mobile');
    const canDownloadPc = app.has_pc && Boolean(webPcUrl);
    const canDownloadMobile = app.has_mobile && Boolean(webMobileUrl);
    const isStoreExclusive = !app.is_upcoming && !canDownloadPc && !canDownloadMobile;
    const others = S.apps.filter(a => a.id !== app.id).slice(0, 6);

    box.innerHTML = `
        <div class="detail-topbar">
            <button class="btn btn-outline btn-sm" id="detail-back-btn">${IC.back} Back to Explore Apps</button>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <div class="platform-badges">
                    ${app.has_pc ? '<span class="badge badge-platform">PC</span>' : ''}
                    ${app.has_mobile ? '<span class="badge badge-platform">Android</span>' : ''}
                </div>
                <button class="btn btn-outline btn-sm" id="detail-share-btn" title="Copy share link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                    Share Link
                </button>
            </div>
        </div>

        <div class="detail-header">
            ${safeLogo(app.logo_url, 'detail-logo')}
            <div class="detail-info">
                <div class="detail-title-row">
                    <h1 class="detail-name">${esc(app.name)}</h1>
                    ${isNew(app.created_at) ? '<span class="badge badge-new">NEW</span>' : ''}
                    ${app.is_upcoming ? '<span class="badge badge-upcoming">UPCOMING</span>' : ''}
                </div>
                <div class="detail-meta">
                    Version ${esc(app.version)}
                    ${app.is_upcoming && app.release_date ? ' · Releases ' + new Date(app.release_date).toLocaleDateString('en-US') : ''}
                </div>
                <div class="detail-download-row">
                    ${app.is_upcoming ? `<button class="btn btn-outline btn-md" disabled>Coming Soon</button>` : `
                        ${canDownloadPc ? `
                            <button class="btn btn-blue btn-md" id="dl-pc-btn">
                                Download for PC
                            </button>
                        ` : ''}
                        ${canDownloadMobile ? `
                            <button class="btn btn-yellow btn-md" id="dl-mobile-btn">
                                Download APK
                            </button>
                        ` : ''}
                        ${isStoreExclusive ? `
                            <div class="store-exclusive-box">
                                <span class="badge badge-store-only">IEB Store Exclusive</span>
                                <span class="store-exclusive-text">Available exclusively inside the IEB Store app.</span>
                                <button class="btn btn-blue btn-sm" id="go-store-dl-btn">Get IEB Store</button>
                            </div>
                        ` : ''}
                    `}
                </div>
                <div class="detail-dl-progress" id="detail-dl-progress" style="display:none">
                    <div class="progress-track"><div class="progress-fill" id="detail-dl-fill"></div></div>
                    <span class="progress-text" id="detail-dl-text">Preparing...</span>
                </div>
            </div>
        </div>

        <div class="detail-rating-bar">
            <div class="rating-summary-left">
                <span class="rating-big" id="detail-avg-rating">${r ? r.avg_rating : '-'}</span>
                <div>
                    <div class="rating-stars-row" id="detail-avg-stars">${starsHtml(r ? r.avg_rating : 0)}</div>
                    <span class="rating-count" id="detail-rating-count">${r ? `${r.review_count} ${r.review_count === 1 ? 'rating' : 'ratings'}` : 'No ratings yet'}</span>
                </div>
            </div>
            <div class="rating-breakdown" id="detail-rating-breakdown"></div>
        </div>

        <div class="detail-description">${esc(app.description || 'No description available.')}</div>

        ${media.length ? `
            <div>
                <h2 class="detail-section-title">Screenshots &amp; Media</h2>
                <div class="media-scroll">
                    ${media.map(m => `
                        <div class="media-thumb" data-url="${esc(m.media_url)}" data-type="${esc(m.media_type)}">
                            ${m.media_type === 'video'
                                ? `<video src="${esc(m.media_url)}" muted preload="metadata"></video>`
                                : `<img src="${esc(m.media_url)}" alt="App media">`}
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}

        <div class="reviews-block">
            <h2 class="detail-section-title">Ratings &amp; Reviews</h2>
            <div id="detail-reviews-container">
                <div class="loading-state" style="padding:24px"><div class="spinner"></div></div>
            </div>
        </div>

        ${others.length ? `
            <div class="other-apps-section">
                <h2 class="detail-section-title">Other Applications</h2>
                <div class="other-apps-scroll">
                    ${others.map(o => `
                        <div class="other-app-card" data-other-id="${esc(o.id)}">
                            ${safeLogo(o.logo_url, '')}
                            <div>
                                <div style="font-weight:600;font-size:0.92rem">${esc(o.name)}</div>
                                <div class="mono" style="font-size:0.74rem;color:var(--text-muted)">v${esc(o.version)}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : ''}
    `;

    switchView('detail');

    box.querySelector('#detail-back-btn').addEventListener('click', () => {
        S.selectedAppId = null;
        history.pushState(null, '', '#explore');
        switchView('explore');
    });

    box.querySelector('#detail-share-btn')?.addEventListener('click', async () => {
        const shareUrl = `${location.origin}${location.pathname}#app/${app.slug}`;
        try {
            await navigator.clipboard.writeText(shareUrl);
            toast('Link copied to clipboard!', 'success');
        } catch {
            toast(shareUrl);
        }
    });

    const dlProgress = {
        wrap: box.querySelector('#detail-dl-progress'),
        fill: box.querySelector('#detail-dl-fill'),
        text: box.querySelector('#detail-dl-text')
    };

    const pcBtn = box.querySelector('#dl-pc-btn');
    if (pcBtn) pcBtn.addEventListener('click', () => downloadAppForWeb(app, 'pc', dlProgress));

    const mobBtn = box.querySelector('#dl-mobile-btn');
    if (mobBtn) mobBtn.addEventListener('click', () => downloadAppForWeb(app, 'mobile', dlProgress));

    const goStoreBtn = box.querySelector('#go-store-dl-btn');
    if (goStoreBtn) goStoreBtn.addEventListener('click', () => {
        S.selectedAppId = null;
        history.pushState(null, '', '#explore');
        switchView('explore', 'store');
    });

    S.lightboxMedia = media;
    const mediaScroll = box.querySelector('.media-scroll');
    let didDrag = false;
    if (mediaScroll) {
        let isDown = false;
        let startX = 0;
        let scrollLeft = 0;
        mediaScroll.addEventListener('pointerdown', (e) => {
            isDown = true;
            didDrag = false;
            startX = e.pageX - mediaScroll.offsetLeft;
            scrollLeft = mediaScroll.scrollLeft;
            mediaScroll.classList.add('dragging');
        });
        mediaScroll.addEventListener('pointermove', (e) => {
            if (!isDown) return;
            const x = e.pageX - mediaScroll.offsetLeft;
            if (Math.abs(x - startX) > 6) didDrag = true;
            mediaScroll.scrollLeft = scrollLeft - (x - startX) * 1.4;
        });
        const stopDrag = () => {
            isDown = false;
            mediaScroll.classList.remove('dragging');
        };
        mediaScroll.addEventListener('pointerup', stopDrag);
        mediaScroll.addEventListener('pointerleave', stopDrag);
    }

    box.querySelectorAll('.media-thumb').forEach((thumb, idx) => {
        thumb.addEventListener('click', () => {
            if (didDrag) return;
            openLightboxAt(idx);
        });
    });

    box.querySelectorAll('.other-app-card').forEach(card => {
        card.addEventListener('click', () => openAppDetail(card.dataset.otherId));
    });

    await loadReviews(app.id);
    renderRatingBreakdown();
    renderDetailReviews();
}

function renderRatingBreakdown() {
    const el = document.getElementById('detail-rating-breakdown');
    if (!el) return;
    const vals = Object.values(S.userRatingsMap || {}).filter(v => v >= 1 && v <= 5);
    const total = vals.length;
    el.innerHTML = [5, 4, 3, 2, 1].map(star => {
        const count = vals.filter(v => v === star).length;
        const pct = total ? Math.round((count / total) * 100) : 0;
        return `
            <div class="rating-bar-row">
                <span>${star}★</span>
                <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${pct}%"></div></div>
                <span style="min-width:24px;text-align:right">${count}</span>
            </div>
        `;
    }).join('');
}

function openLightboxAt(idx) {
    if (!S.lightboxMedia || !S.lightboxMedia.length) return;
    S.lightboxIdx = (idx + S.lightboxMedia.length) % S.lightboxMedia.length;
    const item = S.lightboxMedia[S.lightboxIdx];
    const lb = document.getElementById('lightbox-modal');
    const body = document.getElementById('lightbox-body');
    body.innerHTML = item.media_type === 'video'
        ? `<video src="${esc(item.media_url)}" controls autoplay></video>`
        : `<img src="${esc(item.media_url)}" alt="Screenshot">`;
    const showNav = S.lightboxMedia.length > 1 ? 'flex' : 'none';
    document.getElementById('lightbox-prev').style.display = showNav;
    document.getElementById('lightbox-next').style.display = showNav;
    setModalOpen(lb, true);
}

// ==================== Reviews, Ratings, Reactions, Replies ====================
async function loadReviews(appId) {
    if (!appId) return;
    const { data } = await sb.from('reviews').select('*').eq('app_id', appId).order('created_at', { ascending: false });
    const allRows = data || [];

    S.userRatingsMap = {};
    allRows.forEach(r => {
        if (r.rating && r.user_id) S.userRatingsMap[r.user_id] = r.rating;
    });
    S.myRating = S.user ? (S.userRatingsMap[S.user.id] || 0) : 0;
    S.reviews = allRows.filter(r => r.comment && r.comment.trim());

    const userIds = [...new Set(S.reviews.map(r => r.user_id))];
    if (userIds.length > 0) {
        const { data: profiles } = await sb.from('profiles').select('id, username, avatar_url').in('id', userIds);
        const pMap = {};
        if (profiles) profiles.forEach(p => { pMap[p.id] = p; });
        S.reviews.forEach(r => { r.profiles = pMap[r.user_id]; });
    }

    S.reviewReactions = {};
    S.reviewReplies = {};
    await Promise.all(S.reviews.map(async (r) => {
        const [{ data: rx }, { data: rp }] = await Promise.all([
            sb.from('review_reactions').select('*').eq('review_id', r.id),
            sb.from('review_replies').select('*').eq('review_id', r.id).order('created_at', { ascending: true })
        ]);
        S.reviewReactions[r.id] = rx || [];
        if (rp && rp.length > 0) {
            const rpUserIds = [...new Set(rp.map(x => x.user_id))];
            const { data: rpProfiles } = await sb.from('profiles').select('id, username, avatar_url').in('id', rpUserIds);
            const rpMap = {};
            if (rpProfiles) rpProfiles.forEach(p => { rpMap[p.id] = p; });
            rp.forEach(x => { x.profiles = rpMap[x.user_id]; });
        }
        S.reviewReplies[r.id] = rp || [];
    }));
}

async function refreshAppRatings(appId) {
    const { data: ratings } = await sb.from('app_ratings').select('*');
    S.ratings = {};
    if (ratings) ratings.forEach(r => { S.ratings[r.app_id] = r; });

    const r = S.ratings[appId];
    const avgEl = document.getElementById('detail-avg-rating');
    const starsEl = document.getElementById('detail-avg-stars');
    const countEl = document.getElementById('detail-rating-count');
    if (avgEl) avgEl.textContent = r ? r.avg_rating : '-';
    if (starsEl) starsEl.innerHTML = starsHtml(r ? r.avg_rating : 0);
    if (countEl) countEl.textContent = r ? `${r.review_count} ${r.review_count === 1 ? 'rating' : 'ratings'}` : 'No ratings yet';
    renderAppsGrid();
}

async function submitStarRating(appId, rating) {
    if (!S.user) {
        toast('Please sign in to rate apps.', 'error');
        openAuthModal('login');
        return;
    }
    S.myRating = rating;
    S.userRatingsMap[S.user.id] = rating;

    const { data: existing } = await sb.from('reviews').select('*').eq('app_id', appId).eq('user_id', S.user.id);
    if (existing && existing.length > 0) {
        await sb.from('reviews').update({ rating }).eq('id', existing[0].id);
    } else {
        await sb.from('reviews').insert({
            app_id: appId,
            user_id: S.user.id,
            rating,
            comment: null,
            platform: 'pc'
        });
    }
    toast(`Rated ${rating} / 5 stars`, 'success');
    await refreshAppRatings(appId);
    await loadReviews(appId);
    renderRatingBreakdown();
    renderDetailReviews();
}

async function submitReviewComment(appId, comment) {
    if (!S.user) {
        toast('Please sign in to write a review.', 'error');
        openAuthModal('login');
        return;
    }
    const text = comment.trim();
    if (!text) {
        toast('Please enter a review comment.', 'error');
        return;
    }

    const { error: insErr } = await sb.from('reviews').insert({
        app_id: appId,
        user_id: S.user.id,
        rating: S.myRating || null,
        comment: text,
        platform: 'pc'
    });

    if (insErr) {
        if (insErr.message && (insErr.message.includes('unique constraint') || insErr.message.includes('duplicate key'))) {
            const { data: existing } = await sb.from('reviews').select('*').eq('app_id', appId).eq('user_id', S.user.id);
            if (existing && existing.length > 0) {
                await sb.from('reviews').update({ comment: text, rating: S.myRating || existing[0].rating || null }).eq('id', existing[0].id);
            }
        } else {
            toast(insErr.message, 'error');
            return;
        }
    }

    toast('Review posted!', 'success');
    await refreshAppRatings(appId);
    await loadReviews(appId);
    renderDetailReviews();
}

async function reactToReview(reviewId, type) {
    if (!S.user) {
        toast('Please sign in to react.', 'error');
        openAuthModal('login');
        return;
    }
    const existing = (S.reviewReactions[reviewId] || []).find(r => r.user_id === S.user.id);
    if (existing) {
        if (existing.reaction_type === type) {
            await sb.from('review_reactions').delete().eq('id', existing.id);
        } else {
            await sb.from('review_reactions').update({ reaction_type: type }).eq('id', existing.id);
        }
    } else {
        await sb.from('review_reactions').insert({ review_id: reviewId, user_id: S.user.id, reaction_type: type });
    }
    await loadReviews(S.selectedAppId);
    renderDetailReviews();
}

async function submitReply(reviewId, comment) {
    if (!S.user) {
        toast('Please sign in to reply.', 'error');
        openAuthModal('login');
        return;
    }
    if (!comment.trim()) return;
    const { error } = await sb.from('review_replies').insert({
        review_id: reviewId,
        user_id: S.user.id,
        comment: comment.trim()
    });
    if (error) {
        toast(error.message, 'error');
        return;
    }
    toast('Reply posted!', 'success');
    await loadReviews(S.selectedAppId);
    renderDetailReviews();
}

function renderDetailReviews() {
    const container = document.getElementById('detail-reviews-container');
    if (!container) return;

    let reviews = [...S.reviews];
    if (S.reviewFilterStars) {
        const starVal = parseInt(S.reviewFilterStars, 10);
        reviews = reviews.filter(r => (S.userRatingsMap[r.user_id] || r.rating) === starVal);
    }
    if (S.reviewSort === 'likes') {
        reviews.sort((a, b) =>
            (S.reviewReactions[b.id] || []).filter(x => x.reaction_type === 'like').length -
            (S.reviewReactions[a.id] || []).filter(x => x.reaction_type === 'like').length
        );
    }

    container.innerHTML = `
        <div class="review-compose">
            ${S.user ? `
                <div class="rating-select-row">
                    <span style="font-size:0.86rem;font-weight:600">Your Rating: ${S.myRating ? `${S.myRating} / 5` : 'Click a star'}</span>
                    <div class="rating-select-stars" id="rating-stars-picker">
                        ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star-btn" data-star="${n}">${starSvg(n <= S.myRating)}</button>`).join('')}
                    </div>
                </div>
                <textarea class="form-input" id="review-comment-input" rows="2" maxlength="500" placeholder="Write a review... (Ctrl+Enter to post)" style="resize:vertical;margin-bottom:10px"></textarea>
                <div class="review-compose-foot">
                    <button class="btn btn-white btn-sm" id="submit-review-btn">Post Review</button>
                    <span class="char-counter mono" id="review-char-count">0 / 500</span>
                </div>
            ` : `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                    <span style="font-size:0.88rem;color:var(--text-secondary)">Sign in with your IEB Store account to rate and write reviews.</span>
                    <button class="btn btn-blue btn-sm" id="review-signin-btn">Sign In</button>
                </div>
            `}
        </div>

        <div class="reviews-filters-bar">
            <div class="reviews-filters-selects">
                <select class="filter-select" id="rev-filter-stars">
                    <option value="">All Stars</option>
                    <option value="5" ${S.reviewFilterStars === '5' ? 'selected' : ''}>5 Stars</option>
                    <option value="4" ${S.reviewFilterStars === '4' ? 'selected' : ''}>4 Stars</option>
                    <option value="3" ${S.reviewFilterStars === '3' ? 'selected' : ''}>3 Stars</option>
                    <option value="2" ${S.reviewFilterStars === '2' ? 'selected' : ''}>2 Stars</option>
                    <option value="1" ${S.reviewFilterStars === '1' ? 'selected' : ''}>1 Star</option>
                </select>
                <select class="filter-select" id="rev-sort">
                    <option value="newest" ${S.reviewSort === 'newest' ? 'selected' : ''}>Newest</option>
                    <option value="likes" ${S.reviewSort === 'likes' ? 'selected' : ''}>Most Liked</option>
                </select>
            </div>
            <label class="checkbox-label" style="font-size:0.8rem;color:var(--text-muted)">
                <input type="checkbox" id="profanity-toggle" ${S.filterProfanity ? 'checked' : ''}>
                Filter profanity
            </label>
        </div>

        <div class="reviews-list">
            ${!reviews.length ? `<p style="color:var(--text-muted);font-size:0.88rem;padding:12px 0">No reviews yet.</p>` : reviews.map(r => {
                const rx = S.reviewReactions[r.id] || [];
                const likes = rx.filter(x => x.reaction_type === 'like').length;
                const dislikes = rx.filter(x => x.reaction_type === 'dislike').length;
                const myRx = rx.find(x => x.user_id === S.user?.id);
                const replies = S.reviewReplies[r.id] || [];
                const isOwn = r.user_id === S.user?.id;
                const userStars = S.userRatingsMap[r.user_id] || r.rating || 0;
                const username = r.profiles?.username || 'User';

                return `
                    <div class="review-card">
                        <div class="review-header">
                            <div class="review-user">
                                ${safeAvatar(r.profiles?.avatar_url, 'avatar-sm')}
                                <span class="review-username">${esc(username)}${verifiedBadgeHtml(username)}</span>
                                <span class="platform-tag">${r.platform === 'mobile' ? 'Mobile' : 'PC'}</span>
                            </div>
                            <span class="review-date">${timeAgo(r.created_at)}</span>
                        </div>
                        ${userStars ? `<div style="display:flex;gap:2px;margin:4px 0">${starsHtml(userStars)}</div>` : ''}
                        <div class="review-text" id="rev-text-${r.id}">${esc(censorProfanity(r.comment || ''))}</div>

                        <div id="rev-edit-box-${r.id}" style="display:none;margin-bottom:10px">
                            <textarea class="form-input" id="rev-edit-input-${r.id}" rows="2">${esc(r.comment || '')}</textarea>
                            <div style="display:flex;gap:6px;margin-top:6px">
                                <button class="btn btn-white btn-sm" data-save-rev="${r.id}">Save</button>
                                <button class="btn btn-outline btn-sm" data-cancel-rev="${r.id}">Cancel</button>
                            </div>
                        </div>

                        <div class="review-actions">
                            <button class="rx-btn ${myRx?.reaction_type === 'like' ? 'active' : ''}" data-react="like" data-rev="${r.id}">${IC.like} ${likes}</button>
                            <button class="rx-btn ${myRx?.reaction_type === 'dislike' ? 'active' : ''}" data-react="dislike" data-rev="${r.id}">${IC.dislike} ${dislikes}</button>
                            ${S.user ? `<button class="rx-btn" data-toggle-reply="${r.id}">Reply</button>` : ''}
                            ${isOwn ? `<button class="rx-btn" data-edit-rev="${r.id}">Edit</button>` : ''}
                            ${isOwn ? `<button class="rx-btn" style="color:var(--red)" data-del-rev="${r.id}">Delete</button>` : ''}
                        </div>

                        <div id="reply-box-${r.id}" style="display:none;margin-top:10px">
                            <div style="display:flex;gap:8px">
                                <input type="text" class="form-input" id="reply-input-${r.id}" placeholder="Write a reply...">
                                <button class="btn btn-white btn-sm" data-send-reply="${r.id}">Send</button>
                            </div>
                        </div>

                        ${replies.length ? `
                            <div class="replies-list">
                                ${replies.map(rp => {
                                    const rpName = rp.profiles?.username || 'User';
                                    const isOwnRp = rp.user_id === S.user?.id;
                                    return `
                                        <div class="reply-card">
                                            <div class="review-header" style="margin-bottom:4px">
                                                <div class="review-user">
                                                    ${safeAvatar(rp.profiles?.avatar_url, 'avatar-sm')}
                                                    <span class="review-username">${esc(rpName)}${verifiedBadgeHtml(rpName)}</span>
                                                </div>
                                                <span class="review-date">${timeAgo(rp.created_at)}</span>
                                            </div>
                                            <div style="font-size:0.84rem;color:var(--text-secondary)">${esc(censorProfanity(rp.comment))}</div>
                                            ${isOwnRp ? `<button class="rx-btn" style="color:var(--red);margin-top:4px;padding-left:0" data-del-reply="${rp.id}">Delete</button>` : ''}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('')}
        </div>
    `;

    container.querySelector('#review-signin-btn')?.addEventListener('click', () => openAuthModal('login'));
    container.querySelectorAll('#rating-stars-picker .star-btn').forEach(btn => {
        btn.addEventListener('click', () => submitStarRating(S.selectedAppId, parseInt(btn.dataset.star, 10)));
    });
    container.querySelector('#submit-review-btn')?.addEventListener('click', () => {
        const val = container.querySelector('#review-comment-input').value;
        submitReviewComment(S.selectedAppId, val);
    });
    const revInput = container.querySelector('#review-comment-input');
    const revCounter = container.querySelector('#review-char-count');
    if (revInput && revCounter) {
        revInput.addEventListener('input', () => {
            revCounter.textContent = `${revInput.value.length} / 500`;
        });
        revInput.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                submitReviewComment(S.selectedAppId, revInput.value);
            }
        });
    }

    container.querySelector('#rev-filter-stars').addEventListener('change', (e) => {
        S.reviewFilterStars = e.target.value;
        renderDetailReviews();
    });
    container.querySelector('#rev-sort').addEventListener('change', (e) => {
        S.reviewSort = e.target.value;
        renderDetailReviews();
    });
    container.querySelector('#profanity-toggle').addEventListener('change', (e) => {
        S.filterProfanity = e.target.checked;
        renderDetailReviews();
    });

    container.querySelectorAll('[data-react]').forEach(btn => {
        btn.addEventListener('click', () => reactToReview(btn.dataset.rev, btn.dataset.react));
    });

    container.querySelectorAll('[data-toggle-reply]').forEach(btn => {
        btn.addEventListener('click', () => {
            const el = document.getElementById(`reply-box-${btn.dataset.toggleReply}`);
            el.style.display = el.style.display === 'none' ? 'block' : 'none';
        });
    });

    container.querySelectorAll('[data-send-reply]').forEach(btn => {
        btn.addEventListener('click', () => {
            const inp = document.getElementById(`reply-input-${btn.dataset.sendReply}`);
            submitReply(btn.dataset.sendReply, inp.value);
        });
    });

    container.querySelectorAll('[data-edit-rev]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById(`rev-text-${btn.dataset.editRev}`).style.display = 'none';
            document.getElementById(`rev-edit-box-${btn.dataset.editRev}`).style.display = 'block';
        });
    });

    container.querySelectorAll('[data-cancel-rev]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById(`rev-text-${btn.dataset.cancelRev}`).style.display = 'block';
            document.getElementById(`rev-edit-box-${btn.dataset.cancelRev}`).style.display = 'none';
        });
    });

    container.querySelectorAll('[data-save-rev]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.saveRev;
            const val = document.getElementById(`rev-edit-input-${id}`).value.trim();
            if (!val) return;
            const { error } = await sb.from('reviews').update({ comment: val }).eq('id', id).eq('user_id', S.user.id);
            if (error) toast(error.message, 'error');
            else {
                toast('Review updated!', 'success');
                await loadReviews(S.selectedAppId);
                renderDetailReviews();
            }
        });
    });

    container.querySelectorAll('[data-del-rev]').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.delRev;
            showConfirm('Delete Review', 'Are you sure you want to delete this review?', async () => {
                const target = S.reviews.find(x => x.id === id);
                if (target && target.rating) {
                    await sb.from('reviews').update({ comment: null }).eq('id', id).eq('user_id', S.user.id);
                } else {
                    await sb.from('reviews').delete().eq('id', id).eq('user_id', S.user.id);
                }
                toast('Review deleted.');
                await refreshAppRatings(S.selectedAppId);
                await loadReviews(S.selectedAppId);
                renderDetailReviews();
            });
        });
    });

    container.querySelectorAll('[data-del-reply]').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.dataset.delReply;
            showConfirm('Delete Reply', 'Are you sure you want to delete this reply?', async () => {
                await sb.from('review_replies').delete().eq('id', id).eq('user_id', S.user.id);
                toast('Reply deleted.');
                await loadReviews(S.selectedAppId);
                renderDetailReviews();
            });
        });
    });
}

// ==================== Hash Routing ====================
function handleHashRoute() {
    const hash = location.hash || '#home';
    if (hash.startsWith('#app/')) {
        const slug = hash.slice(5);
        const app = S.apps.find(a => a.slug === slug);
        if (app) {
            openAppDetail(app.id, false);
            return;
        }
    }
    if (hash === '#explore') {
        switchView('explore');
    } else if (hash === '#support') {
        switchView('home', 'support');
    } else {
        switchView('home');
    }
}

// ==================== Init & Global Listeners ====================
function bindGlobalEvents() {
    // Navigation links
    document.getElementById('nav-home').addEventListener('click', (e) => {
        e.preventDefault();
        history.pushState(null, '', '#home');
        switchView('home');
    });

    document.querySelectorAll('[data-view-link]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.dataset.viewLink;
            if (target === 'explore') {
                history.pushState(null, '', '#explore');
                switchView('explore');
            } else if (target === 'support') {
                history.pushState(null, '', '#support');
                switchView('home', 'support');
            } else {
                history.pushState(null, '', '#home');
                switchView('home');
            }
        });
    });

    document.getElementById('go-explore-btn').addEventListener('click', () => {
        history.pushState(null, '', '#explore');
        switchView('explore');
    });

    document.getElementById('home-view-all-apps')?.addEventListener('click', () => {
        history.pushState(null, '', '#explore');
        switchView('explore');
    });

    // Store platform switcher
    document.querySelectorAll('.platform-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.platform-tab').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            S.storePlatform = tab.dataset.storePlatform;
            updateStoreHeroButton();
        });
    });

    // Explore search, live suggestions & recent searches (#4)
    const appSearchEl = document.getElementById('app-search');
    const appSearchClear = document.getElementById('app-search-clear');
    const suggBox = document.getElementById('search-suggestions');

    const saveRecentSearch = (q) => {
        if (!q || q.length < 2) return;
        try {
            const list = JSON.parse(localStorage.getItem('ieb-recent-searches') || '[]').filter(x => x !== q);
            list.unshift(q);
            localStorage.setItem('ieb-recent-searches', JSON.stringify(list.slice(0, 4)));
        } catch {}
    };

    const renderSuggestions = (q) => {
        if (!suggBox) return;
        const clean = (q || '').trim().toLowerCase();
        if (!clean) {
            let recents = [];
            try { recents = JSON.parse(localStorage.getItem('ieb-recent-searches') || '[]'); } catch {}
            if (!recents.length) {
                suggBox.classList.remove('open');
                return;
            }
            suggBox.innerHTML = `<div class="sugg-label">Recent</div>` + recents.map(r =>
                `<button type="button" class="sugg-item" data-sugg-q="${esc(r)}"><span>${esc(r)}</span><span class="mono" style="font-size:0.7rem;color:var(--text-muted)">SEARCH</span></button>`
            ).join('');
            suggBox.classList.add('open');
        } else {
            const matches = S.apps.filter(a => (a.name || '').toLowerCase().includes(clean)).slice(0, 5);
            if (!matches.length) {
                suggBox.classList.remove('open');
                return;
            }
            suggBox.innerHTML = `<div class="sugg-label">Matching Apps</div>` + matches.map(m =>
                `<button type="button" class="sugg-item" data-sugg-app="${esc(m.id)}"><span>${highlightMatch(m.name, q)}</span><span class="mono" style="font-size:0.7rem;color:var(--text-muted)">v${esc(m.version)}</span></button>`
            ).join('');
            suggBox.classList.add('open');
        }

        suggBox.querySelectorAll('[data-sugg-q]').forEach(b => {
            b.addEventListener('click', () => {
                appSearchEl.value = b.dataset.suggQ;
                S.searchQuery = b.dataset.suggQ;
                if (appSearchClear) appSearchClear.style.display = 'inline-block';
                suggBox.classList.remove('open');
                renderAppsGrid();
            });
        });
        suggBox.querySelectorAll('[data-sugg-app]').forEach(b => {
            b.addEventListener('click', () => {
                saveRecentSearch(appSearchEl.value.trim());
                suggBox.classList.remove('open');
                openAppDetail(b.dataset.suggApp);
            });
        });
    };

    appSearchEl?.addEventListener('input', (e) => {
        S.searchQuery = e.target.value.trim();
        if (appSearchClear) appSearchClear.style.display = S.searchQuery ? 'inline-block' : 'none';
        renderSuggestions(S.searchQuery);
        renderAppsGrid();
    });
    appSearchEl?.addEventListener('focus', () => renderSuggestions(appSearchEl.value));
    appSearchEl?.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            appSearchEl.value = '';
            S.searchQuery = '';
            if (appSearchClear) appSearchClear.style.display = 'none';
            suggBox?.classList.remove('open');
            renderAppsGrid();
        } else if (e.key === 'Enter' && S.searchQuery) {
            saveRecentSearch(S.searchQuery);
            suggBox?.classList.remove('open');
        }
    });
    appSearchClear?.addEventListener('click', () => {
        appSearchEl.value = '';
        S.searchQuery = '';
        appSearchClear.style.display = 'none';
        suggBox?.classList.remove('open');
        renderAppsGrid();
        appSearchEl.focus();
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrap')) suggBox?.classList.remove('open');
    });

    // In-place morphing Navbar Search (#nav-search-morph)
    initNavSearchMorph();

    // Terminal & Shortcuts close
    document.getElementById('close-terminal-modal')?.addEventListener('click', () => {
        setModalOpen(document.getElementById('terminal-modal'), false);
    });
    document.getElementById('terminal-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'terminal-modal') setModalOpen(e.target, false);
    });
    document.getElementById('close-shortcuts-modal')?.addEventListener('click', () => {
        setModalOpen(document.getElementById('shortcuts-modal'), false);
    });
    document.getElementById('shortcuts-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'shortcuts-modal') setModalOpen(e.target, false);
    });

    document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            S.platformFilter = pill.dataset.filter;
            updateFilterIndicator();
            renderAppsGrid();
        });
    });

    document.getElementById('app-sort')?.addEventListener('change', (e) => {
        S.sortBy = e.target.value;
        renderAppsGrid();
    });

    // Command Palette
    document.getElementById('open-cmd-btn')?.addEventListener('click', (e) => openCmdPalette(e.currentTarget));
    document.getElementById('cmd-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'cmd-modal') setModalOpen(e.target, false);
    });
    document.getElementById('cmd-input')?.addEventListener('input', (e) => renderCmdResults(e.target.value));
    document.getElementById('cmd-input')?.addEventListener('keydown', (e) => {
        if (!cmdCurrentItems.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            cmdSelectedIdx = (cmdSelectedIdx + 1) % cmdCurrentItems.length;
            updateCmdSelection();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            cmdSelectedIdx = (cmdSelectedIdx - 1 + cmdCurrentItems.length) % cmdCurrentItems.length;
            updateCmdSelection();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const item = cmdCurrentItems[cmdSelectedIdx];
            if (item) {
                setModalOpen(document.getElementById('cmd-modal'), false);
                item.action();
            }
        }
    });

    // Lightbox prev/next
    document.getElementById('lightbox-prev')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightboxAt(S.lightboxIdx - 1);
    });
    document.getElementById('lightbox-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightboxAt(S.lightboxIdx + 1);
    });

    // Modal backdrop close
    document.getElementById('auth-modal').addEventListener('click', (e) => {
        if (e.target.id === 'auth-modal') setModalOpen(e.target, false);
    });
    document.getElementById('profile-modal').addEventListener('click', (e) => {
        if (e.target.id === 'profile-modal') setModalOpen(e.target, false);
    });
    document.getElementById('lightbox-close').addEventListener('click', () => {
        setModalOpen(document.getElementById('lightbox-modal'), false);
        setTimeout(() => { document.getElementById('lightbox-body').innerHTML = ''; }, 280);
    });
    document.getElementById('lightbox-modal').addEventListener('click', (e) => {
        if (e.target.id === 'lightbox-modal') {
            setModalOpen(e.target, false);
            setTimeout(() => { document.getElementById('lightbox-body').innerHTML = ''; }, 280);
        }
    });

    // Confirm modal
    document.getElementById('confirm-cancel').addEventListener('click', () => {
        setModalOpen(document.getElementById('confirm-modal'), false);
        confirmCb = null;
    });
    document.getElementById('confirm-ok').addEventListener('click', async () => {
        setModalOpen(document.getElementById('confirm-modal'), false);
        if (confirmCb) await confirmCb();
        confirmCb = null;
    });

    // Close user dropdown / inline auth on outside click
    document.addEventListener('click', (e) => {
        if (S.dropdownOpen) {
            S.dropdownOpen = false;
            document.getElementById('user-dropdown')?.classList.remove('open');
        }
        if (!e.target.closest('#nav-auth-area')) {
            const inline = document.getElementById('auth-inline-card');
            if (inline?.classList.contains('open')) closeAuthModal();
        }
    });

    // Keyboard shortcuts: Esc closes modals, Ctrl+K opens in-place search, ? Secret Shortcuts
    document.addEventListener('keydown', (e) => {
        const tag = (e.target?.tagName || '').toLowerCase();
        const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

        if (!isTyping && e.key === '?') {
            e.preventDefault();
            const sm = document.getElementById('shortcuts-modal');
            const opening = !sm?.classList.contains('open');
            setModalOpen(sm, opening);
            if (opening) playSecretSound();
            return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            openNavSearchMorph();
            return;
        }
        const lbOpen = document.getElementById('lightbox-modal')?.classList.contains('open');
        if (lbOpen && e.key === 'ArrowLeft') {
            openLightboxAt(S.lightboxIdx - 1);
            return;
        }
        if (lbOpen && e.key === 'ArrowRight') {
            openLightboxAt(S.lightboxIdx + 1);
            return;
        }
        if (e.key === 'Escape') {
            closeNavSearchMorph();
            closeAuthModal();
            setModalOpen(document.getElementById('terminal-modal'), false);
            setModalOpen(document.getElementById('shortcuts-modal'), false);
            setModalOpen(document.getElementById('cmd-modal'), false);
            setModalOpen(document.getElementById('lightbox-modal'), false);
            setModalOpen(document.getElementById('confirm-modal'), false);
            setModalOpen(document.getElementById('profile-modal'), false);
        }
    });

    window.addEventListener('hashchange', handleHashRoute);
    window.addEventListener('resize', () => {
        updateNavIndicator();
        updateFilterIndicator();
    }, { passive: true });
}

// ==================== Command Palette ====================
let cmdSelectedIdx = 0;
let cmdCurrentItems = [];

function openCmdPalette(sourceEl = null) {
    const modal = document.getElementById('cmd-modal');
    const inp = document.getElementById('cmd-input');
    if (!modal || !inp) return;
    inp.value = '';
    cmdSelectedIdx = 0;
    renderCmdResults('');
    setModalOpen(modal, true, sourceEl);
    setTimeout(() => inp.focus(), 40);
}

function updateCmdSelection() {
    document.querySelectorAll('#cmd-results .cmd-item').forEach((el, idx) => {
        el.classList.toggle('selected', idx === cmdSelectedIdx);
    });
}

function renderCmdResults(query) {
    const box = document.getElementById('cmd-results');
    if (!box) return;
    const q = (query || '').trim().toLowerCase();

    const items = [];
    S.apps.forEach(a => {
        items.push({
            title: a.name,
            tag: `APP · v${a.version}`,
            action: () => openAppDetail(a.id)
        });
    });

    items.push(
        { title: 'Go to Home', tag: 'PAGE', action: () => { history.pushState(null, '', '#home'); switchView('home'); } },
        { title: 'Go to Explore Apps', tag: 'PAGE', action: () => { history.pushState(null, '', '#explore'); switchView('explore'); } },
        { title: 'Go to Support Us', tag: 'PAGE', action: () => { history.pushState(null, '', '#support'); switchView('home', 'support'); } },
        { title: 'Switch Logo Mode (Original / Glass / Sketch / Blueprint / ASCII / Mosaic)', tag: 'ACTION', action: () => { history.pushState(null, '', '#home'); switchView('home'); window.iebLogoFx?.cycleMode(); } },
        { title: S.user ? 'Account Settings' : 'Sign In to IEB Store', tag: 'ACCOUNT', action: () => S.user ? openProfileModal() : openAuthModal('login') }
    );

    cmdCurrentItems = q ? items.filter(i => i.title.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q)) : items.slice(0, 7);
    cmdSelectedIdx = 0;

    if (!cmdCurrentItems.length) {
        box.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.86rem">No matching results.</div>`;
        return;
    }

    box.innerHTML = cmdCurrentItems.map((item, i) => `
        <button type="button" class="cmd-item ${i === 0 ? 'selected' : ''}" data-cmd-idx="${i}">
            <span>${esc(item.title)}</span>
            <span class="cmd-item-tag">${esc(item.tag)}</span>
        </button>
    `).join('');

    box.querySelectorAll('.cmd-item').forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            setModalOpen(document.getElementById('cmd-modal'), false);
            cmdCurrentItems[idx].action();
        });
    });
}

// ==================== Elastic Rubber-Band Overscroll ====================
function initElasticOverscroll() {
    const shell = document.getElementById('elastic-shell');
    if (!shell) return;

    let offset = 0;
    let resetTimer = null;
    let touchStartY = 0;
    let isTouchingEdge = false;

    const applyStretch = (val) => {
        const clamped = Math.tanh(val / 200) * 54;
        shell.classList.remove('spring-back');
        shell.style.transform = `translate3d(0, ${clamped.toFixed(2)}px, 0)`;
    };

    const release = () => {
        offset = 0;
        shell.classList.add('spring-back');
        shell.style.transform = 'translate3d(0, 0, 0)';
    };

    window.addEventListener('wheel', (e) => {
        if (document.querySelector('.modal-backdrop.open')) return;

        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const atTop = window.scrollY <= 1 && e.deltaY < 0;
        const atBottom = maxScroll > 20 && window.scrollY >= maxScroll - 2 && e.deltaY > 0;

        if (atTop || atBottom) {
            offset += -e.deltaY * 0.35;
            applyStretch(offset);
            clearTimeout(resetTimer);
            resetTimer = setTimeout(release, 120);
        } else if (offset !== 0) {
            offset = 0;
            shell.classList.remove('spring-back');
            shell.style.transform = '';
        }
    }, { passive: true });

    window.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        touchStartY = e.touches[0].clientY;
        isTouchingEdge = false;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1 || document.querySelector('.modal-backdrop.open')) return;
        const dy = e.touches[0].clientY - touchStartY;
        const atTop = window.scrollY <= 0 && dy > 0;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const atBottom = window.scrollY >= maxScroll - 1 && dy < 0;

        if (atTop || atBottom) {
            isTouchingEdge = true;
            applyStretch(dy * 0.55);
        }
    }, { passive: true });

    window.addEventListener('touchend', () => {
        if (isTouchingEdge) {
            isTouchingEdge = false;
            release();
        }
    }, { passive: true });
}

// ==================== Scroll FX, Spotlight Borders & Magnetic Buttons ====================
function bindSpotlightCards() {
    document.querySelectorAll('.spotlight-card:not([data-spot-bound])').forEach(card => {
        card.setAttribute('data-spot-bound', '1');
        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
        });
    });
}

function initMagneticButtons() {
    document.querySelectorAll('.magnetic-btn').forEach(btn => {
        btn.addEventListener('pointermove', (e) => {
            const rect = btn.getBoundingClientRect();
            const dx = (e.clientX - (rect.left + rect.width * 0.5)) * 0.14;
            const dy = (e.clientY - (rect.top + rect.height * 0.5)) * 0.18;
            btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        btn.addEventListener('pointerleave', () => {
            btn.style.transform = '';
        });
    });
}

function initScrollFX() {
    const progressEl = document.getElementById('scroll-progress');
    const bttEl = document.getElementById('back-to-top');

    const onScroll = () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (window.scrollY / docH) * 100));
        if (progressEl) progressEl.style.width = `${pct.toFixed(1)}%`;
        if (bttEl) bttEl.classList.toggle('visible', window.scrollY > 360);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    bttEl?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    document.querySelectorAll('.reveal-section').forEach(sec => observer.observe(sec));
}

function bindTiltCards() {
    document.querySelectorAll('.tilt-card:not([data-tilt-bound])').forEach(card => {
        card.setAttribute('data-tilt-bound', '1');
        card.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse') return;
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
        });
        card.addEventListener('pointerleave', () => {
            card.style.transform = '';
        });
    });
}

function initCursorRing() {
    const ring = document.getElementById('cursor-ring');
    if (!ring || !window.matchMedia('(hover: hover)').matches) return;

    let rx = -100, ry = -100, tx = -100, ty = -100;
    let visible = false;

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        tx = e.clientX;
        ty = e.clientY;
        if (!visible) {
            visible = true;
            ring.classList.add('active');
        }
        const overInteractive = Boolean(e.target.closest('a, button, .app-card, .media-thumb, #logo-stage, input, select'));
        ring.classList.toggle('hovering', overInteractive);
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
        visible = false;
        ring.classList.remove('active');
    });

    const tick = () => {
        rx += (tx - rx) * 0.22;
        ry += (ty - ry) * 0.22;
        const half = ring.classList.contains('hovering') ? 18 : 12;
        ring.style.transform = `translate3d(${(rx - half).toFixed(1)}px, ${(ry - half).toFixed(1)}px, 0)`;
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

function initAmbientDots() {
    const canvas = document.getElementById('ambient-dots');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0;
    let mx = -9999, my = -9999;

    const resize = () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

    const spacing = 36;
    const draw = () => {
        ctx.clearRect(0, 0, w, h);
        for (let y = spacing * 0.5; y < h; y += spacing) {
            for (let x = spacing * 0.5; x < w; x += spacing) {
                const d = Math.hypot(x - mx, y - my);
                const boost = d < 140 ? (1 - d / 140) * 0.28 : 0;
                ctx.fillStyle = `rgba(255, 255, 255, ${(0.045 + boost).toFixed(3)})`;
                ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
            }
        }
        requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
}

function initTextScramble() {
    const el = document.getElementById('hero-kicker-text');
    if (!el) return;
    const final = el.textContent;
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let frame = 0;
    const iv = setInterval(() => {
        el.textContent = final.split('').map((ch, idx) => {
            if (ch === ' ') return ' ';
            if (idx < frame) return final[idx];
            return chars[Math.floor(Math.random() * chars.length)];
        }).join('');
        frame += 0.65;
        if (frame >= final.length) {
            el.textContent = final;
            clearInterval(iv);
        }
    }, 28);
}

function initHomeScrollspy() {
    const supportSec = document.getElementById('support');
    if (!supportSec) return;
    const observer = new IntersectionObserver((entries) => {
        if (S.currentView !== 'home') return;
        const inSupport = entries[0]?.isIntersecting;
        document.querySelectorAll('[data-view-link]').forEach(link => {
            const target = link.dataset.viewLink;
            link.classList.toggle('active', inSupport ? target === 'support' : target === 'home');
        });
        updateNavIndicator();
    }, { threshold: 0.35 });
    observer.observe(supportSec);
}

// ==================== Secret Easter Egg Sound (#9 - Custom Mechanical/Kalimba Synth) ====================
function playSecretSound() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        // 1. Crisp mechanical keycap transient (short bandpassed noise burst)
        const bufSize = Math.floor(ctx.sampleRate * 0.018);
        const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400, now);
        bp.Q.setValueAtTime(3.2, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.18, now);
        noise.connect(bp).connect(nGain).connect(ctx.destination);
        noise.start(now);

        // 2. Warm analog wooden/kalimba harmonic pluck (triangle + subtle detuned fifth)
        const notes = [293.66, 440.0]; // D4 + A4
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const lpf = ctx.createBiquadFilter();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.045);
            lpf.type = 'lowpass';
            lpf.frequency.setValueAtTime(1600, now + idx * 0.045);
            lpf.frequency.exponentialRampToValueAtTime(380, now + idx * 0.045 + 0.26);
            g.gain.setValueAtTime(0.001, now + idx * 0.045);
            g.gain.linearRampToValueAtTime(0.11, now + idx * 0.045 + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.28);
            osc.connect(lpf).connect(g).connect(ctx.destination);
            osc.start(now + idx * 0.045);
            osc.stop(now + idx * 0.045 + 0.3);
        });
    } catch {}
}

// ==================== Tactile Ink Ripple (#5) ====================
function initInkRipple() {
    document.addEventListener('pointerdown', (e) => {
        const target = e.target.closest('.btn, .app-card, .link-card, .filter-pill');
        if (!target || target.disabled) return;
        const rect = target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement('span');
        ripple.className = 'ink-ripple';
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left - size * 0.5}px`;
        ripple.style.top = `${e.clientY - rect.top - size * 0.5}px`;
        target.appendChild(ripple);
        setTimeout(() => ripple.remove(), 580);
    });
}

// ==================== Auto-Detect OS for IEB Store (#8) ====================
function detectUserOS() {
    const ua = (navigator.userAgent || '').toLowerCase();
    const isMobileOS = /android|iphone|ipad|ipod/.test(ua);
    S.storePlatform = isMobileOS ? 'mobile' : 'pc';
    document.querySelectorAll('.platform-tab').forEach(t => {
        const match = t.dataset.storePlatform === S.storePlatform;
        t.classList.toggle('active', match);
        t.setAttribute('aria-selected', match ? 'true' : 'false');
    });
    const badge = document.getElementById('store-os-badge');
    if (badge) {
        badge.textContent = isMobileOS ? 'AUTO · MOBILE' : 'AUTO · PC';
        badge.style.display = 'inline-block';
    }
    updateStoreHeroButton();
}

// ==================== In-Place Morphing Navbar Search ====================
function openNavSearchMorph() {
    const wrap = document.getElementById('nav-search-morph');
    const inp = document.getElementById('nav-search-input');
    if (!wrap || !inp) return;
    wrap.classList.add('expanded');
    renderNavSearchResults(inp.value);
    setTimeout(() => inp.focus(), 40);
}

function closeNavSearchMorph() {
    const wrap = document.getElementById('nav-search-morph');
    const res = document.getElementById('nav-search-results');
    if (wrap) wrap.classList.remove('expanded');
    if (res) res.classList.remove('open');
}

function renderNavSearchResults(query) {
    const box = document.getElementById('nav-search-results');
    if (!box) return;
    const q = (query || '').trim().toLowerCase();

    const items = S.apps.map(a => ({
        title: a.name,
        tag: `APP · v${a.version}`,
        action: () => openAppDetail(a.id)
    }));
    items.push(
        { title: 'Home', tag: 'PAGE', action: () => { history.pushState(null, '', '#home'); switchView('home'); } },
        { title: 'Explore Apps', tag: 'PAGE', action: () => { history.pushState(null, '', '#explore'); switchView('explore'); } },
        { title: 'Support Us', tag: 'PAGE', action: () => { history.pushState(null, '', '#support'); switchView('home', 'support'); } }
    );

    const list = q ? items.filter(i => i.title.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q)) : items.slice(0, 5);
    if (!list.length) {
        box.innerHTML = `<div style="padding:10px;text-align:center;color:var(--text-muted);font-size:0.8rem">No matches</div>`;
    } else {
        box.innerHTML = list.map((item, idx) => `
            <button type="button" class="sugg-item" data-ns-idx="${idx}">
                <span>${esc(item.title)}</span>
                <span class="mono" style="font-size:0.68rem;color:var(--text-muted)">${esc(item.tag)}</span>
            </button>
        `).join('');
        box.querySelectorAll('[data-ns-idx]').forEach((btn, i) => {
            btn.addEventListener('click', () => {
                closeNavSearchMorph();
                list[i].action();
            });
        });
    }
    box.classList.add('open');
}

function initNavSearchMorph() {
    const btn = document.getElementById('open-cmd-btn');
    const closeBtn = document.getElementById('nav-search-close');
    const inp = document.getElementById('nav-search-input');

    btn?.addEventListener('click', (e) => {
        e.stopPropagation();
        openNavSearchMorph();
    });
    closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        closeNavSearchMorph();
    });
    inp?.addEventListener('input', (e) => renderNavSearchResults(e.target.value));
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#nav-search-morph')) closeNavSearchMorph();
    });
}

// ==================== Draggable Cards with Spring Snap-Back ====================
function initDraggableCards() {
    document.querySelectorAll('.studio-banner, .studio-mark-panel, .pillar-card, .store-showcase').forEach(card => {
        if (card.dataset.dragBound) return;
        card.dataset.dragBound = '1';
        card.classList.add('draggable-card');

        let dragging = false;
        let moved = false;
        let sx = 0, sy = 0;

        card.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button, a, input, select, textarea, #logo-stage, .mode-dot')) return;
            dragging = true;
            moved = false;
            sx = e.clientX;
            sy = e.clientY;
            card.classList.remove('spring-card');
            card.classList.add('dragging-card');
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - sx;
            const dy = e.clientY - sy;
            if (Math.hypot(dx, dy) > 4) moved = true;
            const cx = Math.tanh(dx / 180) * 44;
            const cy = Math.tanh(dy / 180) * 34;
            const rot = cx * 0.06;
            card.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        });

        const endDrag = () => {
            if (!dragging) return;
            dragging = false;
            card.classList.remove('dragging-card');
            card.classList.add('spring-card');
            card.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
            if (moved) {
                setTimeout(() => card.classList.remove('spring-card'), 560);
            }
        };
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
    });
}

// ==================== Secret Studio Terminal (Typed "ieb", help lists commands) ====================
function initSecretTerminal() {
    let buffer = '';
    const modal = document.getElementById('terminal-modal');
    const out = document.getElementById('terminal-output');
    const inp = document.getElementById('terminal-input');
    if (!modal || !out || !inp) return;

    const printLine = (txt) => {
        out.textContent += (out.textContent ? '\n' : '') + txt;
        out.scrollTop = out.scrollHeight;
    };

    const openTerminal = () => {
        out.textContent = "IEB Studio Shell initialized.\nType 'help' to list commands.";
        inp.value = '';
        setModalOpen(modal, true);
        playSecretSound();
        setTimeout(() => inp.focus(), 50);
    };

    document.addEventListener('keydown', (e) => {
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (e.key.length === 1) {
            buffer = (buffer + e.key.toLowerCase()).slice(-3);
            if (buffer === 'ieb') {
                buffer = '';
                openTerminal();
            }
        }
    });

    inp.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const raw = inp.value.trim();
        inp.value = '';
        if (!raw) return;
        printLine(`ieb> ${raw}`);
        const [cmd, ...args] = raw.toLowerCase().split(/\s+/);

        if (cmd === 'help') {
            printLine('Available commands:\n  help          List all commands\n  apps          List published apps\n  open <slug>   Open app detail page\n  mode <name>   Switch logo mode (normal, liquid-glass, sketch, blueprint, ascii, mosaic)\n  store         Jump to IEB Store\n  github        Open github.com/iebgames\n  whoami        Show signed-in user\n  clear         Clear terminal\n  exit          Close terminal');
        } else if (cmd === 'apps') {
            if (!S.apps.length) printLine('No apps loaded.');
            else S.apps.forEach(a => printLine(`  - ${a.name} (${a.slug}) v${a.version}`));
        } else if (cmd === 'open') {
            const target = S.apps.find(a => a.slug === args[0] || a.name.toLowerCase() === args.join(' '));
            if (target) {
                setModalOpen(modal, false);
                openAppDetail(target.id);
            } else {
                printLine(`App not found: ${args.join(' ') || '(missing slug)'}`);
            }
        } else if (cmd === 'mode') {
            const modes = ['normal', 'liquid-glass', 'sketch', 'blueprint', 'ascii', 'mosaic'];
            const idx = modes.indexOf(args[0]);
            if (idx >= 0) {
                window.iebLogoFx?.setMode(idx);
                printLine(`Logo mode -> ${modes[idx]}`);
            } else {
                printLine(`Modes: ${modes.join(', ')}`);
            }
        } else if (cmd === 'store') {
            setModalOpen(modal, false);
            history.pushState(null, '', '#explore');
            switchView('explore', 'store');
        } else if (cmd === 'github') {
            window.open('https://github.com/iebgames', '_blank', 'noopener,noreferrer');
            printLine('Opening github.com/iebgames...');
        } else if (cmd === 'whoami') {
            printLine(S.user ? `${S.profile?.username || S.user.email} (${S.user.email})` : 'guest (not signed in)');
        } else if (cmd === 'clear') {
            out.textContent = '';
        } else if (cmd === 'exit') {
            setModalOpen(modal, false);
        } else {
            printLine(`Unknown command: ${cmd}. Type 'help'.`);
        }
    });
}

// ==================== Ghost Cursors (Slow, Varied 3-Style Mouse Choreography) ====================
const ghostObserved = new WeakSet();

function createGhostCursorEl() {
    const el = document.createElement('div');
    el.className = 'ghost-cursor';
    el.innerHTML = `
        <span class="ghost-cursor-ring"></span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff" stroke="#050505" stroke-width="1.6">
            <path d="M4 3l15 8-6.5 2-3.5 6.5z"/>
        </svg>
    `;
    document.body.appendChild(el);
    return el;
}

function createGhostMarqueeEl() {
    const el = document.createElement('div');
    el.className = 'ghost-marquee';
    document.body.appendChild(el);
    return el;
}

function animateGhostDragGroup(cards) {
    if (!cards.length) return;
    const modes = ['drag-outside', 'draw-marquee', 'drop-place'];

    const items = cards.map((card, i) => {
        const mode = modes[i % modes.length];
        card.classList.remove('ghost-pending');
        card.style.opacity = '0';

        const cursor = i < 3 ? createGhostCursorEl() : null;
        if (cursor) cursor.style.opacity = '0';

        let marquee = null;
        if (mode === 'drag-outside') {
            card.style.transform = 'translate3d(-220px, 48px, 0) rotate(-3.5deg)';
            if (cursor) cursor.classList.add('grabbing');
        } else if (mode === 'draw-marquee') {
            card.style.transform = 'scale(0.95)';
            if (cursor) {
                marquee = createGhostMarqueeEl();
                marquee.style.opacity = '0';
            }
        } else {
            card.style.transform = 'translate3d(48px, -85px, 0) scale(0.93) rotate(2deg)';
            if (cursor) cursor.classList.add('grabbing');
        }

        return { card, mode, cursor, marquee, delay: i * 260, duration: 1250 };
    });

    const start = performance.now();

    const step = (now) => {
        let allDone = true;
        for (const item of items) {
            const elapsed = now - start - item.delay;
            if (elapsed < 0) {
                allDone = false;
                continue;
            }
            const t = Math.min(1, elapsed / item.duration);
            const ease = 1 - Math.pow(1 - t, 3);
            const rect = item.card.getBoundingClientRect();

            if (item.mode === 'drag-outside') {
                const cx = -220 * (1 - ease);
                const cy = 48 * (1 - ease);
                const rot = -3.5 * (1 - ease);
                item.card.style.opacity = String(Math.min(1, ease * 1.4));
                item.card.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;

                if (item.cursor) {
                    const px = rect.left + rect.width * 0.5;
                    const py = rect.top + rect.height * 0.45;
                    if (t < 0.9) {
                        item.cursor.style.opacity = String(Math.min(1, ease * 2.5));
                        item.cursor.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
                    } else {
                        item.cursor.classList.remove('grabbing');
                        item.cursor.style.opacity = '0';
                        item.cursor.style.transform = `translate3d(${(px + 18).toFixed(1)}px, ${(py - 16).toFixed(1)}px, 0)`;
                    }
                }
            } else if (item.mode === 'draw-marquee') {
                // Draw selection rectangle from top-left to bottom-right, then reveal card inside
                if (item.marquee) {
                    const drawT = Math.min(1, t / 0.72);
                    const drawEase = 1 - Math.pow(1 - drawT, 2.4);
                    // Calculate resting rect by neutralizing current scale(0.95..1)
                    const w = rect.width / (0.95 + 0.05 * ease);
                    const h = rect.height / (0.95 + 0.05 * ease);
                    const left = rect.left - (w - rect.width) * 0.5;
                    const top = rect.top - (h - rect.height) * 0.5;
                    const curW = Math.max(8, w * drawEase);
                    const curH = Math.max(8, h * drawEase);

                    item.marquee.style.left = `${left.toFixed(1)}px`;
                    item.marquee.style.top = `${top.toFixed(1)}px`;
                    item.marquee.style.width = `${curW.toFixed(1)}px`;
                    item.marquee.style.height = `${curH.toFixed(1)}px`;
                    item.marquee.style.opacity = t < 0.85 ? '1' : '0';

                    if (item.cursor) {
                        const px = left + curW;
                        const py = top + curH;
                        if (t < 0.82) {
                            item.cursor.classList.add('grabbing');
                            item.cursor.style.opacity = '1';
                            item.cursor.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
                        } else {
                            item.cursor.classList.remove('grabbing');
                            item.cursor.style.opacity = '0';
                            item.cursor.style.transform = `translate3d(${(px + 14).toFixed(1)}px, ${(py + 10).toFixed(1)}px, 0)`;
                        }
                    }
                }
                const revealT = Math.max(0, (t - 0.35) / 0.65);
                const revealEase = 1 - Math.pow(1 - revealT, 3);
                item.card.style.opacity = String(revealEase);
                item.card.style.transform = `scale(${(0.95 + 0.05 * revealEase).toFixed(4)})`;
            } else {
                // drop-place from above
                const cx = 48 * (1 - ease);
                const cy = -85 * (1 - ease);
                const sc = 0.93 + 0.07 * ease;
                const rot = 2 * (1 - ease);
                item.card.style.opacity = String(Math.min(1, ease * 1.4));
                item.card.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;

                if (item.cursor) {
                    const px = rect.left + rect.width * 0.6;
                    const py = rect.top + 28;
                    if (t < 0.9) {
                        item.cursor.style.opacity = String(Math.min(1, ease * 2.5));
                        item.cursor.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
                    } else {
                        item.cursor.classList.remove('grabbing');
                        item.cursor.style.opacity = '0';
                        item.cursor.style.transform = `translate3d(${(px + 12).toFixed(1)}px, ${(py - 14).toFixed(1)}px, 0)`;
                    }
                }
            }

            if (t < 1) allDone = false;
        }

        if (!allDone) {
            requestAnimationFrame(step);
        } else {
            items.forEach(item => {
                item.card.style.opacity = '';
                item.card.style.transform = '';
                if (item.cursor) setTimeout(() => item.cursor.remove(), 350);
                if (item.marquee) setTimeout(() => item.marquee.remove(), 350);
            });
        }
    };
    requestAnimationFrame(step);
}

function observeGhostGroup(container, selector) {
    if (!container || ghostObserved.has(container)) return;
    const cards = Array.from(container.querySelectorAll(selector));
    if (!cards.length) return;
    ghostObserved.add(container);

    // If user already scrolled past this section, show immediately without replaying
    const rect = container.getBoundingClientRect();
    if (rect.bottom < 0) return;

    cards.forEach(c => {
        c.classList.remove('app-card-stagger');
        c.classList.add('ghost-pending');
    });

    const obs = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) {
            obs.disconnect();
            animateGhostDragGroup(cards);
        }
    }, { threshold: 0.2 });
    obs.observe(container);
}

function initGhostCursorReveal() {
    observeGhostGroup(document.querySelector('.pillars-grid'), '.pillar-card');
}

(async function init() {
    bindGlobalEvents();
    updateNavIndicator();
    initHomeScrollspy();
    bindSpotlightCards();
    bindTiltCards();
    initDraggableCards();
    initGhostCursorReveal();
    initSecretTerminal();
    initMagneticButtons();
    initElasticOverscroll();
    initScrollFX();
    initCursorRing();
    initAmbientDots();
    initTextScramble();
    initInkRipple();
    detectUserOS();
    await checkSession();
    await loadApps();
})();
