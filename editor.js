// === EDITOR LOGIC ===
const Editor = {
    init() {
        const editor = document.getElementById('editor');
        if (!editor) return;

        // Auto-save on input
        editor.addEventListener('input', () => {
            FileManager.updateCurrentFile(editor.value);
            FileManager.updateInfo();
            this.showSaved();
        });

        // Update cursor position
        editor.addEventListener('keyup', () => this.updateCursorInfo());
        editor.addEventListener('click', () => this.updateCursorInfo());

        // Tab support
        editor.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = editor.selectionStart;
                const end = editor.selectionEnd;
                editor.value = editor.value.substring(0, start) + '    ' + editor.value.substring(end);
                editor.selectionStart = editor.selectionEnd = start + 4;
            }
        });

        // Symbol buttons
        document.querySelectorAll('.btn-symbol').forEach(btn => {
            btn.onclick = () => this.insertSmartSymbol(btn.dataset.symbol);
        });
    },

    updateCursorInfo() {
        const editor = document.getElementById('editor');
        const cursorInfo = document.getElementById('cursor-info');
        
        if (editor && cursorInfo) {
            const text = editor.value.substring(0, editor.selectionStart);
            const lines = text.split('\n');
            const line = lines.length;
            const col = lines[lines.length - 1].length + 1;
            cursorInfo.textContent = `Ln ${line}, Col ${col}`;
        }
    },

    insertSmartSymbol(sym) {
        const editor = document.getElementById('editor');
        if (!editor) return;

        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const text = editor.value;
        const selectedText = text.substring(start, end);

        const pairs = { 
            '()': ')', 
            '{}': '}', 
            '[]': ']', 
            '""': '"', 
            "''": "'", 
            '``': '`',
            ';': '',
            '=': ''
        };

        if (selectedText) {
            // Wrap selected text
            const closeSym = pairs[sym] || sym;
            const wrapped = sym.charAt(0) + selectedText + closeSym;
            editor.value = text.substring(0, start) + wrapped + text.substring(end);
            editor.setSelectionRange(start, end + wrapped.length);
        } else {
            // Insert pair with cursor in middle
            const closeSym = pairs[sym] || '';
            const insert = sym.charAt(0) + closeSym;
            editor.value = text.substring(0, start) + insert + text.substring(end);
            editor.setSelectionRange(start + 1, start + 1);
        }

        editor.focus();
        editor.dispatchEvent(new Event('input'));
    },

    showSaved() {
        const status = document.getElementById('status');
        if (status) {
            status.textContent = '✓ Saved';
            setTimeout(() => {
                status.textContent = '✓ Saved';
            }, 2000);
        }
    },

    format() {
        const editor = document.getElementById('editor');
        if (!editor) return;

        // Simple format (just trim and normalize whitespace)
        let code = editor.value;
        code = code.replace(/\t/g, '    ');
        editor.value = code;
        editor.dispatchEvent(new Event('input'));
    },

    toggleWrap() {
        const editor = document.getElementById('editor');
        if (!editor) return;

        if (editor.style.whiteSpace === 'nowrap') {
            editor.style.whiteSpace = 'pre-wrap';
        } else {
            editor.style.whiteSpace = 'nowrap';
        }
    }
};
