const OfflineQR = {
    draw(container, text, size = 160) {
        if (!container) return;

        const render = () => {
            try {
                const qr = qrcode(0, 'M');
                qr.addData(text);
                qr.make();
                const count = qr.getModuleCount();
                const cell = Math.floor(size / (count + 2));
                const realSize = cell * (count + 2);

                const canvas = document.createElement('canvas');
                canvas.width = realSize;
                canvas.height = realSize;
                canvas.style.cssText = 'display:block; border-radius:6px;';
                const ctx = canvas.getContext('2d');

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, realSize, realSize);

                ctx.fillStyle = '#0f172a';
                for (let r = 0; r < count; r++) {
                    for (let c = 0; c < count; c++) {
                        if (qr.isDark(r, c)) {
                            ctx.fillRect((c + 1) * cell, (r + 1) * cell, cell, cell);
                        }
                    }
                }
                container.innerHTML = '';
                container.appendChild(canvas);
            } catch (e) {
                container.innerHTML = `<div style="color:#0f172a; font-weight:900; font-size:0.85rem; padding:10px; word-break:break-all;">${text}</div>`;
            }
        };

        if (typeof qrcode !== 'undefined') {
            render();
            return;
        }

        const urls = [
            ['https:/', 'cdn.jsdelivr.net', 'npm', 'qrcode-generator@1.4.4', 'qrcode.min.js'].join('/'),
            ['https:/', 'unpkg.com', 'qrcode-generator@1.4.4', 'qrcode.min.js'].join('/'),
            ['https:/', 'https://cloudflare.com', 'ajax', 'libs', 'qrcode-generator', '1.4.4', 'qrcode.min.js'].join('/')
        ];

        const tryLoad = (idx) => {
            if (idx >= urls.length) {
                container.innerHTML = `<div style="color:#0f172a; font-weight:900; font-size:0.85rem; padding:10px; word-break:break-all;">${text}</div>`;
                return;
            }
            const s = document.createElement('script');
            s.src = urls[idx];
            s.onload = render;
            s.onerror = () => tryLoad(idx + 1);
            document.head.appendChild(s);
        };

        tryLoad(0);
    }
};
