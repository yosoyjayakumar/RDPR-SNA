// Immediate Theme initialization to prevent style flashing before DOM renders
(function() {
    const savedTheme = localStorage.getItem('theme') || 'cosmic';
    let themeToApply = savedTheme;
    if (savedTheme === 'auto') {
        const dailyThemes = ['solar', 'cosmic', 'cyberpunk', 'ocean', 'forest', 'aurora', 'cyberpunk'];
        const day = new Date().getDay();
        themeToApply = dailyThemes[day];
    }
    document.documentElement.setAttribute('data-theme', themeToApply);
})();

function showPage(pageId) {
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    // Show the selected page
    document.getElementById(pageId).classList.add('active');

    // Scroll to top for better UX
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openFullscreen(iframeId) {
    const iframe = document.getElementById(iframeId);
    iframe.style.display = 'block';
    document.body.style.overflow = 'hidden';

    // Force layout recalculation on mobile
    setTimeout(() => {
        window.scrollTo(0, 0);
        const inner = iframe.querySelector('iframe');
        if (inner && typeof inner.focus === 'function') inner.focus();
    }, 100);

    // Add touch event handler
    iframe.addEventListener('touchmove', function(e) {
        e.stopPropagation();
    }, { passive: true });
}

function closeFullscreen(iframeId) {
    const iframe = document.getElementById(iframeId);
    iframe.style.display = 'none';
    document.body.style.overflow = 'auto';

    // Remove touch event handler (using a named function would be cleaner)
    // This best-effort removal mirrors the add above; if not removed it's harmless
}

// Add touch events for mobile gestures
document.addEventListener('touchstart', handleTouchStart, false);
document.addEventListener('touchmove', handleTouchMove, false);

let xDown = null;
let yDown = null;

function handleTouchStart(evt) {
    xDown = evt.touches[0].clientX;
    yDown = evt.touches[0].clientY;
}

function handleTouchMove(evt) {
    if (!xDown || !yDown) {
        return;
    }

    const xUp = evt.touches[0].clientX;
    const yUp = evt.touches[0].clientY;
    const xDiff = xDown - xUp;
    const yDiff = yDown - yUp;

    // Detect swipe down to close
    if (Math.abs(xDiff) < Math.abs(yDiff) && yDiff < -100) {
        const fullscreenIframes = document.querySelectorAll('.iframe-fullscreen');
        fullscreenIframes.forEach(iframe => {
            if (iframe.style.display === 'block') {
                iframe.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    }

    xDown = null;
    yDown = null;
}

// Optional: Add keyboard navigation
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        showPage('home');
    }
});

// Open mapped URL by key
function openMapped(key){
    const data = window.URLS && window.URLS[key];
    if (!data || !data.url) return;
    window.open(data.url, '_blank');
}

// Populate anchors and buttons that use data-url-key
document.addEventListener('DOMContentLoaded', () => {
    const elems = document.querySelectorAll('[data-url-key]');
    elems.forEach(el => {
        const key = el.getAttribute('data-url-key');
        const data = window.URLS && window.URLS[key];
        if (!data) return;
        if (el.tagName.toLowerCase() === 'a'){
            el.setAttribute('href', data.url);
            el.setAttribute('target', '_blank');
        } else {
            el.dataset.url = data.url;
        }
        const img = el.querySelector('img.card-logo');
        if (img && data.img) {
            img.setAttribute('src', data.img);
            if (data.alt) {
                img.setAttribute('alt', data.alt);
            }
        }
        if (data.badge) {
            const badge = el.querySelector('.card-badge');
            if (badge) {
                if (data.badge.class) {
                    badge.className = 'card-badge ' + data.badge.class;
                }
                const icon = badge.querySelector('.badge-icon');
                if (icon && data.badge.icon) {
                    icon.textContent = data.badge.icon;
                }
                if (data.badge.text) {
                    badge.appendChild(document.createTextNode(data.badge.text));
                }
            }
        }
    });
});

function initNumericKeypad() {
    const keypad = document.getElementById('numericKeypad');
    if (!keypad) return;

    const keys = ['7','8','9','4','5','6','1','2','3','0','.'];
    keypad.innerHTML = keys.map(key => `<button type="button" class="key">${key}</button>`).join('') +
        `<button type="button" class="action-key backspace-key" data-action="backspace">âŒ«</button>` +
        `<button type="button" class="action-key enter-key" data-action="enter">Enter</button>`;

    let activeInput = null;
    let pointerInKeypad = false;

    function updatePosition(input) {
        const rect = input.getBoundingClientRect();
        const keypadRect = keypad.getBoundingClientRect();
        const left = Math.min(Math.max(rect.left, 10), window.innerWidth - keypadRect.width - 10);
        let top = rect.bottom + 10;
        if (top + keypadRect.height > window.innerHeight - 10) {
            top = rect.top - keypadRect.height - 10;
        }
        keypad.style.left = `${left + window.scrollX}px`;
        keypad.style.top = `${top + window.scrollY}px`;
    }

    function showKeypad(input) {
        activeInput = input;
        keypad.classList.remove('hidden');
        keypad.setAttribute('aria-hidden', 'false');
        updatePosition(input);
        input.focus({preventScroll: true});
    }

    function hideKeypad() {
        activeInput = null;
        keypad.classList.add('hidden');
        keypad.setAttribute('aria-hidden', 'true');
    }

    const numberInputs = document.querySelectorAll('input[type="number"]');
    numberInputs.forEach(input => {
        input.addEventListener('focus', () => showKeypad(input));
        input.addEventListener('click', () => showKeypad(input));
        input.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                hideKeypad();
            }
        });
    });

    keypad.addEventListener('pointerenter', () => { pointerInKeypad = true; });
    keypad.addEventListener('pointerleave', () => { pointerInKeypad = false; });

    keypad.addEventListener('click', function(event) {
        const button = event.target.closest('button');
        if (!button || !activeInput) return;
        const action = button.dataset.action;
        if (action === 'backspace') {
            activeInput.value = activeInput.value.slice(0, -1);
            activeInput.dispatchEvent(new Event('input', { bubbles: true }));
            return;
        }
        if (action === 'enter') {
            hideKeypad();
            activeInput.blur();
            return;
        }
        const value = button.textContent;
        if (value === '.' && activeInput.value.includes('.')) return;
        activeInput.value += value;
        activeInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    document.addEventListener('pointerdown', event => {
        if (!keypad.contains(event.target) && activeInput && event.target !== activeInput) {
            if (!pointerInKeypad) hideKeypad();
        }
    });

    window.addEventListener('resize', () => {
        if (activeInput) updatePosition(activeInput);
    });
}


function initSettingsPanel() {
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsBackdrop = document.getElementById('settingsBackdrop');
    const settingsPanel = document.getElementById('settingsPanel');
    const settingsClose = document.getElementById('settingsClose');
    const themeCards = document.querySelectorAll('.theme-card');
    const versionText = document.getElementById('settingsVersionText');

    if (!settingsBtn || !settingsPanel || !settingsBackdrop) return;

    // Mirror the top-menu version into the panel
    if (versionText) {
        const topVersion = document.querySelector('.top-version');
        versionText.textContent = topVersion ? topVersion.textContent : 'v1.1.0';
    }

    function openSettings() {
        settingsBackdrop.classList.add('open');
        settingsPanel.classList.add('open');
        settingsBackdrop.setAttribute('aria-hidden', 'false');
        settingsPanel.setAttribute('aria-hidden', 'false');
        settingsBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    }

    function closeSettings() {
        settingsBackdrop.classList.remove('open');
        settingsPanel.classList.remove('open');
        settingsBackdrop.setAttribute('aria-hidden', 'true');
        settingsPanel.setAttribute('aria-hidden', 'true');
        settingsBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    }

    settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSettings();
    });

    settingsClose.addEventListener('click', closeSettings);
    settingsBackdrop.addEventListener('click', closeSettings);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && settingsPanel.classList.contains('open')) {
            closeSettings();
        }
    });

    function setTheme(theme) {
        let themeToApply = theme;
        if (theme === 'auto') {
            const dailyThemes = ['solar', 'cosmic', 'cyberpunk', 'ocean', 'forest', 'aurora', 'cyberpunk'];
            const day = new Date().getDay();
            themeToApply = dailyThemes[day];
        }
        document.documentElement.setAttribute('data-theme', themeToApply);
        localStorage.setItem('theme', theme);

        // Broadcast event for particles to update their hues
        document.dispatchEvent(new CustomEvent('theme-changed'));

        // Sync active state on theme cards
        themeCards.forEach(card => {
            const isActive = card.getAttribute('data-theme') === theme;
            card.classList.toggle('active', isActive);
            card.setAttribute('aria-pressed', isActive);
        });
    }

    // Sync active theme card from saved preference
    const currentTheme = localStorage.getItem('theme') || 'auto';
    themeCards.forEach(card => {
        const isActive = card.getAttribute('data-theme') === currentTheme;
        card.classList.toggle('active', isActive);
        card.setAttribute('aria-pressed', isActive);
        card.addEventListener('click', (ev) => {
            ev.stopPropagation();
            setTheme(card.getAttribute('data-theme'));
        });
    });

    // Reset settings to defaults
    const resetRow = document.getElementById('settingsResetRow');
    if (resetRow) {
        resetRow.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (confirm('Reset all settings to defaults?')) {
                localStorage.removeItem('theme');
                setTheme('auto');
                document.dispatchEvent(new CustomEvent('snow-set', { detail: { on: true } }));
            }
        });
    }

    // Feedback link
    const feedbackRow = document.getElementById('settingsFeedbackRow');
    if (feedbackRow) {
        feedbackRow.addEventListener('click', (ev) => {
            ev.stopPropagation();
            window.open('https://forms.gle/sMkRXwZXsEPDdQp3A', '_blank', 'noopener,noreferrer');
        });
    }

    // Source code link
    const sourceRow = document.getElementById('settingsSourceRow');
    if (sourceRow) {
        sourceRow.addEventListener('click', (ev) => {
            ev.stopPropagation();
            window.open('https://github.com/yosoyjayakumar/RDPR-SNA/', '_blank', 'noopener,noreferrer');
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSettingsPanel, { once: true });
} else {
    initSettingsPanel();
}

// Global search filter â€” filters visible cards by title or data-url-key
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.getElementById('globalSearch');
    if (!searchInput) return;
    searchInput.addEventListener('input', function() {
        const q = this.value.trim().toLowerCase();
        const cards = document.querySelectorAll('.card');
        cards.forEach(card => {
            const title = (card.querySelector('.card-title') && card.querySelector('.card-title').textContent || '').toLowerCase();
            const key = (card.getAttribute('data-url-key') || '').toLowerCase();
            const match = !q || title.includes(q) || key.includes(q);
            card.style.display = match ? '' : 'none';
        });

        // Hide sections that don't have any visible cards
        const sections = document.querySelectorAll('.section');
        sections.forEach(section => {
            const hasVisible = Array.from(section.querySelectorAll('.card')).some(card => card.style.display !== 'none');
            section.style.display = hasVisible ? '' : 'none';
        });
    });
    initNumericKeypad();
});

