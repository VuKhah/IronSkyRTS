import { defineConfig, type Plugin } from "vite";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";

// base "./": đường dẫn tương đối, để bản build chạy được ở bất kỳ thư mục con nào (GitHub Pages: /<tên-repo>/).
// Mỗi trang HTML là một "điểm vào" riêng: game (index.html), bản cũ đã đóng băng (ban-cu.html), Xưởng Mô Hình (models.html), Bản Vẽ Mặt Bằng (plan.html).
/**
 * Chỉ khi chạy dev: Bản Vẽ Địa Hình (map-editor.html) đọc / ghi bản vẽ ở Docs/maps/<mã>/layout.json qua /__layout/<mã>,
 * để người dùng tô trên trang và Claude sửa thẳng file, hai bên thấy cùng một bản.
 */
function layoutStore(): Plugin {
  return {
    name: "layout-store",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__layout/", (req, res) => {
        const name = (req.url ?? "").replace(/^\//, "").split("?")[0];
        if (!/^[a-z0-9-]+$/.test(name)) {
          res.statusCode = 400;
          return res.end();
        }
        const dir = `Docs/maps/${name}`;
        const file = `${dir}/layout.json`;
        if (req.method === "PUT") {
          let body = "";
          req.on("data", (c) => (body += c));
          req.on("end", () => {
            mkdirSync(dir, { recursive: true });
            writeFileSync(file, body);
            res.end("ok");
          });
          return;
        }
        if (!existsSync(file)) {
          res.statusCode = 404;
          return res.end();
        }
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        res.end(readFileSync(file, "utf8"));
      });
    }
  };
}

/** Dấu vân tay của luật chơi. Ván lưu là dãy lệnh chạy lại, nên luật hay số liệu đổi một chữ là ván cũ không chạy lại đúng nữa. */
function rulesMark(): string {
  const h = createHash("sha1");
  const walk = (dir: string): void => {
    for (const f of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = `${dir}/${f.name}`;
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith(".ts") && !f.name.endsWith(".test.ts")) h.update(f.name).update(readFileSync(p, "utf8").replace(/\r/g, ""));
    }
  };
  walk("src/sim");
  walk("src/content");
  return h.digest("hex").slice(0, 10);
}

export default defineConfig({
  base: "./",
  define: { __RULES__: JSON.stringify(rulesMark()) },
  // Three.js chiếm phần lớn dung lượng (~150 KB nén): chấp nhận được, chưa cần tách nhỏ.
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        models: fileURLToPath(new URL("./models.html", import.meta.url)),
        plan: fileURLToPath(new URL("./plan.html", import.meta.url))
      }
    }
  },
  plugins: [
    layoutStore(),
    // PWA: cài game lên màn hình chính điện thoại và chơi được khi mất mạng.
    // Service worker lưu sẵn mọi file của bản build, kể cả hai kho hình đã nén (khoảng 10 MB); âm thanh do máy tự tạo nên không có tệp.
    // "autoUpdate": có bản mới trên GitHub Pages thì lần mở sau tự dùng bản mới, không hỏi người chơi.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "Iron Sky · Tổng chỉ huy chiến trường",
        short_name: "Iron Sky",
        description: "Game chiến lược thời gian thực trên trình duyệt: bạn là Tổng chỉ huy, ký tờ trình và ra lệnh cho các sư đoàn",
        lang: "vi",
        start_url: "./",
        scope: "./",
        display: "fullscreen",
        orientation: "landscape",
        background_color: "#14191a",
        theme_color: "#14191a",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "icon.svg", sizes: "any", type: "image/svg+xml" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webp,json,woff2,gz}"],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024
      }
    })
  ]
});
