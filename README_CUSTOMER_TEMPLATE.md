# 情侣空间客户模板

这是一份可公开分享的客户模板，人物使用“小明 / 小红”，应用名称为“小红空间”。使用说明与数据隐私说明见 `README.md`，Supabase 同步默认关闭。

## 客户信息修改入口

主要修改这个文件：

```txt
config/client.config.ts
```

常改字段：

- `appName`：安装到手机桌面时显示的 App 名
- `appTitle`：网页标题
- `girlName` / `boyName`：两个人的名字
- `anniversaryDate`：恋爱开始日期，格式 `YYYY-MM-DD`，不填则首页显示“恋爱待设置”
- `customMessage`：顶部文案
- `weatherLocation`：可选备用城市和坐标，坐标默认为 `null`，不预设具体地点
- `sync.roomCode`：双人同步房间码，默认为空；未来开启同步时由使用者自行设置
- `pet.name`：桌宠/小猫名称预留配置
- `defaults.todos` / `defaults.habits` / `defaults.wishes`：默认待办、习惯、小心愿

## 默认关闭的功能

- 相册：已从模板中移除
- 云同步：`sync.enabled` 默认为 `false`
- 主题切换：`features.showThemeSwitcher` 默认为 `false`

## 本地运行

```bash
npm install
npm run dev
```

然后打开终端显示的本地地址。

## 生成可部署静态包

```bash
npm run build
```

构建后会生成 `out/`，可以直接上传到 Netlify。
