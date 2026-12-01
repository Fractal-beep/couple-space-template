# 情侣空间 Vercel 部署说明

本模板可以作为 Next.js 项目部署到 Vercel。

## 本地运行

```bash
npm install
npm run dev
```

打开终端显示的本地地址，通常是 `http://localhost:3000`。

## 修改客户信息

主要改这个文件：

```text
config/client.config.ts
```

可以修改：

- App 名称和标题
- 女生名字 / 男生名字
- 恋爱纪念日
- 首页顶部文案
- 默认城市和天气坐标
- 默认待办、习惯、纪念日、心愿
- 默认主题：`kitty` / `kuromi` / `korean` / `minimal`

## 当前模板状态

- Supabase 默认关闭
- 不在前端直连 AI API
- 数据默认保存在本机 localStorage
- 底部栏已合并成：首页 / 天气 / 例假 / 管家 / 更多
- 更多里包含：任务中心、情侣小游戏、共同桌宠、心情、纪念日、心愿、地图

## 部署

上传到 Vercel 后，Vercel 会自动识别 Next.js 项目。

部署前可先检查：

```bash
npm run typecheck
npm run build
```
