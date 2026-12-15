// === MAIN APP ===
const App = {
    init() {
        // Load state
        const state = Storage.load();
        
        // Initialize modules
        FileManager.init(state);
        Editor.init();
        Theme.init(state);
        
        // Load focus mode
        if (state.focusMode) {
            document.body.classList.add('is-focused');
        }
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initial load
        FileManager.loadToEditor();
        Editor.updateCursorInfo();
    },

    setupEventListeners() {
        // Theme toggle
        document.getElementById('btn-theme').onclick = () => Theme.toggle();

        // Focus mode
        document.getElementById('btn-focus').onclick = () => this.toggleFocus();
        
        // ESC to exit focus
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.body.classList.contains('is-focused')) {
                this.toggleFocus();
            }
        });

        // File management
        document.getElementById('btn-new-file').onclick = () => FileManager.createNewFile();
        document.getElementById('btn-save').onclick = () => this.save();
        
        // Editor tools
        document.getElementById('btn-format').onclick = () => Editor.format();
        document.getElementById('btn-wrap').onclick = () => Editor.toggleWrap();
        
        // Run/Preview
        document.getElementById('btn-run').onclick = () => this.runPreview();
        document.getElementById('btn-close-preview').onclick = () => this.closePreview();
        
        // Console
        document.getElementById('btn-close-console').onclick = () => this.closeConsole();
        
        // Modal
        document.getElementById('btn-close-modal').onclick = () => this.closeModal();
    },

    toggleFocus() {
        document.body.classList.toggle('is-focused');
        const isFocused = document.body.classList.contains('is-focused');
        
        const btn = document.getElementById('btn-focus');
        if (btn) {
            btn.textContent = isFocused ? '✕ Keluar Fokus' : '🎯 Fokus';
        }
        
        const state = Storage.load();
        state.focusMode = isFocused;
        Storage.save(state);
    },

    save() {
        const state = Storage.load();
        state.files = FileManager.files;
        state.currentFileIndex = FileManager.currentFileIndex;
        
        if (Storage.save(state)) {
            const statusText = document.getElementById('status-text');
            if (statusText) {
                statusText.textContent = '✓ Tersimpan';
                setTimeout(() => {
                    statusText.textContent = 'Siap';
                }, 2000);
            }
        }
    },

    runPreview() {
        const editor = document.getElementById('editor');
        const previewFrame = document.getElementById('preview-frame');
        
        if (editor && previewFrame) {
            const html = editor.value;
            previewFrame.srcdoc = html;
            
            const statusText = document.getElementById('status-text');
            if (statusText) {
                statusText.textContent = '▶ Menjalankan...';
                setTimeout(() => {
                    statusText.textContent = 'Siap';
                }, 2000);
            }
        }
    },

    closePreview() {
        const previewFrame = document.getElementById('preview-frame');
        if (previewFrame) {
            previewFrame.srcdoc = '';
        }
    },

    closeConsole() {
        const console = document.getElementById('console');
        if (console) {
            console.classList.remove('active');
        }
    },

    closeModal() {
        const modal = document.getElementById('modal');
        if (modal) {
            modal.classList.remove('active');
        }
    },

    log(message) {
        const consoleContent = document.getElementById('console-content');
        const console = document.getElementById('console');
        
        if (consoleContent && console) {
            console.classList.add('active');
            const log = document.createElement('div');
            log.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
            consoleContent.appendChild(log);
            consoleContent.scrollTop = consoleContent.scrollHeight;
        }
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
