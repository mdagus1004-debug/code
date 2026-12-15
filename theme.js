// === THEME MANAGEMENT ===
const Theme = {
    init(state) {
        const theme = state.theme || 'light';
        this.apply(theme);
    },

    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.updateButton(theme);
        this.save(theme);
    },

    toggle() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        this.apply(next);
    },

    updateButton(theme) {
        const btn = document.getElementById('btn-theme');
        if (btn) {
            btn.textContent = theme === 'dark' ? '☀️ Siang' : '🌙 Malam';
        }
    },

    save(theme) {
        const state = Storage.load();
        state.theme = theme;
        Storage.save(state);
    },

    getCurrent() {
        return document.documentElement.getAttribute('data-theme') || 'light';
    }
};
