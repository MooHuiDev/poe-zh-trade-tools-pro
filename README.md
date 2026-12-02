<div align="center">
  <img src="assets/logo.webp" alt="Poe Zh Trade Tools Pro" width="120" />
  <h1>Poe Zh Trade Tools Pro</h1>
  <p>流亡黯道官方交易站的輔助工具 — 支援繁體 / 簡體中文化。</p>
  <p>A companion for the official Path of Exile trade site — with Traditional / Simplified Chinese localization.</p>
</div>

> **本擴充與 Grinding Gear Games 無關,未獲其授權或背書;「Path of Exile」為 GGG 之商標。**
>
> Not affiliated with, authorized, or endorsed by Grinding Gear Games.
> "Path of Exile" is a trademark of Grinding Gear Games.

> **適用範圍 / Scope:** 支援**《流亡黯道》一代(PoE1)與二代(PoE2)**的官方交易站(國際服、台服);<br>
> 市集中文化用於國際服,兩代各自使用該代的遊戲資料,不會混用。<br>
> 注意:本工具不支援中國服(騰訊)。
>
> Supports the official trade sites (international and Taiwan) of **Path of Exile 1 (PoE1) and Path of Exile 2 (PoE2)**;<br>
> Chinese localization applies to the international site, and each game uses its own data — never mixed.<br>
> Note: this tool does not support the Tencent (China) realm.

---

## 中文

**Poe Zh Trade Tools Pro** 是一個 Chrome & FireFox 的擴充元件,為流亡黯道官方交易站加入輔助側邊欄
與多項便利功能,並可選擇將交易站中文化(繁體或簡體),且中英雙向皆可搜尋。

### 功能
- 書籤與資料夾:儲存交易搜尋;支援子資料夾(一層),搜尋可用拖曳或選單在資料夾間搬移
- 搜尋歷史
- 結果工具:混沌石 / 神聖石 / 崇高石等值定價(透過 poe.ninja)、快速屬性 / 武器 /
  價格篩選預設
- 可選的繁體 / 簡體中文化(一代、二代皆支援):篩選器、詞綴、物品名稱、通貨、結果卡片全面中文化,中英雙向皆可搜尋;譯文取自遊戲檔,與台服官方用詞一致
- 支援傳奇物品/技能寶石一鍵開啟 PoEDB、PoE Wiki(二代連到 PoE2DB、PoE2 Wiki)
- 完整備份與還原:書籤、設定存成一個檔案;還原時可選「合併」(只補回缺的)或「完全還原」
- 選配的跨裝置同步:可將書籤與資料夾透過瀏覽器內建同步在你的裝置間同步(**預設關閉**)
- 預設所有資料(書籤、歷史、設定)都留在本機;只有在你主動開啟同步時,書籤與資料夾才會透過瀏覽器帳號同步

### 安裝
- Chrome 線上應用程式商店:https://chromewebstore.google.com/detail/poe-zh-trade-tools-pro/olebcconlpeiohdbglmhdggklbajcelc
- Firefox 附加元件(AMO):https://addons.mozilla.org/zh-TW/firefox/addon/poe-zh-trade-tools-pro/
- 從原始碼:見下方 **Build**,再依瀏覽器載入:
  - **Chrome**:開 `chrome://extensions` → 開發者模式 → 載入未封裝項目,選 `build/chrome-mv3`。
  - **Firefox**:開 `about:debugging` →「載入暫時附加元件」→ 選 `build/firefox-mv3` 內的 `manifest.json`。

---

## English

**Poe Zh Trade Tools Pro** is a Chrome & Firefox extension that adds a companion sidebar
and quality-of-life tools to the official Path of Exile trade website, and can
optionally translate the trade site into Traditional or Simplified Chinese with
search that works in both Chinese and English.

### Features
- Bookmarks and folders for saved trade searches — with one level of sub-folders, and moving searches between folders by drag or menu
- Search history
- Result tools: Chaos / Divine / Exalted equivalent pricing (via poe.ninja),
  quick stat / weapon / price filter presets
- Optional Traditional / Simplified Chinese localization (PoE1 and PoE2) of stat
  filters, item mods, item names, currencies and result cards — bilingual
  (Chinese + English) search; wording taken from the game files, matching the
  official Taiwan site
- One-click PoEDB / PoE Wiki links on unique items & skill gems (PoE2 items open PoE2DB / PoE2 Wiki)
- Full backup & restore of bookmarks and settings in one file; restore can "merge" (add back only what's missing) or fully replace
- Optional cross-device sync: bookmarks and folders can sync across your devices via the browser's built-in Sync (**off by default**)
- By default all data (bookmarks, history, settings) stays on your device; only when you turn sync on do bookmarks and folders travel through your browser account

### Install
- Chrome Web Store: https://chromewebstore.google.com/detail/poe-zh-trade-tools-pro/olebcconlpeiohdbglmhdggklbajcelc
- Firefox Add-on (AMO): https://addons.mozilla.org/firefox/addon/poe-zh-trade-tools-pro/
- From source: see **Build** below, then load per browser:
  - **Chrome**: open `chrome://extensions` → Developer mode → Load unpacked → pick `build/chrome-mv3`.
  - **Firefox**: open `about:debugging` → "Load Temporary Add-on" → pick `manifest.json` inside `build/firefox-mv3`.

### Build
```bash
pnpm install
pnpm run build:chrome    # output in build/chrome-mv3
pnpm run build:firefox   # output in build/firefox-mv3
```

### Privacy
The extension has no server and never receives your data. By default everything
is stored locally. If you turn on the optional bookmark sync, your bookmarks and
folders are synced through your browser's own Sync service (your Google / Mozilla
account) — not through us. Search history and other data always stay local.
See [store/PRIVACY-POLICY.md](store/PRIVACY-POLICY.md).

---

## Credits / 致謝
本專案基於 KroxiLabs 的開源專案 **[Poe Trade Plus](https://github.com/KroxiLabs/Kroxitrade)**(MIT 授權);繁體 / 簡體中文化與整合由 **MooHui Dev** 製作。

Based on the open-source **[Poe Trade Plus](https://github.com/KroxiLabs/Kroxitrade)**
by KroxiLabs, licensed under the MIT License. The Traditional / Simplified
Chinese localization and integration is by **MooHui Dev**.

部分中文翻譯資料參考自 **[PoEDB](https://poedb.tw/)**(chuanhsing 製作),特此致謝。

Some Chinese translation data references **[PoEDB](https://poedb.tw/)** (by chuanhsing) — thanks!

跨裝置同步書籤的設計,參考了 **[@javijec](https://github.com/javijec)**(Poe Trade Plus)分享的分塊儲存與遷移安全作法,特此致謝。

The cross-device bookmark sync design was informed by the chunked-storage and safe-migration approach kindly shared by **[@javijec](https://github.com/javijec)** (Poe Trade Plus) — thanks!

## License / 授權

本專案**程式碼**以 [MIT License](LICENSE) 授權(原始專案 © KroxiLabs「Poe Trade Plus」;繁 / 簡中文化分支 © MooHui Dev)。

`data/` 目錄內的**翻譯資料檔為第三方內容,不在 MIT 授權範圍**,各依其來源授權:
- 《Path of Exile》與《Path of Exile 2》遊戲文本(詞綴、物品 / 傳奇名稱、通貨等)為 **Grinding Gear Games** 之智慧財產;本專案僅作為玩家社群中文化工具使用。
- 部分中文翻譯資料參考自 **[PoEDB](https://poedb.tw/)**(chuanhsing)。
- 簡體中文轉換使用 **[OpenCC](https://github.com/BYVoid/OpenCC)** 衍生字典(Apache-2.0)。

「Path of Exile」為 Grinding Gear Games 之商標;本專案為玩家社群工具,與 GGG 無關。

---

The extension **code** is under the [MIT License](LICENSE) (original © KroxiLabs "Poe Trade Plus"; Traditional / Simplified Chinese localization fork © MooHui Dev).

The **translation data files under `data/` are third-party content and are NOT covered by the MIT license**; each remains under its own source's terms:
- Path of Exile and Path of Exile 2 game text (stat descriptions, item / unique names, currencies) is the intellectual property of **Grinding Gear Games**; used here solely for a community localization tool.
- Some Chinese translation data references **[PoEDB](https://poedb.tw/)** (chuanhsing).
- Simplified-Chinese conversion uses dictionaries derived from **[OpenCC](https://github.com/BYVoid/OpenCC)** (Apache-2.0).

"Path of Exile" is a trademark of Grinding Gear Games. This is a community fan tool, not affiliated with GGG.
