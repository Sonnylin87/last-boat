# 末班船

瀏覽器就能玩的 3D 搜打撤遊戲：潛入封鎖區搜刮物資，在時間到之前活著離開。可以單人玩，也可以最多 4 人連線合作。

**開始玩：https://sonnylin87.github.io/last-boat/**

## 和朋友一起玩

1. 上方選「組隊」→「開房間」，把網址或 6 位數房號傳給朋友。
2. 朋友打開網址，選「組隊」→「加入」，再按「準備好了」。
3. 房主按「出發」。房主的電腦負責計算敵人，遊戲中不要關掉或切換分頁。

連線是玩家的瀏覽器直接互連（WebRTC），配對使用 PeerJS 的公開服務，所以同房的玩家在技術上看得到彼此的 IP 位址，請只和認識的人玩。部分學校或公司網路會擋掉這種連線。

建議用電腦的 Chrome 或 Edge，並用滑鼠鍵盤操作。按鍵說明在遊戲的「設定」頁。存檔放在自己的瀏覽器裡，清除瀏覽資料會一起刪掉。

## 使用的素材

- [three.js](https://threejs.org/)、[PeerJS](https://peerjs.com/)：MIT 授權，授權文字在 `vendor/`
- 四位主角以 [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) 為底：MIT 授權，授權文字在 `vendor/LICENSE-rocketbox.md`
- 主角的部分零件採 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，已改色、減面和調整形狀：
  - [Military Character Kit 1.1](https://sketchfab.com/3d-models/military-character-kit-11-cc0-bf37b98b99534ed2b5eb4507f0564e1d)，britdawgmasterfunk（裝備、頭盔）
  - [TNV/DTNVS](https://sketchfab.com/3d-models/tnvdtnvs-10c5c86971ff443caba9a7e2fe33abd1)，AntijnvanderGun（夜視鏡）
  - [Ponytail Hair for Character](https://sketchfab.com/3d-models/ponytail-hair-for-character-8ddc5c1c6cda49bc80c9f3a675b0a6c4)，Marc Sawyer（頭髮）
  - [Earmuffs With Radio](https://sketchfab.com/3d-models/earmuffs-with-radio-9e308582b90746d986ec3999ab42a6d5)，Lassi Kaukonen（耳機）
- 師大路地圖的道路和建築輪廓：© [OpenStreetMap](https://www.openstreetmap.org/copyright) 貢獻者，ODbL 授權；店名皆為虛構
- 其他人物、動作、材質以 MakeHuman、Mesh2Motion、Poly Haven 的 CC0 素材為底
- 真槍聲剪自 [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library)（CC0；Ben Jaszczak、Brian Nelson、Kevin Heras、Matthew Nanney）
- 撤離動畫的聲音剪自 [BigSoundBank](https://bigsoundbank.com/)（CC0；Joseph SARDIN）
- 槍、地圖、圖示、其他音效是程式產生；公司、人物、地名皆為虛構
