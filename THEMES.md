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
  appName: "小红空间",
  // ...
};
```

Theme switching is hidden by default. Set `features.showThemeSwitcher` to `true` to show it.

Generic, unnamed app icons are in `public/icons/`. The template uses a plain pink background in `app/globals.css` and includes no personal background images.

