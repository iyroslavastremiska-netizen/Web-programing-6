document.addEventListener('DOMContentLoaded', () => {
    handleSystemInfo();
    loadEmployerReviews();
    initThemeManager();
    initContactModal();
});

/* ═══════════════════════════════════════════════════════════════════
   1. СИСТЕМНА ІНФОРМАЦІЯ (localStorage)
═══════════════════════════════════════════════════════════════════ */
function handleSystemInfo() {
    const clientInfo = {
        userAgent:        navigator.userAgent,
        platform:         navigator.platform || 'Невідомо',
        language:         navigator.language,
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        windowSize:       `${window.innerWidth}x${window.innerHeight}`,
        cookiesEnabled:   navigator.cookieEnabled ? 'Так' : 'Ні',
        savedAt:          new Date().toLocaleString('uk-UA'),
    };

    localStorage.setItem('userSystemInfo', JSON.stringify(clientInfo));
    const storedData = localStorage.getItem('userSystemInfo');
    if (!storedData) return;

    const parsedData = JSON.parse(storedData);
    const labels = {
        userAgent:        'Браузер',
        platform:         'Платформа ОС',
        language:         'Мова системи',
        screenResolution: 'Екран',
        windowSize:       'Розмір вікна',
        cookiesEnabled:   'Cookie увімкнено',
        savedAt:          'Збережено',
    };

    const contentContainer = document.getElementById('system-info-content');
    const infoBox          = document.getElementById('system-info-box');

    let html = '';
    for (const [key, value] of Object.entries(parsedData)) {
        if (labels[key]) {
            html += `
                <div class="sys-row">
                    <span class="sys-key">${labels[key]}:</span>
                    <span class="sys-val">${value}</span>
                </div>`;
        }
    }
    if (contentContainer) contentContainer.innerHTML = html;
    if (infoBox)           infoBox.classList.remove('hidden');
}

/* ═══════════════════════════════════════════════════════════════════
   2. ВІДГУКИ (jsonplaceholder — варіант 22)
═══════════════════════════════════════════════════════════════════ */
async function loadEmployerReviews() {
    const container = document.getElementById('comments-container');
    if (!container) return;

    try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts/22/comments');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const comments = await response.json();

        container.innerHTML = '';
        comments.forEach(comment => {
            const el = document.createElement('div');
            el.className = 'review-card';
            el.innerHTML = `
                <div class="review-header">
                    <h4 class="review-name">${comment.name}</h4>
                    <span class="review-email">${comment.email.toLowerCase()}</span>
                </div>
                <p class="review-body">"${comment.body}"</p>`;
            container.appendChild(el);
        });
    } catch (err) {
        container.innerHTML = `<p class="error-text">Не вдалося завантажити відгуки: ${err.message}</p>`;
    }
}

/* ═══════════════════════════════════════════════════════════════════
   3. ПЕРЕМИКАЧ ТЕМИ (light / dark)
═══════════════════════════════════════════════════════════════════ */
function initThemeManager() {
    const body           = document.body;
    const themeToggleBtn = document.getElementById('theme-toggle');
    const toggleText     = document.getElementById('theme-toggle-text');
    if (!themeToggleBtn) return;

    function updateButtonText(isDark) {
        if (toggleText) toggleText.innerText = isDark ? 'Денний режим' : 'Нічний режим';
    }

    function getThemeByTime() {
        const h = new Date().getHours();
        return (h >= 7 && h < 21) ? 'light' : 'dark';
    }

    const saved      = localStorage.getItem('user-theme');
    const theme      = saved !== null ? saved : getThemeByTime();
    const startsDark = theme === 'dark';

    body.classList.toggle('dark-theme', startsDark);
    updateButtonText(startsDark);

    themeToggleBtn.addEventListener('click', () => {
        const isDark = body.classList.toggle('dark-theme');
        localStorage.setItem('user-theme', isDark ? 'dark' : 'light');
        updateButtonText(isDark);
    });
}

/* ═══════════════════════════════════════════════════════════════════
   4. МОДАЛЬНА ФОРМА
   — з'являється через 60 секунд після завантаження сторінки
   — надсилає POST /api/contact
   — завжди відправляє дані на сервер (валідація лише на бекенді)
   — 400 → показує серверну помилку, 200 → успіх + закриває модал
═══════════════════════════════════════════════════════════════════ */
function initContactModal() {
    const modal    = document.getElementById('contactModal');
    const closeBtn = document.getElementById('closeModal');
    const form     = document.getElementById('contact-form');
    if (!modal || !form) return;

    /* --- відкрити / закрити --- */
    function openModal() {
        modal.classList.remove('hidden');
        // невеликий delay перед класом анімації, щоб transition спрацював
        requestAnimationFrame(() => {
            requestAnimationFrame(() => modal.classList.add('modal--visible'));
        });
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modal.classList.remove('modal--visible');
        modal.addEventListener('transitionend', () => {
            modal.classList.add('hidden');
            document.body.style.overflow = '';
        }, { once: true });
    }

    // Відкрити через 60 секунд
    setTimeout(openModal, 6);

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
    });

    /* --- статус --- */
    function showStatus(text, type) {
        const el = document.getElementById('form-status');
        el.textContent = text;
        el.className   = `form-status form-status--${type}`;
        el.classList.remove('hidden');
    }

    function hideStatus() {
        const el = document.getElementById('form-status');
        el.className = 'form-status hidden';
    }

    /* --- лог запитів --- */
    function addLog(method, url, status, payload) {
        const list  = document.getElementById('log-list');
        const empty = list.querySelector('.log-empty');
        if (empty) empty.remove();

        const isOk = status >= 200 && status < 300;
        const item = document.createElement('li');
        item.className = `log-item log-item--${isOk ? 'ok' : 'err'}`;

        const time = new Date().toLocaleTimeString('uk-UA');
        item.innerHTML = `
            <span class="log-badge log-badge--${isOk ? 'ok' : 'err'}">${status}</span>
            <span class="log-method">${method}</span>
            <span class="log-url">${url}</span>
            <span class="log-time">${time}</span>
            <details class="log-details">
                <summary>Payload</summary>
                <pre>${JSON.stringify(payload, null, 2)}</pre>
            </details>`;
        list.prepend(item);
    }

    /* --- спіннер --- */
    function setLoading(state) {
        const btn     = document.getElementById('submit-btn');
        const txt     = document.getElementById('btn-text');
        const spinner = document.getElementById('btn-spinner');
        btn.disabled           = state;
        txt.textContent        = state ? 'Надсилається...' : 'Надіслати';
        spinner.classList.toggle('hidden', !state);
    }

    /* --- відправка --- */
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideStatus();

        const payload = {
            name:    document.getElementById('name').value.trim(),
            email:   document.getElementById('email').value.trim(),
            subject: document.getElementById('subject').value.trim(),
            message: document.getElementById('message').value.trim(),
        };

        const url = '/api/contact';
        setLoading(true);

        try {
            const response = await fetch(url, {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify(payload),
            });

            const result = await response.json();
            addLog('POST', url, response.status, payload);

            if (response.ok) {
                // 200 OK
                showStatus(result.message || 'Повідомлення успішно надіслано!', 'success');
                form.reset();
                setTimeout(closeModal, 2000);
            } else if (response.status === 400) {
                // 400 Bad Request — сервер не прийняв порожні поля
                showStatus(`400 Bad Request: ${result.error || 'Невалідні дані.'}`, 'error');
            } else {
                showStatus(`Помилка ${response.status}: ${result.error || 'Невідома помилка.'}`, 'error');
            }
        } catch (err) {
            addLog('POST', url, 0, payload);
            showStatus(`Мережева помилка: ${err.message}`, 'error');
        } finally {
            setLoading(false);
        }
    });
}