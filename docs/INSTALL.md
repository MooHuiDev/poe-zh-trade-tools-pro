# 手動安裝教學

一般使用者建議直接安裝商店版：
- Chrome 線上應用程式商店：https://chromewebstore.google.com/detail/poe-zh-trade-tools-pro/olebcconlpeiohdbglmhdggklbajcelc
- Firefox 附加元件（AMO）：https://addons.mozilla.org/zh-TW/firefox/addon/poe-zh-trade-tools-pro/

## Chrome（開發者模式 / Load unpacked）
1. 到 [Releases](https://github.com/MooHuiDev/poe-zh-trade-tools-pro/releases) 下載並解壓 `chrome-mv3` zip
2. 開 `chrome://extensions`，右上角開啟「開發人員模式」
3. 點「載入未封裝項目」，選解壓後的資料夾

## Firefox（暫時載入 / about:debugging）
1. 到 [Releases](https://github.com/MooHuiDev/poe-zh-trade-tools-pro/releases) 下載並解壓 `firefox-mv3` zip
2. 開 `about:debugging#/runtime/this-firefox`
3. 點「載入暫時附加元件」，選解壓資料夾內的 `manifest.json`

> 注意：Firefox 的暫時附加元件在**重新啟動瀏覽器後會失效**；永久安裝請至 AMO 商店。  
> 此為未封裝 / 手動安裝，書籤等資料與商店版分開；一般使用者建議等商店自動更新。
