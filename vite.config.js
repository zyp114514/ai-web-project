import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const root = dirname(fileURLToPath(import.meta.url));
const SERIES_DIR = resolve(root, 'series');

/**
 * 多页面入口：根目录的 *.html 与 series/*.html 都会被自动识别。
 * templates/、dist/、node_modules/ 等目录不参与扫描。
 * 各页面共用同一份 JS / CSS 资源（抽成共享 chunk），
 * 因此在页面间跳转时样式与主题能无缝延续。
 */
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'templates', '.git', '.preview', 'scripts', 'src']);

function htmlInputs() {
  const found = {};
  const scan = (dir, prefix = '') => {
    for (const name of fs.readdirSync(dir)) {
      const full = resolve(dir, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        if (IGNORED_DIRS.has(name)) continue;
        scan(full, `${prefix}${name}/`);
      } else if (name.endsWith('.html')) {
        found[prefix + name.replace(/\.html$/, '')] = full;
      }
    }
  };
  scan(root);
  return found;
}

/**
 * 在 file:// 协议下，浏览器会以 CORS 为由拦截 type="module" 脚本与
 * 带 crossorigin 的样式表，页面会变成无样式状态。
 * 这里注入一段内联脚本（内联不受 file:// 限制）给出明确提示与启动方式。
 */
function fileProtocolHint() {
  return {
    name: 'file-protocol-hint',
    apply: 'build',
    transformIndexHtml(html) {
      const hint = `
    <script>
      (function () {
        if (location.protocol !== 'file:') return;
        var tip = document.createElement('div');
        tip.setAttribute('role', 'alert');
        tip.style.cssText = 'position:fixed;inset:auto 0 0 0;z-index:9999;padding:14px 18px;' +
          'background:#111;color:#f4f4f6;font:14px/1.7 system-ui,"Microsoft YaHei",sans-serif;' +
          'border-top:2px solid #e22718;box-shadow:0 -8px 30px rgba(0,0,0,.5)';
        tip.innerHTML = '<b style="color:#e22718">请通过本地静态服务器打开本页</b>' +
          '<br>直接双击打开（file://）会被浏览器拦截模块脚本与样式表，页面无法正常显示。' +
          '<br>在项目目录执行任意一条后访问 <code style="color:#e22718">http://localhost:8080</code>：' +
          '<br><code style="display:inline-block;margin-top:6px;padding:2px 8px;background:#222;border-radius:3px">npx serve dist</code> ' +
          '<code style="display:inline-block;margin:6px 0 0 6px;padding:2px 8px;background:#222;border-radius:3px">python -m http.server 8080 --directory dist</code>';
        document.body.appendChild(tip);
      })();
    </script>`;
      return html.replace('</body>', `${hint}\n  </body>`);
    },
  };
}

const inputs = htmlInputs();

export default defineConfig({
  // 使用相对路径，dist 可以放在任意子目录下用静态服务器打开
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: true,
    reportCompressedSize: false,
    target: 'es2019',
    rollupOptions: {
      input: inputs,
      output: {
        // 共享资源集中放在 assets/，页面入口 chunk 也带版本哈希
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    port: 5173,
  },
  plugins: [fileProtocolHint()],
});

// 提示开发者哪些页面会被构建（构建时打印一次即可）
export { SERIES_DIR };
