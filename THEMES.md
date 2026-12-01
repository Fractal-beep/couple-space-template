# Theme Templates

Edit `config/client.config.ts` and change `theme`.

Available themes:

- `kitty`: original pink Kitty style
- `kuromi`: dark purple, cute-cool style
- `korean`: soft Korean pastel style
- `minimal`: clean black/white minimal style

Example:

```ts
export const clientConfig = {
  theme: "korean",
  appName: "客户名字空间",
  // ...
};
```

Set page backgrounds under `assets.backgrounds` in `config/client.config.ts`. Put the source images in `public/`.

PWA icon paths are defined in `public/manifest.webmanifest` and `app/layout.tsx`.

