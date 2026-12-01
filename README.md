# 情侣空间 · 情侣 PWA 模板

移动端优先的粉色情侣空间，基于 Next.js、React 和 localStorage。示例人物统一使用“小明 / 小红”，可修改后本地运行或部署为独立网站。

## 本地运行

使用 Node.js 20.9 或更高版本，在项目文件夹打开终端：

```bash
npm ci
npm run dev
```

打开终端显示的本地地址。修改并保存文件后即可在浏览器查看效果。

## 修改示例信息

编辑 `config/client.config.ts`：

- `appName` / `appTitle`：App 名称与网页标题，默认“小红空间”。
- `girlName` / `boyName`：示例名字“小红 / 小明”。
- `customMessage`：首页顶部文案。
- `anniversaryDate`：恋爱日期，默认为空，设置时使用 `YYYY-MM-DD`。
- `defaults`：默认待办、习惯、小心愿；纪念日列表默认为空。
- `pet.name`：宠物名称的预留配置。

PWA 安装名称同时维护在 `public/manifest.webmanifest`，图标位于 `public/icons/`。

## 部署

```bash
npm run build
```

将生成的 `out/` 文件夹上传 Netlify 即可。也可以把源码仓库导入 Vercel，以 Next.js 项目部署。定位功能在本机 localhost 或 HTTPS 网站上使用。

## 数据与隐私

- 仓库不包含使用者的浏览器 localStorage 数据；经期、日记、小纸条、纪念日和定位记录初始为空。
- 默认没有个人照片或背景，图标为不带姓名的通用图案。
- Supabase 同步默认关闭，地址、密钥和房间码均为空，不请求 Supabase。
- 开启天气定位并获准后，会把保留两位小数的坐标发送给 Open-Meteo 获取天气；默认没有备用城市坐标。定位失败时显示未获取天气。
- 手动开启地图定位后，OpenStreetMap 会接收显示地图所需的坐标；地图不等于完全离线功能。
- “清除本机数据”仅清除本项目的 localStorage，并刷新页面。
- 甜言蜜语使用本地文案，没有真实 AI API 请求；相册已移除，主题切换默认隐藏。

准备公开修改后的代码时，请再次检查自己的配置、图片及文字；不要提交实际房间码、账户凭据或记录导出文件。未来开启双人同步时，需要独立配置身份验证和访问权限，房间码不能代替登录与授权。

依赖、构建缓存、环境配置和压缩包已列入 `.gitignore`；公开源码包也不包含这些文件。

## 开源许可

本项目使用 [MIT License](LICENSE)，可免费使用、修改和分发，也允许商业使用。再分发时请保留版权声明和许可证。第三方依赖遵循各自的许可证。
