// === FILE MANAGER ===
const FileManager = {
    files: [],
    currentFileIndex: 0,

    init(state) {
        this.files = state.files || [];
        this.currentFileIndex = state.currentFileIndex || 0;
        this.render();
    },

    render() {
        const list = document.getElementById('file-list');
        if (!list) return;

        list.innerHTML = '';
        this.files.forEach((file, index) => {
            const div = document.createElement('div');
            div.className = 'file-item' + (index === this.currentFileIndex ? ' active' : '');
            div.textContent = file.name;
            
            div.onclick = () => this.selectFile(index);
            
            div.oncontextmenu = (e) => {
                e.preventDefault();
                this.showContextMenu(e, index);
            };
            
            list.appendChild(div);
        });

        this.updateInfo();
    },

    selectFile(index) {
        this.currentFileIndex = index;
        this.render();
        this.loadToEditor();
        this.save();
    },

    loadToEditor() {
        const editor = document.getElementById('editor');
        if (editor && this.files[this.currentFileIndex]) {
            editor.value = this.files[this.currentFileIndex].content;
        }
    },

    createNewFile() {
        const name = prompt('Nama file baru:', 'file.html');
        if (name && name.trim()) {
            this.files.push({ name: name.trim(), content: '' });
            this.currentFileIndex = this.files.length - 1;
            this.render();
            this.loadToEditor();
            this.save();
        }
    },

    deleteFile(index) {
        if (this.files.length === 1) {
            alert('Tidak bisa menghapus file terakhir!');
            return;
        }
        
        if (confirm(`Hapus file "${this.files[index].name}"?`)) {
            this.files.splice(index, 1);
            if (this.currentFileIndex >= this.files.length) {
                this.currentFileIndex = 0;
            }
            this.render();
            this.loadToEditor();
            this.save();
        }
    },

    renameFile(index) {
        const newName = prompt('Nama baru:', this.files[index].name);
        if (newName && newName.trim()) {
            this.files[index].name = newName.trim();
            this.render();
            this.save();
        }
    },

    showContextMenu(event, index) {
        const action = prompt(
            `File: ${this.files[index].name}\n1. Rename\n2. Hapus\nPilih (1/2):`
        );
        
        if (action === '1') this.renameFile(index);
        if (action === '2') this.deleteFile(index);
    },

    updateCurrentFile(content) {
        if (this.files[this.currentFileIndex]) {
            this.files[this.currentFileIndex].content = content;
        }
    },

    updateInfo() {
        const fileInfo = document.getElementById('file-info');
        const lineInfo = document.getElementById('line-info');
        
        if (fileInfo) {
            fileInfo.textContent = `📁 ${this.files.length} files`;
        }
        
        if (lineInfo && this.files[this.currentFileIndex]) {
            const lines = this.files[this.currentFileIndex].content.split('\n').length;
            lineInfo.textContent = `📝 ${lines} lines`;
        }
    },

    save() {
        const state = Storage.load();
        state.files = this.files;
        state.currentFileIndex = this.currentFileIndex;
        Storage.save(state);
    },

    getState() {
        return {
            files: this.files,
            currentFileIndex: this.currentFileIndex
        };
    }
};
