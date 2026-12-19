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
    storePlatform: 'pc',
    selectedAppId: null,
    currentView: 'home',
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
        setTimeout(() => el.remove(), 220);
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
function setModalOpen(el, open) {
    if (!el) return;
    el.classList.toggle('open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
}

function switchView(viewName, scrollToId = null) {
    S.currentView = viewName;
    document.querySelectorAll('.page-view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${viewName}`)?.classList.add('active');

    document.querySelectorAll('[data-view-link]').forEach(link => {
        const target = link.dataset.viewLink;
        link.classList.toggle('active', target === viewName || (viewName === 'detail' && target === 'explore'));
    });

    if (scrollToId) {
        setTimeout(() => {
            document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
    } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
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
        area.innerHTML = `<button class="btn btn-outline btn-sm" id="open-auth-btn">Sign In</button>`;
        document.getElementById('open-auth-btn').addEventListener('click', () => openAuthModal('login'));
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

function openAuthModal(mode = 'login') {
    S.authMode = mode;
    const modal = document.getElementById('auth-modal');
    const box = document.getElementById('auth-modal-content');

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
        box.querySelector('#switch-to-register').addEventListener('click', () => openAuthModal('register'));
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
        box.querySelector('#switch-to-login').addEventListener('click', () => openAuthModal('login'));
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
        box.querySelector('#switch-to-login').addEventListener('click', () => openAuthModal('login'));
    }

    box.querySelector('#close-auth-modal').addEventListener('click', () => setModalOpen(modal, false));
    setModalOpen(modal, true);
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
    setModalOpen(document.getElementById('auth-modal'), false);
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
    setModalOpen(document.getElementById('auth-modal'), false);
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

    renderAppsGrid();
    renderHomeFeatured();
    handleHashRoute();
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

function buildAppCardHtml(app) {
    const r = S.ratings[app.id];
    const hasWebLink = Boolean(getWebsiteDirectUrl(app, 'pc') || getWebsiteDirectUrl(app, 'mobile'));
    const ratingHtml = r && r.review_count > 0
        ? `<span class="card-rating">${starSvg(true)} ${r.avg_rating} <span style="color:var(--text-muted);font-weight:400">(${r.review_count})</span></span>`
        : `<span class="card-rating" style="color:var(--text-muted);font-weight:400">No ratings</span>`;

    return `
        <article class="app-card" data-app-id="${esc(app.id)}">
            <div class="app-card-top">
                ${safeLogo(app.logo_url, 'app-card-logo')}
                <div class="app-card-title-wrap">
                    <div class="app-card-name-row">
                        <h3 class="app-card-name">${esc(app.name)}</h3>
                        ${isNew(app.created_at) ? '<span class="badge badge-new">NEW</span>' : ''}
                        ${app.is_upcoming ? '<span class="badge badge-upcoming">UPCOMING</span>' : ''}
                        ${!app.is_upcoming && !hasWebLink ? '<span class="badge badge-store-only">IEB Store Exclusive</span>' : ''}
                    </div>
                    <div class="app-card-version">v${esc(app.version)}</div>
                </div>
                <svg class="app-card-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
            </div>
            <p class="app-card-desc">${esc(app.description || 'No description provided.')}</p>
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

function renderHomeFeatured() {
    const grid = document.getElementById('home-featured-grid');
    if (!grid) return;
    const featured = S.apps.slice(0, 3);
    if (!featured.length) {
        grid.innerHTML = `<div class="empty-state"><p>No applications published yet.</p></div>`;
        return;
    }
    grid.innerHTML = featured.map(buildAppCardHtml).join('');
    grid.querySelectorAll('.app-card').forEach(card => {
        card.addEventListener('click', () => openAppDetail(card.dataset.appId));
    });
}

// ==================== Explore Apps Grid ====================
function renderAppsGrid() {
    const grid = document.getElementById('apps-grid');
    let apps = S.apps;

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

    if (!apps.length) {
        grid.innerHTML = `<div class="empty-state"><p>${S.searchQuery ? 'No applications match your search.' : 'No applications published yet.'}</p></div>`;
        return;
    }

    grid.innerHTML = apps.map(buildAppCardHtml).join('');

    grid.querySelectorAll('.app-card').forEach(card => {
        card.addEventListener('click', () => {
            openAppDetail(card.dataset.appId);
        });
    });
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
            <div class="platform-badges">
                ${app.has_pc ? '<span class="badge badge-platform">PC</span>' : ''}
                ${app.has_mobile ? '<span class="badge badge-platform">Android</span>' : ''}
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
                    <span class="rating-count" id="detail-rating-count">${r ? `${r.review_count} ratings` : 'No ratings yet'}</span>
                </div>
            </div>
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

    box.querySelectorAll('.media-thumb').forEach(thumb => {
        thumb.addEventListener('click', () => openLightbox(thumb.dataset.url, thumb.dataset.type));
    });

    box.querySelectorAll('.other-app-card').forEach(card => {
        card.addEventListener('click', () => openAppDetail(card.dataset.otherId));
    });

    await loadReviews(app.id);
    renderDetailReviews();
}

function openLightbox(url, type) {
    const lb = document.getElementById('lightbox-modal');
    const body = document.getElementById('lightbox-body');
    body.innerHTML = type === 'video'
        ? `<video src="${esc(url)}" controls autoplay></video>`
        : `<img src="${esc(url)}" alt="Screenshot">`;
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
    if (countEl) countEl.textContent = r ? `${r.review_count} ratings` : 'No ratings yet';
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
                <textarea class="form-input" id="review-comment-input" rows="2" placeholder="Write a review..." style="resize:vertical;margin-bottom:10px"></textarea>
                <button class="btn btn-white btn-sm" id="submit-review-btn">Post Review</button>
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

    // Explore search & filters
    document.getElementById('app-search').addEventListener('input', (e) => {
        S.searchQuery = e.target.value.trim();
        renderAppsGrid();
    });

    document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            S.platformFilter = pill.dataset.filter;
            renderAppsGrid();
        });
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
        document.getElementById('lightbox-body').innerHTML = '';
    });
    document.getElementById('lightbox-modal').addEventListener('click', (e) => {
        if (e.target.id === 'lightbox-modal') {
            setModalOpen(e.target, false);
            document.getElementById('lightbox-body').innerHTML = '';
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

    // Close user dropdown on outside click
    document.addEventListener('click', () => {
        if (S.dropdownOpen) {
            S.dropdownOpen = false;
            document.getElementById('user-dropdown')?.classList.remove('open');
        }
    });

    // Esc key closes open modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            setModalOpen(document.getElementById('lightbox-modal'), false);
            setModalOpen(document.getElementById('confirm-modal'), false);
            setModalOpen(document.getElementById('auth-modal'), false);
            setModalOpen(document.getElementById('profile-modal'), false);
        }
    });

    window.addEventListener('hashchange', handleHashRoute);
}

(async function init() {
    bindGlobalEvents();
    updateStoreHeroButton();
    await checkSession();
    await loadApps();
})();
