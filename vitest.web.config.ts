import { defineConfig, mergeConfig } from 'vitest/config';
import web from './frontend/vite.config';

// 沿用网页的路径别名和组件编译规则，不加载桌面端的启动脚本。
export default mergeConfig(web, defineConfig({
  test: { include: ['frontend/src/**/__tests__/*.test.{ts,tsx}'] },
}));
