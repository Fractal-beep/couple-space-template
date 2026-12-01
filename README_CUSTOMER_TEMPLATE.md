# 情侣 App 客户模板

这是可以发给客户的完整模板版本，已移除相册页面和相册入口。

## 修改客户信息

优先修改这个文件：

```txt
config/client.config.ts
```

常用字段：

```ts
appName: "情侣空间",
appTitle: "小明的专属空间",
girlName: "小明",
boyName: "小红",
anniversaryDate: "",
customMessage: "今天也要好好爱你",
```

## 修改房间码

```ts
sync: {
  enabled: false,
  supabaseUrl: "",
  supabaseAnonKey: "",
  roomCode: "",
}
```

说明：

- `enabled: false`：不用 Supabase，网站可以直接部署，本机 localStorage 保存数据。
- `enabled: true`：配置自己的 Supabase 项目、访问规则和房间码后可使用双人同步和联机小游戏。
- 只使用客户端公开密钥。服务端密钥不能放在网页配置中。房间码不能代替身份验证和访问控制。

## 修改背景图

把新图片放进 `public/`，然后改：

```ts
assets: {
  backgrounds: {
    home: "/background.png",
    weather: "/bg-weather.png",
    period: "/bg-period.png",
    tasks: "/bg-habits.png",
    todos: "/bg-todos.png",
    anniversary: "/bg-anniversary-custom.jpg",
    map: "/bg-weather.png",
  },
}
```

## 修改桌宠

```ts
pet: {
  enabled: true,
  name: "小猫",
  color: "#fff3e8",
  floatingDefault: false,
}
```

说明：

- `enabled: false`：不显示桌宠入口和全局浮标。
- `name`：桌宠名字。
- `color`：共同桌宠页面背景色。
- `floatingDefault: false`：默认把浮标藏到右侧边缘。

## 已移除

- 相册页面
- 首页相册入口
- 真实 Supabase 密钥

## 运行

```bash
npm install
npm run dev
```

## 构建部署

```bash
npm run build
```

Netlify 发布目录：

```txt
out
```
