// === STORAGE MANAGEMENT ===
const STORAGE_KEY = 'mavix_v15_data';

const Storage = {
    load() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error('Error loading state:', e);
        }
        
        // Default state
        return {
            files: [{ name: 'index.html', content: '<h1>Halo M@vix</h1>' }],
            currentFileIndex: 0,
            theme: 'light',
            focusMode: false,
            autoSave: true
        };
    },

    save(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (e) {
            console.error('Error saving state:', e);
            return false;
        }
    },

    clear() {
        localStorage.removeItem(STORAGE_KEY);
    }
};
