import { defineConfig } from "vitest/config";

// Mặc định chỉ chạy kiểm thử của game mới. Bản cũ (src/ban-cu) đã đóng băng, muốn chạy thì: npm run test:cu
const old = process.env.BAN_CU === "1";
export default defineConfig({
  test: {
    testTimeout: 60000,
    include: old ? ["src/ban-cu/**/*.test.ts"] : ["src/**/*.test.ts"],
    exclude: old ? ["node_modules/**"] : ["src/ban-cu/**", "node_modules/**"]
  }
});
