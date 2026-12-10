# 手動安裝與同步說明

一般使用者建議直接安裝商店版：
- Chrome 線上應用程式商店：https://chromewebstore.google.com/detail/poe-zh-trade-tools-pro/olebcconlpeiohdbglmhdggklbajcelc
- Firefox 附加元件（AMO）：https://addons.mozilla.org/zh-TW/firefox/addon/poe-zh-trade-tools-pro/

## 手動安裝

### Chrome（開發者模式 / Load unpacked）
1. 到 [Releases](https://github.com/MooHuiDev/poe-zh-trade-tools-pro/releases) 下載並解壓 `chrome-mv3` zip
2. 開 `chrome://extensions`，右上角開啟「開發人員模式」
3. 點「載入未封裝項目」，選解壓後的資料夾

### Firefox（暫時載入 / about:debugging）
1. 到 [Releases](https://github.com/MooHuiDev/poe-zh-trade-tools-pro/releases) 下載並解壓 `firefox-mv3` zip
2. 開 `about:debugging#/runtime/this-firefox`
3. 點「載入暫時附加元件」，選解壓資料夾內的 `manifest.json`

> 注意：Firefox 的暫時附加元件在**重新啟動瀏覽器後會失效**；永久安裝請至 AMO 商店。
> 此為未封裝 / 手動安裝，書籤等資料與商店版分開；一般使用者建議等商店自動更新。

## 跨裝置同步

> ⚠️ **關於跨裝置同步書籤（手動安裝限定說明）**：
> 此功能只在 **Chrome 線上商店版** 與 **Firefox**（AMO 或手動皆可）能跨裝置同步。
> 若你在 **Chrome 以「載入未封裝項目」手動安裝**本 zip（不論全新裝或手動升級），
> 因為每台電腦分配到的擴充 ID 不同，**書籤不會跨裝置同步**（開關仍可開，但只會寫在本機）。
> 需要跨裝置同步，請改裝 **Chrome 商店版**。

> ⏱️ **同步生效時間**：同步由**瀏覽器**負責（不是本擴充），不是即時的；本擴充只有開 / 關，沒有「立即同步」按鈕。
> **Chrome**：通常數秒到約 1 分鐘，**自動**同步、沒有手動觸發鈕，稍等即可。
> **Firefox**：大約每 **10 分鐘**同步一次；可點右上角 **Firefox 帳號選單 →「立即同步 / Sync Now」**（Firefox 內建功能）加速。
> 另一台沒馬上更新屬正常。
