// ==UserScript==
// @name         POE2 Trade 繁體中文化（自製完整版 v3）
// @namespace    http://tampermonkey.net/
// @version 4.84
// @description  POE2 國際服市集繁體中文化 — 物品/傳奇/介面(文字替換) + 詞綴(攔截 api/trade2/data 回傳,內嵌 TW 資料) 全繁中
// @author       Oiii-bin
// @match        https://www.pathofexile.com/trade2*
// @match        https://pathofexile.com/trade2*
// @grant        none
// @run-at       document-start
// @downloadURL  https://raw.githubusercontent.com/Oiii-bin/poe2-trade-zh-tw/main/poe2-trade-zh-tw.user.js
// @updateURL    https://raw.githubusercontent.com/Oiii-bin/poe2-trade-zh-tw/main/poe2-trade-zh-tw.user.js
// ==/UserScript==

// ---- 譯名核對狀態 (2026-09-03) ----
// ✅ 已用臺服 static 實拉確認：
//    Spirit        -> 精魂   (authoritative_static: "Uncut Spirit Gem (Lv N)" -> "未切割的精魂寶石（等級 N）" ×17)
//    Ultimatum Key -> 最後通牒之鑰  (臺服 Key=鑰匙: Cryptic Key->晦澀之鑰 / Reliquary Key->寶庫鑰匙；Ultimatum=最後通牒)
// ✅ v3.4 補漏（poe2db.tw 實證）：Endgame->終局(輿圖頁 Act: 終局/Atlas) / Logbook->日誌(探險日誌、瑪寇魯的日誌) /
//    Barya 系不音譯：Djinn Barya->巨靈之幣、Test of Strength/Will/Cunning/Time Barya->力量/意志/計謀/時間的測試代幣、類別=試煉代幣 /
//    Pinnacle->巔峰(static 巔峰頭目碎片) / Map Fragment->地圖碎片 / Life|Mana Flask->生命|魔力藥劑(全階藥劑名反推)。
//    trText 改單詞邊界替換：修復短鍵吃長詞（PINNACLE KEY->標記NACLE KEY、ADMIN->AD最小）。
// ✅ v3.5 篩選面板欄位補譯（50 條）：poe2db 實證 Runic Ward->符文保護(0.5 新防禦) / Sacred Water->神聖之水(絲克瑪試煉資源)；
//    本地 dump 配對 Vaal Cultivation Orb->瓦爾栽培寶珠(栽培) / Omen of Sanctification->聖化之兆(聖化) / * Reload->*裝填；
//    TWMAP 慣例 Fractured->破裂 / Desecrated->褻瀆 / Unrevealed->未揭露 / Crafted->工藝；武器類別 One-Handed/Two-Handed/Melee/Unarmed
//    以組合詞覆蓋（單手劍/雙手斧/任意雙手近戰武器…）；其餘 UI 欄位 Damage->傷害、Chance->機率、Stack Size->堆疊數量 等通用術語。
// ✅ v4.31 全站 UI 文案系統性掃描補漏（權威＝臺服官方 data 端點，免登入）：
//    餵進真實 trText 管線量化後，194 條官方文案中僅剩 8 條翻不動，全數補齊：
//    [聯盟選擇器 /api/trade2/data/leagues 順序對齊] Forbidden Rites->禁忌儀式、
//    HC Forbidden Rites->禁忌儀式 專家模式、Standard->標準模式、Hardcore->專家模式；
//    [最後通牒篩選 /api/trade2/data/filters ultimatum_hint] Ultimatum Trial Hint->最後通牒試煉提示、
//    Victorious->勝利 / Cowardly->怯懦 / Deadly->致命。
//    ⚠ 未補：SPA 外殼字串（按鈕/Verified 徽章/結果列相對時間）—— 國際服 HTML 被 Cloudflare 擋（403 挑戰頁）、
//    臺服交易站需登入，皆無權威文案可證，依硬規則不臆測（抓漏方法見 DEBUG_LOG_UNTRANSLATED 開關）。
// ✅ v4.30 上架時間下拉 + placeholder 屬性翻譯（截圖 2026-09-28 回報）：
//    「Up to an Hour Ago」等 9 個時間選項全漏翻 —— 權威來源＝臺服官方 /api/trade2/data/filters
//    （indexed 欄位，免登入可抓）：Any Time->任何時間（原「任意時間」非官方用語，已對齊）、
//    Up to an|3|12 Hours Ago->1|3|12 小時前、Up to a|3 Day(s) Ago->至多 1|3 天前、
//    Up to a|2 Week(s) Ago->至多 1|2 個禮拜前、Up to 1|2 Month(s) Ago->至多 1|2 個月前；
//    Collapse Listings by Account->透過帳號摺疊名單（官方）、Enter account name...->輸入帳號名稱...（官方為 ASCII 三點）。
//    機制修復：walk() 原本整個跳過 INPUT/TEXTAREA（保護搜尋框 value 用英文查 API），導致 placeholder 屬性永遠翻不到
//    → 改為「只譯 placeholder 屬性、不碰 value」，MutationObserver 補 attributes:true + attributeFilter。
//    註：「Verified」徽章與結果列「...AGO」相對時間，臺服交易站需登入、無權威文案可證，依硬規則不臆測。
// ✅ v3.6 Trade 篩選交易選項補譯（35 條）：站方 CSS 小型大寫顯示、DOM 實際為 Title Case（v3.5 MIN/MAX 未中即此因），
//    本輪全數 Title Case + 全大寫雙保險。Buyout or Fixed Price->一口價或定價（全短語鍵蓋過舊 Buyout->購買）、
//    Gold Fee->金幣費用 / Exalted Orb Equivalent->崇高石等值 / Collapse Listings by Account->依帳號摺疊上架 / Sale->販售。
// ✅ v3.7 Stat 篩選邏輯詞補譯（38 條）：Stat->屬性、And/Not/If->且/非/若、Count->計數、Weighted Sum->加權總和、
//    Crucible Passive Tree Path->熔爐天賦樹路徑、Mercenary Skill Group->傭兵技能群組。同時啟用「CSS uppercase 祖先自動大寫」
//    與「DEBUG_LOG_UNTRANSLATED」開關，減少後續手動補鍵並方便全面檢測漏網英文。
// ✅ v4.0 0.5.5「禁忌儀式 / Forbidden Rites」活動聯盟同步（2026-09-05）：
//    自我修復對照臺服 static 權威資料，補齊 +1 傳奇物品顯示名：
//    Legacy of Edyrn's Tusks -> 傳承．埃狄恩的曲牙（id=legacy-of-edyrns-tusks 同值；新增顯示名鍵以蓋覆交易站物品名）。
//    詞綴 TWMAP 經 data/stats 重建比對：6595 筆完全一致（+0/-0，0.5.5 未新增詞綴）；PROP 屬性標籤無新增。
// ✅ v3.3 Type 篩選下拉分類補譯（38 條）：
//    Buckler->圓盾 (tw_items 圓盾系) / Any Accessory|Gem|Jewel|Shield|Weapon|Armour->任意○○
//    / Skill|Support Gem->技能|輔助寶石 (static 未切割系推導) / Meta Gem->主要寶石 (poe2db.tw/tw/Meta_Gems，非官方 static)
//    註：Shield/Jewel/Armour 3 鍵覆蓋 PROP 同名鍵（Jewel/Armour 同值無副作用；Shield 盾->盾牌 僅影響裸 "Shield" 字串）
// ✅ v4.1 Type/Rarity 下拉全大寫補譯（截圖 2026-09-05）：
//    SCEPTRE / NORMAL / MAGIC / RARE / UNIQUE / UNIQUE (FOIL) / NON-UNIQUE 等下拉選項為「原生全大寫 DOM」，
//    非 CSS text-transform 轉換 —— 故 v3.7 的「CSS uppercase 祖先自動大寫」對此失效（找不到對應鍵）。
//    本輪對全部武器/防具/飾品/稀有度補「全大寫 + Title Case 雙保險」鍵：
//    武器 QUARTERSTAFF/SPEAR/FLAIL/SCEPTRE/BOW/STAFF/WARSTAFF/WAND/CLAW/DAGGER/CROSSBOW + 防具 HELMET/GLOVES/
//    BOOTS/BELT/AMULET/RING/JEWEL/BODY ARMOUR/ARMOUR/SHIELD + QUIVER（箭袋，新增）+
//    稀有度 NORMAL(普通)/MAGIC(魔法)/RARE(稀有)/UNIQUE(傳奇)/FOIL(鍍膜)/NON-UNIQUE(非傳奇)（全部為新增）。
// ✅ v4.2 全面體檢 + 兩項系統性優化（差距掃描器 audit_untranslated.js 量化）：
//    1) 初始化時自動展開「全大寫變體」 —— 根治 v3.6/v3.7/v4.1 反覆發生的原生全大寫 DOM 漏翻，
//       日後新增任一鍵即自動具備大寫匹配能力，不再需要手補「大寫 + Title Case」雙保險。
//    2) 補譯 21 條分類/分隔符標籤（群組 id 與分隔符順序對齊，臺服官方出處）：
//       Currency->通貨 / Sanctum->聖域 / Wombgift->胎贈 / Gems->技能寶石 /
//       Expedition->死境探險 / Vaal->瓦爾 / Delirium->譫妄異域 / Breach->裂痕聯盟 /
//       Ritual->祭祀 / Essences->精髓 / Abyssal Bones->深淵遺骸 /
//       Ultimatum Fragments->最後通牒碎片 / Pinnacle Fragments->巔峰頭目碎片 / Reliquary Keys->聖物鑰匙 /
//       Flux->溶劑 / Augments->增幅 / Liquid Emotions->液態的情感 / Catalysts->催化劑 /
//       Uncut(* )Gems->未切割的(輔助|精魂|技能)寶石 / Lineage Support Gems->血脈輔助寶石；
//       通用組合詞 Uncut->未切割的 / Lineage->血脈 / Reservation->精魂。
//    ⚠ 基底物名（武器/防具/寶石名）未納入：tw_items 與 intl_items 條目數不等且順序不保守，
//      無法可靠對齊（實測 weapon index1 = Kris Knife vs 分裂鏈錘，語義錯位），依硬規則不臆測譯名。
//      待有網路時重拉同版本兩端語料後再批次補，或由使用者提供 poe2db 截圖逐批處理。
// ✅ v4.3 中文→英文查詢橋接（使用者回饋：搜尋框打繁中查不到）：
//    根因是 trade API 只認英文物品名（GGG 資料庫為英文索引），腳本刻意不翻譯搜尋框；
//    本版新增 REV 反查表（繁中->英文，取自 DICT 值反轉、排除自動大寫變體），
//    使用者在搜尋框輸入繁中，於 IME 組字結束/貼上/變更/Enter 時自動把框內繁中詞
//    轉回英文再交給站方查詢（例：魔道權杖 -> Stoic Sceptre）。
//    限制：反查未命中的詞保持原樣；僅涵蓋 DICT 已收錄的英文名（含基底物/貨幣/稀有度等）。
// ✅ v4.4 橋接加固（使用者回饋：打英文會出現建議選單，打中文沒反應）：
//    站方建議選單多有 debounce 且部分函式庫只認 InputEvent，故 v4.3 的單次 Event 可能喚不醒。
//    改為：優先派發 InputEvent(inputType=insertText) → 50ms 後補派一次確保重新過濾 →
//    增監 keyup（部分 UI 於 keyup 讀值）→ 新增 DEBUG_LOG_BRIDGE 開關，
//    發生轉換時於 Console 印 `[POE2-ZH] 橋接 繁中→英文: X -> Y`，方便確認是否生效。
//    註：放課後 typeTransMap 亦有「輸入繁中自動檢索」；本橋接為等效自製實作（行為對齊、不抄碼）。
// ✅ v4.8 深淵輿圖天賦補譯（截圖 2026-09-08）：
//    Dark Depths -> 黑暗深淵（poe2db.tw/tw/Dark_Depths 臺服官方譯名）。
//    目前僅補名稱鍵；描述句為 Atlas Passive 效果，若後續在交易站 UI 以獨立字串出現，
//    請再附截圖與所在區段，會以 stat ID 加入 TWMAP。
// ⏸ 已查證緩辦（2026-09-05 0.5.5 上線後復查）：
//    The Aylard Exchange / The Battleborn / The Rabbi's Journals
//    此三者為 POE1 命運卡/傳奇，POE2 尚未移植——poe2db.tw 三頁全 404、本機 POE2
//    臺服/國際 dump（tw_items/intl_items/authoritative_static）均無對應，本地命中皆為
//    巧合（Animus Exchange / Rabbit Idol / rabbit-idol 圖片路徑）。故不臆測譯名、不併入 POE2 腳本。
//    若使用者於 POE2 trade 站實際仍見此類英文名，請附新截圖再議。

(function () {
  'use strict';

  // 1) 物品/傳奇/介面 對照表 EN->TW
  const DICT = {"Exalted Orb":"崇高石","Divine Orb":"神聖石","Chaos Orb":"混沌石","Orb of Alchemy":"點金石","Orb of Alteration":"變化石","Jeweller's Orb":"寶石匠的棱光石","Regal Orb":"富豪石","Vaal Orb":"瓦爾寶珠","Chromatic Orb":"幻色石","Orb of Scouring":"洗練石","Blessed Orb":"祝福石","Mirror of Kalandra":"卡蘭德的魔鏡","Annulment Orb":"抹除石","Gemcutter's Prism":"寶石匠的稜鏡","Orb of Fusing":"連線石","Glassblower's Bauble":"玻璃彈珠","Blacksmith's Whetstone":"磨刀石","Portal Scroll":"傳送卷軸","Wisdom Scroll":"智慧卷軸","Transmutation Shard":"蛻變石碎片","Alteration Shard":"變更碎片","Search":"搜尋","Filters":"篩選","Stats":"詞綴","Price":"價格","Buyout":"購買","Online":"線上","Offline":"離線","Listed":"上架","Total":"總計","Next":"下一頁","Previous":"上一頁","Sort":"排序","League":"聯盟","Category":"類別","Type":"類型","Rarity":"稀有度","Corrupted":"已腐化","Identified":"已鑑定","Unidentified":"未鑑定","Sockets":"插槽","Links":"連線","Level":"等級","Quality":"品質","Item":"物品","Seller":"賣家","Stock":"庫存","Whisper":"密語","Watch":"關注","Remove":"移除","Add":"新增","Reset":"重置","Apply":"套用","Exchange":"兌換","Bulk":"批量","increased":"提高","reduced":"降低","to maximum Life":"最大生命","to maximum Energy Shield":"最大能量護盾","to maximum Mana":"最大魔力","Fire Resistance":"火焰抗性","Cold Resistance":"冰霜抗性","Lightning Resistance":"閃電抗性","Attack Speed":"攻擊速度","Cast Speed":"施法速度","Critical Hit Chance":"暴擊率","Movement Speed":"移動速度","to Life":"生命","to Energy Shield":"能量護盾","to Mana":"魔力","to Armour":"護甲","to Evasion":"閃避","Fire Damage":"火焰傷害","Cold Damage":"冰霜傷害","Lightning Damage":"閃電傷害","Physical Damage":"物理傷害","Elemental Damage":"元素傷害","Chaos Damage":"混沌傷害","to Accuracy Rating":"命中評級","to Critical Damage":"暴擊傷害","Solar Amulet":"日耀項鍊","Amber Amulet":"琥珀護身符","Bloodstone Amulet":"血石項鍊","Jade Amulet":"翠玉護身符","Azure Amulet":"蒼藍項鍊","Gold Amulet":"帝金護身符","Stellar Amulet":"恆星項鍊","Lunar Amulet":"月神項鍊","Lapis Amulet":"海玉護身符","Crimson Amulet":"赤紅項鍊","Plate Belt":"板甲腰帶","Mail Belt":"鎖甲腰帶","Fine Belt":"精良腰帶","Double Belt":"雙層腰帶","Wide Belt":"寬大腰帶","Utility Belt":"實用腰帶","Ornate Belt":"華麗腰帶","Long Belt":"長腰帶","Rawhide Belt":"生皮腰帶","Linen Belt":"麻布腰帶","Amethyst Ring":"紫晶戒指","Heavy Belt":"重革腰帶","Topaz Ring":"黃玉戒指","Emerald Ring":"綠寶石戒指","Iron Ring":"鍛鐵戒指","Unset Ring":"潛能之戒","Ruby Ring":"紅玉戒指","Sapphire Ring":"藍玉戒指","Lazuli Ring":"青金石戒指","Gold Ring":"金光戒指","Pearl Ring":"珍珠戒指","Birthright Buckle":"天生權利扣環","Astramentis":"均衡之符","Gloam Ring":"黃昏戒指","Breach Ring":"裂痕戒指","Bijouborne":"寶石之源","Andvarius":"貪慾之記","Beacon of Azis":"阿基斯的信標","Prismatic Ring":"三相戒指","Blistering Bond":"極熱護環","Call of the Brotherhood":"意志呼喚","Choir of the Storm":"暴風之語","Carnage Heart":"屠戮之心","Coward's Legacy":"懦夫的遺產","Death Rush":"亡者呼喚","Cracklecreep":"裂紋怪客","Blackheart":"幽暗之語","Blackflame":"黯炎","Brynabas":"布萊納巴斯","Gifts from Above":"神賜","Headhunter":"獵首","Goregirdle":"血肉束腰","Defiance of Destiny":"拒絕命運","Glowswarm":"發光蟲群","Fireflower":"火焰之花","Eye of Chayula":"夏烏拉之眼","Dream Fragments":"夢語之痕","Fixation of Yix":"伊克斯的依戀","Doedre's Damning":"德瑞的魔具","Keelhaul":"船拖刑","Kalandra's Touch":"卡蘭德之觸","Idol of Uldurn":"奧敦塑像","Igniferis":"烈焰之擊","Heartbound Loop":"結魂之環","Icefang Orbit":"冰風軌跡","Levinstone":"浮游石","Ligurium Talisman":"豐金巫符","Ingenuity":"獨創","Infernoclasp":"地獄之握","Ryslatha's Coil":"瑞斯拉薩之纏","Rondel of Fragility":"弱化圓飾","Perandus Seal":"普蘭德斯之印","Seed of Cataclysm":"浩劫種子","Revered Resin":"崇敬樹脂","Original Sin":"原罪","Meginord's Girdle":"梅吉諾德的力量泉源","Polcirkeln":"極圈","Midnight Braid":"午夜護鏈","Ming's Heart":"明恩的慧心","Serpent's Egg":"毒蛇之卵","Shavronne's Satchel":"薛朗的背包","Surefooted Sigil":"穩健印記","Strugglescream":"掙扎吶喊","Stone of Lazhwar":"拉茲瓦的靈石","The Anvil":"信念之砧","The Burrower":"掘地者","Sekhema's Resolve":"絲克瑪的決意","Snakepit":"蛇巢","Soul Tether":"靈魂束縛","Ventor's Gamble":"賭神芬多","Whisper of the Brotherhood":"意志低語","Waistgate":"腰閥","Venopuncture":"脈絡針刺","Vigilant View":"警戒之視","The Everlasting Gaze":"永恆凝視","Ungil's Harmony":"恩吉爾的和諧","The Pandemonius":"群魔殿","Thief's Torment":"竊罪","Xoph's Blood":"索伏之血","Smuggler Coat":"走私者外套","Hunting Coat":"狩獵外套","Quilted Vest":"襯墊背心","Shrouded Vest":"籠罩背心","Patchwork Vest":"拼湊背心","Pathfinder Coat":"追獵者外套","Leather Vest":"皮革背心","Zerphi's Genesis":"澤佛伊的創世紀","Strider Vest":"疾行者背心","Swiftstalker Coat":"迅疾潛獵者外套","Layered Vest":"分層背心","Serpentscale Coat":"蛇鱗外套","Slipstrike Vest":"快速打擊背心","Scout's Vest":"斥侯背心","Wyrmscale Coat":"龍鱗外套","Runner Vest":"奔走者背心","Studded Vest":"鑲釘背心","Lizardscale Coat":"蜥蜴鱗外套","Riding Coat":"騎乘外套","Rhoahide Coat":"恐喙鳥皮外套","Sleek Jacket":"光滑外衣","Evangelist Garb":"傳道者裝束","Rambler Jacket":"漫步者外衣","Wayfarer Jacket":"旅人外衣","Hermit Garb":"隱士裝束","Waxed Jacket":"打蠟外衣","Marabout Garb":"修士裝束","Ascetic Garb":"苦行者裝束","Itinerant Jacket":"遊歷者外衣","Oiled Jacket":"上油外衣","Falconer's Jacket":"訓鷹者外衣","Scalper's Jacket":"投機者外衣","Plated Raiment":"鎧甲之衣","Enlightened Robe":"啟蒙長袍","Havoc Raiment":"禍害之衣","Hawker's Jacket":"飼鷹者外衣","Feathered Robe":"羽毛長袍","Tattered Robe":"殘破長袍","Hatungo Garb":"靈語者裝束","Anchorite Garb":"隱者裝束","Keth Raiment":"凱斯之衣","Hexer's Robe":"咒術師長袍","Silk Robe":"絲質之袍","Flowing Raiment":"奔流之衣","River Raiment":"河流之衣","Vile Robe":"惡毒長袍","Avian Robe":"飛羽長袍","Cursespeaker's Robe":"詛咒語者長袍","Bone Raiment":"骸骨之衣","Luxurious Robe":"奢華長袍","Champion Cuirass":"冠軍胸甲","Altar Robe":"祭壇長袍","Ceremonial Robe":"儀式長袍","Rusted Cuirass":"生鏽胸甲","Fur Plate":"毛皮鎧甲","Sacramental Robe":"聖禮長袍","Conqueror Plate":"征服者鎧甲","Votive Raiment":"還願之衣","Elementalist Robe":"元素使長袍","Adherent's Raiment":"信徒之衣","Raider Plate":"俠客鎧甲","Elegant Plate":"優雅鎧甲","Barbarian Plate":"野蠻人鎧甲","Iron Cuirass":"鍛鐵胸甲","Steel Plate":"堅鋼鎧甲","Soldier Cuirass":"士兵胸甲","Ornate Plate":"華麗鎧甲","Maraketh Cuirass":"馬拉克斯胸甲","Sandsworn Cuirass":"沙誓胸甲","Rugged Cuirass":"堅實胸甲","Dastard Armour":"惡徒護甲","Utzaal Cuirass":"奧札爾胸甲","Rogue Armour":"盜賊護甲","Vaal Cuirass":"瓦爾胸甲","Scoundrel Armour":"惡棍護甲","Stone Cuirass":"岩石胸甲","Ring Mail":"鎖鏈鍊甲","Heavy Plate":"重型鎧甲","Full Plate":"連身鎧甲","Chain Mail":"鎖鍊鎖甲","Mantled Mail":"披風鎖甲","Shrouded Mail":"遮蔽鎖甲","Vagabond Armour":"流浪者護甲","Trailblazer Armour":"開拓者護甲","Scale Mail":"鱗片鎖甲","Cloaked Mail":"斗篷鎖甲","Wanderer Armour":"漫遊者護甲","Explorer Armour":"探索者護甲","Golden Mail":"耀金鎖甲","Death Mail":"死亡鎖甲","Grand Regalia":"宏偉華服","Pilgrim Vestments":"朝聖者法衣","Lamellar Mail":"分層鎖甲","Garment":"服裝","Templar Vestments":"聖騎士法衣","Wolfskin Mantle":"狼皮披肩","Knight Armour":"騎士護甲","Pelt Mantle":"堅皮披肩","Corvus Mantle":"烏鴉披肩","Bearskin Mantle":"熊皮披肩","Death Mantle":"死亡披肩","Heartcarver Mantle":"雕心者披肩","Sacrificial Mantle":"獻祭披肩","Plated Vestments":"鎧甲法衣","Chain Vestments":"鎖鏈法衣","Shaman Mantle":"薩滿披肩","Conjurer Mantle":"巫術師披肩","Mail Vestments":"鎖甲法衣","Ironclad Vestments":"鐵甲法衣","Occultist Mantle":"秘術披肩","Bound Boots":"綑綁長靴","Rawhide Boots":"生皮長靴","Steeltoe Boots":"鐵趾長靴","Embossed Boots":"浮雕長靴","Sleek Boots":"光滑長靴","Cinched Boots":"繫帶長靴","Laced Boots":"飾帶長靴","Gilded Vestments":"鍍金法衣","Cleric Vestments":"教士法衣","Tideseer Mantle":"潮汐先知披肩","Wanderer Shoes":"漫遊者輕鞋","Silverbuckled Shoes":"銀扣輕鞋","Studded Boots":"鑲釘長靴","Serpentscale Boots":"蛇鱗長靴","Dragonscale Boots":"龍鱗長靴","Cavalry Boots":"騎兵長靴","Wayfarer Shoes":"旅行者輕鞋","Frayed Shoes":"磨損輕鞋","Lizardscale Boots":"蜥蜴鱗長靴","Threaded Shoes":"縫紉輕鞋","Velour Shoes":"絲絨輕鞋","Bound Sandals":"綑綁便鞋","Hunting Shoes":"狩獵輕鞋","Wrapped Sandals":"裹腳便鞋","Treerunner Shoes":"樹行者輕鞋","Straw Sandals":"乾草便鞋","Quickslip Shoes":"速行輕鞋","Charmed Shoes":"護符輕鞋","Laced Sandals":"飾帶便鞋","Lattice Sandals":"格子便鞋","Feathered Sandals":"羽毛便鞋","Sandsworn Sandals":"沙誓便鞋","Plated Greaves":"鎧甲脛甲","Iron Greaves":"鐵鍛脛甲","Rough Greaves":"粗糙脛甲","Silk Slippers":"絲綢便鞋","Dunerunner Sandals":"沙丘行者便鞋","Elegant Slippers":"優雅便鞋","Luxurious Slippers":"奢華便鞋","Bangled Sandals":"鐲子便鞋","Lionheart Greaves":"獅心脛甲","Stone Greaves":"岩石脛甲","Ornate Greaves":"華麗脛甲","Bronze Greaves":"青銅脛甲","Mail Sabatons":"鎖甲鎧靴","Elegant Greaves":"優雅脛甲","Carved Greaves":"雕刻脛甲","Trimmed Greaves":"鑲邊脛甲","Bulwark Greaves":"壁壘脛甲","Vaal Greaves":"瓦爾脛甲","Goldwork Sabatons":"金刺繡鎧靴","Noble Sabatons":"高貴鎧靴","Fortress Sabatons":"要塞鎧靴","Padded Leggings":"襯墊護腿","Grand Cuisses":"宏偉腿甲","Veteran Sabatons":"老兵鎧靴","Soldiering Sabatons":"軍旅鎧靴","Braced Sabatons":"加固鎧靴","Stacked Sabatons":"疊層鎧靴","Bastion Sabatons":"堅堡鎧靴","Apostle Leggings":"使徒護腿","Twig Focus":"枝條法器","Woven Focus":"編織法器","Bound Leggings":"綑綁護腿","Warlock Leggings":"術士護腿","Faithful Leggings":"信仰護腿","Pelt Leggings":"堅皮護腿","Secured Leggings":"牢固護腿","Adherent Leggings":"信徒護腿","Shamanistic Leggings":"薩滿護腿","Crystal Focus":"水晶法器","Druidic Focus":"德魯伊法器","Leyline Focus":"地脈法器","Arrayed Focus":"陣列法器","Antler Focus":"靈鹿法器","Jingling Focus":"響聲法器","Wreath Focus":"花環法器","Engraved Focus":"紋刻法器","Staghorn Focus":"鹿角法器","Tonal Focus":"音調法器","Hallowed Focus":"聖潔法器","Sacred Focus":"神聖法器","Bound Bracers":"緊縛護腕","Stalking Bracers":"潛獵護腕","Plumed Focus":"羽飾法器","Firm Bracers":"穩固護腕","Cultist Focus":"教徒法器","Hunting Bracers":"狩獵護腕","Suede Bracers":"麂皮護腕","Voodoo Focus":"巫毒法器","Spined Bracers":"棘刺護腕","Grand Bracers":"宏偉護腕","Fine Bracers":"精良護腕","Sectioned Bracers":"分段護腕","Swift Bracers":"迅疾護腕","Spiked Bracers":"尖刺護腕","Refined Bracers":"精製護腕","Barbed Bracers":"鉤刺護腕","Gauze Wraps":"紗布裹手","Bandage Wraps":"繃帶裹手","War Wraps":"戰爭裹手","Torn Gloves":"撕裂手套","Spiral Wraps":"盤繞裹手","Adorned Wraps":"裝飾裹手","Vaal Wraps":"瓦爾裹手","Furtive Wraps":"隱秘裹手","Sombre Gloves":"暗淡手套","Cambric Wraps":"棉布裹手","Elegant Wraps":"優雅裹手","Linen Wraps":"麻布裹手","Gold Gloves":"黃金手套","Intricate Gloves":"精妙手套","Jewelled Gloves":"寶石手套","Vaal Gloves":"瓦爾手套","Ominous Gloves":"惡兆手套","Opulent Gloves":"奢靡手套","Baroque Gloves":"巴洛克手套","Stitched Gloves":"縫合手套","Grim Gloves":"冷酷手套","Embroidered Gloves":"刺繡手套","Stocky Mitts":"結實長手套","Riveted Mitts":"鉚接長手套","Ancient Mitts":"遠古長手套","Bolstered Mitts":"加固長手套","Tempered Mitts":"淬鍊長手套","Ornate Mitts":"華麗長手套","Knightly Mitts":"騎士長手套","Plated Mitts":"鎧甲長手套","Pauascale Gloves":"海靈鱗手套","Elegant Mitts":"優雅長手套","Layered Gauntlets":"層板護手","Moulded Mitts":"鑄模長手套","Vaal Mitts":"瓦爾長手套","Captain Gauntlets":"隊長護手","Ironmail Gauntlets":"鐵鎖護手","Titan Mitts":"泰坦長手套","Commander Gauntlets":"指揮官護手","Ringmail Gauntlets":"環鎖護手","Steelmail Gauntlets":"鋼鎖護手","Feathered Mitts":"羽毛長手套","Bound Cuffs":"綑綁腕帶","Grand Manchettes":"宏偉手鐲","Rope Cuffs":"繩索腕帶","Zealot Gauntlets":"狂熱護手","Burnished Gauntlets":"拋光護手","Braided Cuffs":"編織腕帶","Aged Cuffs":"陳舊腕帶","Plate Gauntlets":"鎧甲護手","Doubled Gauntlets":"雙層護手","Cultist Gauntlets":"教徒護手","Shabby Hood":"破舊兜帽","Gleaming Cuffs":"輝光腕帶","Goldcast Cuffs":"金鑄腕帶","Golden Visage":"黃金面紗","Armoured Cap":"裝甲便帽","Covert Hood":"隱蔽兜帽","Heirloom Cuffs":"家傳腕帶","Ancient Cuffs":"遠古腕帶","Diviner Cuffs":"聖者腕帶","Ornate Cuffs":"華麗腕帶","Lace Hood":"綁帶兜帽","Desert Cap":"沙漠便帽","Rotted Hood":"破爛兜帽","Wool Cap":"羊毛便帽","Felt Cap":"毛氈便帽","Swathed Cap":"裹頭便帽","Wrapped Cap":"纏繞便帽","Woven Cap":"編織便帽","Narrow Hood":"狹窄兜帽","Hunter Hood":"獵者之兜","Brigand Mask":"強盜之面","Hewn Mask":"粗製之面","Face Mask":"護臉之面","Corsair Cap":"海盜便帽","Bandit Mask":"盜賊之面","Viper Cap":"毒蛇便帽","Trapper Hood":"捕獵者之兜","Hooded Mask":"風帽之面","Deerstalker Hood":"獵鹿者之兜","Oak Mask":"橡木之面","Twig Circlet":"嫩枝頭環","Druidic Circlet":"德魯伊頭環","Pariah Mask":"輕蔑之面","Solid Mask":"堅固之面","Veiled Mask":"隱匿之面","Tribal Mask":"部落之面","Avian Mask":"飛羽之面","Soaring Mask":"翱翔之面","Skulking Mask":"潛伏之面","Faridun Mask":"法里登之面","Beaded Circlet":"串珠頭環","Chain Tiara":"鎖鍊頭冠","Avian Tiara":"飛羽頭冠","Skycrown Tiara":"天冠頭冠","Wicker Tiara":"枝條頭冠","Desert Circlet":"沙漠頭環","Sorcerous Tiara":"巫術頭冠","Feathered Tiara":"羽毛頭冠","Sandsworn Tiara":"沙誓頭冠","Jungle Tiara":"叢林頭冠","Wrapped Greathelm":"纏繞巨盔","Gold Circlet":"黃金頭環","Corroded Greathelm":"腐蝕巨盔","Mercenary Greathelm":"傭兵巨盔","Coral Circlet":"珊瑚頭環","Kamasan Tiara":"卡瑪薩頭冠","Jade Tiara":"翠玉頭冠","Soldier Greathelm":"士兵巨盔","Warmonger Greathelm":"狂戰者巨盔","Rusted Greathelm":"鏽蝕巨盔","Fierce Greathelm":"兇猛巨盔","Spired Greathelm":"尖頂巨盔","Masked Greathelm":"假面巨盔","Noble Greathelm":"高貴巨盔","Homeguard Greathelm":"家園守衛巨盔","Paragon Greathelm":"楷模巨盔","Warrior Greathelm":"戰士巨盔","Elegant Greathelm":"優雅巨盔","Brimmed Helm":"邊緣之盔","Elite Greathelm":"菁英巨盔","Soldier Helm":"士兵之盔","Cabalist Helm":"秘術師之盔","Warded Helm":"保衛之盔","Domed Helm":"圓頂之盔","Cryptic Helm":"隱秘之盔","Visored Helm":"假面之盔","Shielded Helm":"庇護之盔","Engraved Helm":"紋刻之盔","Guarded Helm":"警惕之盔","Cowled Helm":"斗篷之盔","Horned Crown":"犄角之冠","Decorated Helm":"裝飾之盔","Champion Helm":"勇士之盔","Mailed Crown":"鎖甲之冠","Forest Crown":"森林之冠","Closed Helm":"緊閉之盔","Grand Visage":"宏偉面紗","Druidic Crown":"德魯伊之冠","Iron Crown":"鍛鐵之冠","Gladiatoral Helm":"衛士之盔","Heavy Crown":"沉重之冠","Divine Crown":"神聖之冠","Hallowed Crown":"聖潔之冠","Saintly Crown":"聖徒之冠","Inquisitor Crown":"判官之冠","Zealot Crown":"狂熱之冠","Spiritbone Crown":"魂骨之冠","Leather Buckler":"皮革輕盾","Cultist Crown":"教徒之冠","Martyr Crown":"殉難之冠","Plated Buckler":"鋼板輕盾","Array Buckler":"排列輕盾","Spikeward Buckler":"尖衛輕盾","Coiled Buckler":"盤繞輕盾","Ornate Buckler":"華麗輕盾","Ridged Buckler":"脊狀輕盾","Spiked Buckler":"尖刺輕盾","Wooden Buckler":"木頭輕盾","Painted Buckler":"彩繪輕盾","Iron Buckler":"鍛鐵輕盾","Edged Buckler":"刃緣輕盾","Jingling Buckler":"響聲輕盾","Ancient Buckler":"遠古輕盾","Braced Tower Shield":"加固塔盾","Splintered Tower Shield":"朽木塔盾","Ringed Buckler":"環紋輕盾","Gutspike Buckler":"挑腸輕盾","Bladeguard Buckler":"刃衛輕盾","Painted Tower Shield":"彩繪塔盾","Aged Tower Shield":"陳舊塔盾","Barricade Tower Shield":"障壁塔盾","Noble Tower Shield":"高貴塔盾","Cultist Tower Shield":"教徒塔盾","Royal Tower Shield":"高貴塔盾","Fortress Tower Shield":"要塞塔盾","Bulwark Tower Shield":"守護塔盾","Effigial Tower Shield":"靈像塔盾","Rampart Tower Shield":"壁壘塔盾","Metalworked Tower Shield":"金屬塔盾","Heraldric Tower Shield":"紋章塔盾","Studded Targe":"鑲釘圓盾","Mammoth Targe":"猛獁圓盾","Stone Tower Shield":"岩石塔盾","Ironwood Targe":"鐵木圓盾","Pelage Targe":"毛皮圓盾","Fur-lined Targe":"皮襯圓盾","Crucible Tower Shield":"磨煉塔盾","Vaal Tower Shield":"瓦爾塔盾","Hardwood Targe":"硬木圓盾","Goldworked Tower Shield":"黃金塔盾","Avian Targe":"飛羽圓盾","Feathered Targe":"羽毛圓盾","Blazon Crest Shield":"家徽紋章盾","Polished Targe":"拋光圓盾","Baroque Targe":"巴洛克圓盾","Soaring Targe":"翱翔圓盾","Crescent Targe":"新月圓盾","Mercenary Targe":"傭兵圓盾","Stone Targe":"岩石圓盾","Chiseled Targe":"鑿刻圓盾","Jingling Crest Shield":"響聲紋章盾","Engraved Crest Shield":"紋刻紋章盾","Intricate Crest Shield":"錯綜紋章盾","Painted Crest Shield":"彩繪紋章盾","Dekharan Crest Shield":"部下紋章盾","Sectarian Crest Shield":"宗派紋章盾","Sekheman Crest Shield":"絲克瑪紋章盾","Emblem Crest Shield":"徽印紋章盾","Descry Crest Shield":"遠見紋章盾","Sigil Crest Shield":"符印紋章盾","Visceral Quiver":"內臟箭袋","Volant Quiver":"速射箭袋","Sacral Quiver":"聖禮箭袋","Two-Point Quiver":"雙尖箭袋","Fire Quiver":"火焰箭袋","Broadhead Quiver":"寬頭箭袋","Quartered Crest Shield":"四分紋章盾","Vaal Crest Shield":"瓦爾紋章盾","Glowering Crest Shield":"怒視紋章盾","Omen Crest Shield":"預兆紋章盾","Serrated Quiver":"鋸齒箭袋","Primed Quiver":"灌注箭袋","Aerisvane's Wings":"艾瑞斯凡恩之翼","Penetrating Quiver":"穿透箭袋","Toxic Quiver":"劇毒箭袋","Apep's Supremacy":"艾普霸權","Blunt Quiver":"鈍箭袋","Alkem Eira":"神諭","Alpha's Howl":"極地之嗥","Ab Aeterno":"源於永恆","Arvil's Wheel":"阿瓦爾之輪","Atziri's Disdain":"阿茲里的蔑視","Atsak's Sight":"阿札克之瞳","Apron of Emiran":"埃米蘭之裙","Asphyxia's Wrath":"冰靈之吼","Ashrend":"拂燼","Assailum":"刺殺","Beetlebite":"甲蟲噬咬","Atziri's Acuity":"阿茲里的捷思","Aurseize":"富貴之運","Blackgleam":"黑炎之芒","Beyond Reach":"無法到達","Birth of Fury":"憤怒的誕生","Bloodbarrier":"鮮血屏障","Blackbraid":"黑辮","Belly of the Beast":"巨獸之腹","Black Sun Crest":"黑陽之冠","Bitterbloom":"苦心花","Blessed Bonds":"祝福之絆","Blood Price":"血償","Bristleboar":"鬃豬","Bushwhack":"突襲","Candlemaker":"製燭者","Bronzebeard":"銅鬚","Blueflame Bracers":"藍焰護腕","Briarpatch":"薔薇眼罩","Bramblejack":"刺棘寶甲","Bones of Ullr":"烏勒爾之骨","Briskwrap":"荒途","Calgyra's Arc":"凱爾捷拉之弧","Couture of Crimson":"緋紅訂製服","Crown of Eyes":"邪眼之冠","Cloak of Defiance":"衛道之袍","Coat of Red":"腥紅外衣","Corpsewade":"屍骨之靴","Crest of Ardura":"阿杜拉之冠","Cornathaum":"科那索姆","Corona of the Red Sun":"紅日之冕","Carrion Call":"腐肉呼喚","Cloak of Flame":"烈炎之袍","Demon Stitcher":"縫魔","Deidbell":"喪鐘","Dionadair":"捍衛者","Deathrattle":"死亡之聲","Crown of Thorns":"刺棘之冠","Darkray Vectors":"暗雷","Demigod's Virtue":"半神的美德","Crown of the Victor":"勝者之冠","Deathblow":"致命一擊","Crown of the Pale King":"殞皇之冠","Elevore":"愛勒弗","Doedre's Tenure":"德瑞的精神手套","Dunkelhalt":"唐克哈特","Effigy of Cruelty":"殘酷塑像","Edyrn's Tusks":"埃狄恩的曲牙","Empire's Grasp":"帝國之掌","Dustbloom":"塵土之花","Dreadfist":"驚懼之拳","Doomgate":"末日之門","Doryani's Prototype":"多里亞尼之型","Forbidden Gaze":"禁忌凝視","Ghostmarch":"鬼行","Foxshade":"狐毛鎧","Enfolding Dawn":"晨曦之擁","Feathered Fortress":"羽毛堡壘","Essentia Sanguis":"精華收割器","Gamblesprint":"豪賭","Erian's Cobble":"埃里安的鵝卵石","Ezomyte Peak":"艾茲麥的榮光","Ghostwrithe":"鬧鬼","Grip of Winter":"凜冬之握","Gravebind":"幽墓束縛","Glimpse of Chaos":"混沌一瞥","Hand of Wisdom and Action":"智行之手","Goldrim":"金縷帽","Gloamgown":"暮光長袍","Greed's Embrace":"貪婪之擁","Greymake":"灰製","Gloomform":"幽暗之衣","Icetomb":"冰息","Idle Hands":"遊手好閒","Irongrasp":"鐵握","Husk of Dreams":"夢境軀殼","Ironride":"鐵騎","Kaom's Heart":"岡姆的壯志","Innsmouth":"印斯茅斯","Hateforge":"怨恨鍛造","Horns of Bynden":"賓登之角","Jarngreipr":"雅恩格利佩爾","Mahuxotl's Machination":"瑪哈薩多的陰謀","Legionstride":"帝國之靴","Lycosidae":"狼蛛","Luminous Pace":"閃爍步伐","Killjoy":"掃興之人","Leer Cast":"共鳴之面","Kitoko's Current":"奇多可之流","Kingsguard":"皇家衛甲","Lochtonial Caress":"意識之緣","Keeper of the Arc":"電弧守護者","Nightscale":"夜鱗","Myris Uxor":"米立斯之妻","Mask of the Stitched Demon":"惡縫之面","Morior Invictus":"不敗亡者","Northpaw":"北方之爪","Nocturne":"夜曲","Necromantle":"亡者披肩","Mask of the Sanguimancer":"占血之面","Merit of Service":"服役功績","Maligaro's Virtuosity":"馬雷葛蘿的血染手套","Obern's Bastion":"歐伯恩的壁壘","Quatl's Molt":"夸特之帶","Powertread":"動力圖樣","Prayers for Rain":"祈雨禱言","Plaguefinger":"瘟疫之指","Pragmatism":"務實主義","Painter's Servant":"畫家的侍從","Perfidy":"背信忘義","Pariah's Embrace":"草民之擁","Oaksworn":"橡誓者","Radiant Grief":"聖光哀痛","Saffell's Frame":"薩費爾的智慧","Rise of the Phoenix":"烈炎之翼","Sacrosanctum":"神聖殿堂","Rearguard":"寒鋒之衛","Sands of Silk":"絲綢之沙","Sandstorm Visage":"沙瀑面紗","Queen of the Forest":"森林之后","Redflare Conduit":"紅焰導體","Sine Aequo":"無與倫比","Silks of Veneration":"敬重絲綢","Snakebite":"蝮吻","Scold's Bridle":"禁語","Sierran Inheritance":"錫耶拉的遺產","Silverthorne":"銀白索恩","Serpent's Lesson":"巨蛇教誨","Skin of the Loyal":"忠誠之膚","Solus Ipse":"唯我論","Shackles of the Wretched":"悲運之縛","Temporalis":"時空之物","Svalinn":"斯佛林","The Brass Dome":"堅銅戰罩","The Barrow Dweller":"遺塚居民","Soul Mantle":"祖靈之約","The Bringer of Rain":"祭禮之雨","The Black Insignia":"漆黑徽章","The Black Doubt":"黑色之疑","Tetzlapokal's Desire":"特沙波卡爾之慾","Sunsplinter":"烈日碎片","The Covenant":"血誓","The Road Warrior":"無畏戰士","The Hollow Mask":"聖潔面具","The Deepest Tower":"深邃尖塔","The Eternal Spark":"永恆火花","The Infinite Pursuit":"無盡之距","The Fallen Formation":"殞落之形","The Knight-errant":"漂泊騎士","The Devouring Diadem":"吞噬之冠","The Dancing Mirage":"舞動幻影","The Vertex":"謎容","The Prisoner's Manacles":"囚犯的鐐銬","The Mutable Star":"多變之星","The Vile Knight":"惡劣騎士","The Rat Cage":"疫鼠囚籠","The Smiling Knight":"微笑騎士","The Wailing Wall":"哀嚎之牆","The Three Dragons":"三龍戰紀","The Lethal Draw":"致命抽取","The Surrender":"降伏","Titanrot Cataphract":"泰坦腐化重騎兵","Trampletoe":"踐踏之鞋","Treefingers":"樹木之指","Visage of Ayah":"艾雅面紗","Thrillsteel":"顫慄之鋼","Veil of the Night":"夜幕","Valako's Vice":"瓦拉庫之惡","Threaded Light":"縫紉之光","Vis Mortis":"兀鳴","Thunderstep":"雷霆步伐","Wondertrap":"迴光之跡","Widow's Reign":"寡婦統治","Voll's Protector":"福爾的戰鎧","Window to Paradise":"通往天堂之窗","Waveshaper":"浪湧塑形器","Wings of Caelyn":"凱林之翼","Windscream":"惡風足跡","Wanderlust":"苦行之履","Wandering Reliquary":"流浪寶庫","Wake of Destruction":"覆滅之兆","Greater Jeweller's Orb":"高階工匠石","Orb of Augmentation":"增幅石","Lesser Jeweller's Orb":"低階工匠石","Wulfsbane":"狼之禍","Artificer's Shard":"工匠碎片","Artificer's Orb":"巧匠石","Perfect Jeweller's Orb":"完美工匠石","Yriel's Fostering":"伊瑞的栽培","Zerphi's Serape":"澤菲披肩","Simulacrum Splinter":"幻像斷片","Armourer's Scrap":"護甲片","Essence of Battle":"戰鬥精髓","Essence of Ice":"寒冰精髓","Essence of the Infinite":"無限精髓","Essence of Sorcery":"巫術精髓","Essence of Ruin":"毀滅精髓","Breach Splinter":"裂痕斷片","Essence of the Body":"肉體精髓","Essence of Electricity":"電能精髓","Essence of Flames":"烈焰精髓","Essence of the Mind":"心智精髓","Greater Essence of Battle":"高階戰鬥精髓","Essence of Torment":"折磨精髓","Essence of Haste":"迅捷精髓","Essence of Enhancement":"強化精髓","Greater Essence of Enhancement":"高階強化精髓","Greater Essence of Electricity":"高階電能精髓","Greater Essence of Ice":"高階寒冰精髓","Greater Essence of the Mind":"高階心智精髓","Greater Essence of the Infinite":"高階無限精髓","Greater Essence of Flames":"高階烈焰精髓","Greater Essence of the Body":"高階肉體精髓","Greater Essence of Torment":"高階折磨精髓","Greater Essence of Ruin":"高階毀滅精髓","Greater Essence of Sorcery":"高階巫術精髓","Xoph's Catalyst":"索伏的催化劑","Flesh Catalyst":"血肉催化劑","Adaptive Catalyst":"適性催化劑","Sibilant Catalyst":"嘶鳴催化劑","Greater Essence of Haste":"高階迅捷精髓","Reaver Catalyst":"掠奪催化劑","Carapace Catalyst":"甲殼催化劑","Scroll of Wisdom":"知識卷軸","Chayula's Catalyst":"夏烏拉的催化劑","Tul's Catalyst":"托沃的催化劑","Uul-Netol's Catalyst":"烏爾尼多的催化劑","Albino Rhoa Feather":"白化的羽毛","Orb of Annulment":"無效石","Skittering Catalyst":"飛掠催化劑","Arcanist's Etcher":"奧術蝕刻師","Esh's Catalyst":"艾許的催化劑","Exotic Coinage":"異域幣鑄","Neural Catalyst":"神經催化劑","Orb of Transmutation":"蛻變石","Distilled Ire":"精煉的憤怒","Distilled Isolation":"精煉的孤立","Chance Shard":"機率碎片","Regal Shard":"富豪石碎片","Orb of Chance":"機會石","Distilled Disgust":"精煉的厭惡","Distilled Despair":"精煉的絕望","Omen of Sinistral Alchemy":"左旋煉金之兆","Distilled Fear":"精煉的恐懼","Distilled Greed":"精煉的貪婪","Distilled Suffering":"精煉的苦難","Distilled Paranoia":"精煉的偏執","Distilled Envy":"精煉的忌妒","Distilled Guilt":"精煉的罪孽","Omen of Dextral Alchemy":"右旋煉金之兆","Omen of Dextral Annulment":"右旋廢止之兆","Omen of Greater Exaltation":"大幅提升之兆","Omen of Amelioration":"改善之兆","Omen of Dextral Exaltation":"右旋提升之兆","Omen of Dextral Erasure":"右旋抺除之兆","Omen of Sinistral Erasure":"左旋抺除之兆","Omen of Sinistral Exaltation":"左旋提升之兆","Omen of Whittling":"削切之兆","Omen of Sinistral Annulment":"左旋廢止之兆","Omen of Greater Annulment":"大幅廢止之兆","Omen of Corruption":"腐化之兆","Omen of Refreshment":"刷新之兆","Order Artifact":"秩序文物","Omen of Resurgence":"復興之兆","Twilight Reliquary Key":"黎明寶庫鑰匙","Sun Artifact":"豔陽文物","Omen of Dextral Coronation":"右旋加冕之兆","Black Scythe Artifact":"黑暗血鐮文物","Omen of Sinistral Coronation":"左旋加冕之兆","Broken Circle Artifact":"破碎之環文物","Lesser Glacial Rune":"低階冰川符文","Greater Iron Rune":"高階鍛鐵符文","Greater Glacial Rune":"高階冰川符文","Iron Rune":"鍛鐵符文","Lesser Iron Rune":"低階鍛鐵符文","Lesser Vision Rune":"低階遠見符文","Desert Rune":"沙漠符文","Glacial Rune":"冰川符文","Vision Rune":"遠見符文","Greater Vision Rune":"高階遠見符文","Greater Desert Rune":"高階沙漠符文","Rebirth Rune":"重生符文","Storm Rune":"暴風符文","Greater Rebirth Rune":"高階重生符文","Greater Storm Rune":"高階暴風符文","Greater Body Rune":"高階肉體符文","Lesser Rebirth Rune":"低階重生符文","Body Rune":"肉體符文","Lesser Body Rune":"低階肉體符文","Lesser Desert Rune":"低階沙漠符文","Greater Stone Rune":"高階岩石符文","Stone Rune":"岩石符文","Inspiration Rune":"啟發符文","Greater Inspiration Rune":"高階啟發符文","Lesser Inspiration Rune":"低階啟發符文","Mind Rune":"心靈符文","Lesser Mind Rune":"低階心靈符文","Greater Mind Rune":"高階心靈符文","Greater Rune of Alacrity":"高階迅捷符文","Lesser Storm Rune":"低階暴風符文","Soul Core of Tzamoto":"薩摩特靈魂核心","Soul Core of Cholotl":"斯拉托靈魂核心","Soul Core of Topotante":"塔普塔特靈魂核心","Lesser Stone Rune":"低階岩石符文","Soul Core of Opiloti":"歐派理堤靈魂核心","Soul Core of Tacati":"特卡蒂靈魂核心","Soul Core of Ticaba":"堤卡巴靈魂核心","Soul Core of Citaqualotl":"希特克拉多靈魂核心","Soul Core of Zantipi":"善堤比靈魂核心","Soul Core of Puhuarte":"普希瓦爾靈魂核心","Primate Talisman":"靈長魔符","Cat Talisman":"靈貓魔符","Soul Core of Xopec":"柔派克靈魂核心","Soul Core of Jiquani":"吉卡尼靈魂核心","Soul Core of Azcapa":"艾斯卡巴靈魂核心","Soul Core of Atmohua":"艾特瑪哈靈魂核心","Bear Talisman":"巨熊魔符","Soul Core of Quipolatl":"克特帕托靈魂核心","Boar Talisman":"野豬魔符","Soul Core of Zalatl":"札爾特靈魂核心","Stag Talisman":"雄鹿魔符","Owl Talisman":"夜梟魔符","Amethyst Charm":"紫晶護符","Ox Talisman":"公牛魔符","Golden Charm":"黃金護符","Topaz Charm":"黃玉護符","Wolf Talisman":"野狼魔符","Staunching Charm":"止血護符","Thawing Charm":"解凍護符","Serpent Talisman":"蝮蛇魔符","Stone Charm":"岩石護符","Lesser Life Flask":"低階生命藥劑","Ruby Charm":"紅玉護符","Dousing Charm":"滅火護符","Sapphire Charm":"藍玉護符","Silver Charm":"白銀護符","Antidote Charm":"解毒護符","Grounding Charm":"接地護符","Greater Life Flask":"良質生命藥劑","Medium Life Flask":"中型生命藥劑","Greater Mana Flask":"良質魔力藥劑","Gargantuan Life Flask":"巨大生命藥劑","Ultimate Life Flask":"終極生命藥劑","Medium Mana Flask":"中型魔力藥劑","Grand Life Flask":"優質生命藥劑","Giant Life Flask":"巨型生命藥劑","Transcendent Life Flask":"卓越生命藥劑","Colossal Life Flask":"高階生命藥劑","Grand Mana Flask":"優質魔力藥劑","Lesser Mana Flask":"低階魔力藥劑","Colossal Mana Flask":"高階魔力藥劑","Arakaali's Gift":"Arakaali's Gift","Transcendent Mana Flask":"卓越魔力藥劑","Ultimate Mana Flask":"終極魔力藥劑","Breath of the Mountains":"Breath of the Mountains","Giant Mana Flask":"巨型魔力藥劑","Melting Maelstrom":"融解漩渦","Beira's Anguish":"貝伊拉的悲痛","Nascent Hope":"Nascent Hope","Gargantuan Mana Flask":"巨大魔力藥劑","Ngamahu's Chosen":"努葛瑪呼之選","Archmage":"大法師","Olroth's Resolve":"奧爾羅斯的決心","Berserk":"狂戰","Alchemist's Boon":"煉金師恩惠","Sanguis Heroum":"Sanguis Heroum","Blink":"閃現","Valako's Roar":"Valako's Roar","Attrition":"損耗","Armour Piercing Rounds":"穿甲彈藥","Bloodhound's Mark":"鮮血獵犬印記","Combat Frenzy":"戰鬥狂怒","Cold Snap":"霜暴","Dark Effigy":"黑暗雕像","Cluster Grenade":"集束擲彈","Charge Infusion":"充能灌注","Bonestorm":"骸骨風暴","Bone Cage":"骨牢","Convalescence":"恢復期","Defiance Banner":"反抗之旗","Explosive Spear":"爆炸長鋒","Emergency Reload":"緊急裝填","Elemental Invocation":"元素祈願","Explosive Shot":"爆炸矢","Electrocuting Arrow":"電極箭矢","Dread Banner":"恐懼之旗","Explosive Grenade":"爆炸擲彈","Detonating Arrow":"爆破箭矢","Elemental Sundering":"元素崩裂","Elemental Conflux":"元素匯流","Frozen Locus":"寒冰軌跡","Fragmentation Rounds":"分裂彈藥","Galvanic Shards":"電能碎片","Freezing Mark":"冰凍印記","Freezing Salvo":"凍結齊射","Flash Grenade":"閃光擲彈","Fireball":"火球","Gas Arrow":"毒氣箭矢","Gas Grenade":"毒氣擲彈","Fangs of Frost":"刺骨寒冰","Herald of Plague":"瘟疫之捷","Hand of Chayula":"夏烏拉之手","Grim Feast":"冷酷之宴","Herald of Blood":"鮮血之捷","Hammer of the Gods":"眾神之錘","High Velocity Rounds":"高速彈藥","Glacial Bolt":"冰川弩箭","Hailstorm Rounds":"冰雹彈藥","Ice Shards":"寒冰碎片","Gathering Storm":"風暴凝聚","Overwhelming Presence":"壓倒性的存在","Mana Remnants":"魔力痕跡","Magma Barrier":"熔岩屏障","Ice Shot":"冰霜射擊","Mantra of Destruction":"毀滅神咒","Magnetic Salvo":"電磁齊射","Incendiary Shot":"烈焰射擊","Oil Grenade":"燃油擲彈","Molten Blast":"熔火爆破","Lightning Rod":"雷霆之杖","Profane Ritual":"瀆神祭祀","Raging Spirits":"怒炎之靈","Rake":"陰爪","Poisonburst Arrow":"毒爆箭矢","Reaper's Invocation":"收割者的祈願","Permafrost Bolts":"永凍弩箭","Perfect Strike":"完美打擊","Plasma Blast":"電漿強擊矢","Rapid Shot":"疾射","Primal Strikes":"原始打擊","Snipe":"狙擊","Shard Scavenger":"碎片清除者","Siege Cascade":"圍城爆發","Shockburst Rounds":"震爆彈藥","Scavenged Plating":"拾荒者護板","Siphoning Strike":"虹吸打擊","Shield Wall":"盾牆","Resonating Shield":"共鳴之盾","Shockchain Arrow":"電鍊箭矢","Stampede":"踐踏","Storm Lance":"風暴之槍","Tame Beast":"馴獸","Soul Offering":"靈魂獻祭","Stormblast Bolts":"雷暴彈藥","Spear of Solaris":"日耀長鋒","Solar Orb":"日耀球","Storm Wave":"風暴浪湧","Stormcaller Arrow":"風暴呼喚箭矢","Tempest Bell":"風暴之鐘","Voltaic Mark":"電流印記","Time of Need":"緊急時刻","Unearth":"屍術矢","Twister":"旋風","Thunderous Leap":"雷霆跳躍","Toxic Growth":"毒素植栽","Trinity":"三相","Vaulting Impact":"跳躍衝擊","Vine Arrow":"藤蔓箭矢","Tornado Shot":"龍捲射擊","Withering Presence":"凋零光環","Wind Dancer":"風魔舞者","Ancestral Warrior Totem":"先祖戰士圖騰","War Banner":"戰爭之旗","Uncut Spirit Gem":"精魂寶石","Arctic Armour":"極地裝甲","Wind Serpent's Fury":"勁風蝮蛇之怒","Whirlwind Lance":"旋風之槍","Arc":"電弧","Armour Breaker":"護甲碎擊","Ball Lightning":"天雷之珠","Blood Hunt":"鮮血狩獵","Bind Spectre":"束縛幽魂","Barrier Invocation":"屏障祈願","Blasphemy":"瀆神","Barrage":"彈幕","Boneshatter":"碎骨","Artillery Ballista":"火砲砲塔","Bone Offering":"骸骨奉獻","Cast on Critical":"暴擊時施放","Cast on Dodge":"閃避時施放","Cast on Shock":"感電時施放","Cast on Freeze":"冰凍時施放","Cast on Minion Death":"召喚物死亡時施放","Contagion":"瘟疫","Cast on Ignite":"點燃時施放","Despair":"絕望","Comet":"彗星","Charged Staff":"充能長杖","Conductivity":"導電","Essence Drain":"靈魂吸取","Eye of Winter":"凜冬之眼","Ember Fusillade":"餘燼齊射","Enfeeble":"衰弱","Detonate Dead":"屍體爆破","Falling Thunder":"崩雷鳴","Escape Shot":"逃脫之矢","Earthquake":"震地","Earthshatter":"碎地重擊","Disengage":"脫離戰鬥","Flammability":"易燃","Frost Bomb":"寒霜爆","Flame Wall":"烈焰之牆","Flameblast":"烈焰爆破","Frost Wall":"冰牆","Frostbolt":"寒冰彈","Firestorm":"烈炎風暴","Ghost Dance":"鬼魂之舞","Glacial Cascade":"冰川之刺","Flicker Strike":"閃現打擊","Ice Nova":"冰霜新星","Ice Strike":"冰擊","Herald of Thunder":"閃電之捷","Hypothermia":"急凍","Incinerate":"燒毀","Herald of Ash":"灰燼之捷","Infernal Cry":"煉獄戰吼","Glacial Lance":"冰川之槍","Herald of Ice":"冰霜之捷","Hexblast":"咒術枯萎","Lingering Illusion":"殘留幻象","Pain Offering":"劇痛獻祭","Lightning Spear":"閃電長鋒","Leap Slam":"躍擊","Lightning Arrow":"閃電箭矢","Lightning Warp":"閃電傳送","Orb of Storms":"風暴漩渦","Mana Tempest":"魔力暴風","Killing Palm":"摧命之掌","Lightning Conduit":"導雷","Rhoa Mount":"恐喙鳥坐騎","Ripwire Ballista":"撕裂砲塔","Shield Charge":"重盾衝鋒","Shattering Palm":"粉碎之掌","Rolling Slam":"翻騰重擊","Raise Zombie":"殭屍復甦","Seismic Cry":"裂地戰吼","Plague Bearer":"病疫之難","Rain of Arrows":"箭雨","Rapid Assault":"極速進攻","Skeletal Cleric":"骷髏牧師","Skeletal Storm Mage":"骷髏風暴法師","Skeletal Sniper":"骷髏狙擊手","Sniper's Mark":"狙擊者印記","Skeletal Frost Mage":"骷髏霜寒法師","Spark":"電球","Skeletal Reaver":"骷髏掠奪者","Skeletal Arsonist":"骷髏縱火者","Skeletal Brute":"骷髏巨獸","Shockwave Totem":"震波圖騰","Volcanic Fissure":"炎火脈動","Trail of Caltrops":"蒺藜之徑","Sunder":"大地震擊","Uncut Skill Gem":"未切割的技能寶石","Spiral Volley":"螺旋之弦","Temporal Chains":"時空鎖鏈","Spearfield":"長鋒之錐","Supercharged Slam":"超載重擊","Tempest Flurry":"暴風亂舞","Staggering Palm":"撼敵之掌","Aftershock":"餘震","Arcane Surge":"秘能波動","Whirling Slash":"迴旋斬","Vulnerability":"脆弱","Voltaic Grenade":"電流擲彈","Wave of Frost":"寒冰波","Ambush":"伏擊","Wind Blast":"破風爆裂","Acceleration":"加速","Whirling Assault":"迴旋擊","Burning Inscription":"爆燃銘文","Arcane Tempo":"秘能節奏","Behead":"斬首","Brutality":"野性殘暴","Blind":"致盲","Break Posture":"破壞姿態","Bludgeon":"連續重擊","Bullseye":"正中紅心","Bloodlust":"嗜血","Biting Frost":"刺骨冰霜","Cannibalism":"食人","Chain":"連鎖","Cold Infusion":"冰冷灌注","Chaos Mastery":"混沌專精","Bursting Plague":"爆裂瘟疫","Close Combat":"近身戰","Cold Mastery":"冰冷專精","Chaos Infusion":"混沌灌注","Cold Exposure":"冰冷曝曬","Clarity":"清晰","Conduction":"傳導","Comorbidity":"併發症","Crescendo":"逐漸增強","Corrupting Cry":"汙染戰吼","Concentrated Effect":"集中效應","Combo Finisher":"連擊終結輔助","Corrosion":"衰敗","Coursing Current":"奔竄電流","Controlled Destruction":"精準破壞","Cold Penetration":"冰冷穿透","Deadly Herald":"致命先驅","Despoiler":"掠奪者","Drain Ailments":"汲取異常狀態","Devastate":"蹂躪","Deceleration":"降速","Demolisher":"爆破手","Deep Freeze":"深度冰凍","Deadly Poison":"致命毒藥","Deep Cuts":"深度切割","Discombobulate":"迷惑","Enraged Warcry":"激怒戰吼","Elemental Army":"元素軍隊","Essence Harvest":"精髓收割","Envenom":"毒化","Energy Barrier":"能量屏障","Eternal Flame":"永恆烈焰","Encumbrance":"負擔輔助","Electrocute":"電刑","Elemental Discharge":"元素解放","Elemental Focus":"元素專注","Exploit Weakness":"攻其之弱","Fire Infusion":"火焰灌注","Fist of War":"拳霸","Feeding Frenzy":"豢養狂熱","Fire Mastery":"火焰專精","Fiery Death":"火熱死寂","Fast Forward":"快速前進","Execute":"處刑","Fire Exposure":"火焰曝曬","Fire Penetration":"火焰穿透","Fortress":"堡壘","Fork":"分岔","Font of Blood":"鮮血器皿","Frost Nexus":"冰霜匯聚","Font of Rage":"盛怒器皿","Font of Mana":"魔力器皿","Frostfire":"霜火","Heightened Curse":"增強詛咒","Heavy Swing":"沉重揮擊","Glaciation":"急凍化","Impact Shockwave":"衝擊震波","Inevitable Critical":"必定暴擊","Ice Bite":"霜咬","Herbalism":"藥草學","Hex Bloom":"咒術綻放","Infernal Legion":"煉獄軍團","Immolate":"犧牲","Hourglass":"沙漏","Ignition":"點火","Impending Doom":"末日厄運","Jagged Ground":"碎裂地面","Inspiration":"啟發","Life Bounty":"生命恩惠","Life Thief":"生命盜竊","Lacerate":"破空斬","Life Drain":"生命吸取","Lifetap":"活栓","Lasting Shock":"持續感電","Lightning Exposure":"閃電曝曬","Mana Flare":"魔力閃焰","Lightning Infusion":"閃電灌注","Maim":"癱瘓","Magnified Effect":"增幅效果","Lockdown":"封鎖","Mana Bounty":"魔力恩惠","Lightning Mastery":"閃電專精","Longshot":"遠程射擊","Martial Tempo":"武術節奏","Lightning Penetration":"閃電穿透","Meat Shield":"肉盾","Perpetual Charge":"永恆充能","Overpower":"壓倒性力量","Overcharge":"強化聚能","Minion Mastery":"召喚物專精","Murderous Intent":"殺人意圖","Neural Overload":"神經超載","Overabundance":"過剩","Mobility":"機動性","Momentum":"氣勢","Premeditation":"預謀","Profusion":"滿盈","Precision":"精準","Pin":"標記","Physical Mastery":"物理專精","Pierce":"穿透","Persistence":"堅持不懈","Pinpoint Critical":"精確暴擊","Primal Armament":"原始武裝","Rage":"盛怒","Spell Echo":"法術迴響","Searing Flame":"燒灼烈焰","Second Wind":"恢復","Scattershot":"散射","Rising Tempest":"崛起風暴","Soul Thief":"靈魂盜竊","Soul Drain":"魂魄吸取","Ruthless":"殘暴","Splinter":"碎片","Shock Siphon":"電擊虹吸","Supercritical":"超暴擊","Withering Touch":"凋零之觸","Unbreakable":"堅不可破","Window of Opportunity":"機會之窗","Wind Wave":"疾風之波","Unleash":"釋放","Uncut Support Gem":"未切割的輔助寶石","Vitality":"活力","Wildfire":"燐火","Stormfire":"烈風暴","Alignment":"聯合","Ablation":"消融","Ancestral Urgency":"先祖執著","Abiding Hex":"永久咒術","Astral Projection":"星空投影","Adhere":"堅守","Ancestral Call":"先祖怒嚎","Ammo Conservation":"彈藥保存","Ambrosia":"艾布蘿西雅","Armour Explosion":"護甲爆破","Bidding":"出價","Considered Casting":"細思施法","Burgeon":"萌芽","Cool Headed":"冷靜","Cadence":"終止","Capacitor":"電容","Chaotic Freeze":"混沌冰凍","Blindside":"偷襲","Break Endurance":"打破忍耐","Auto Reload":"自動裝填","Decaying Hex":"腐朽咒術","Crackling Barrier":"電流屏障","Cursed Ground":"詛咒地面","Deathmarch":"死亡行進","Crazed Minions":"發狂召喚物","Danse Macabre":"骷髏之舞","Corpse Conservation":"屍體保存","Dazing Cry":"目眩戰吼","Culmination":"頂點","Execrate":"咒怨","Embitter":"激怒","Enormity":"巨大","Energy Retention":"能量保留","Dissipate":"消散","Deliberation":"審慎","Direstrike":"極惡打擊","Excise":"切除","Derange":"精神錯亂","Double Barrel":"雙管","Focused Curse":"專注詛咒","Fluke":"僥倖","Expedite":"疾速","Fresh Clip":"全新彈夾","Extraction":"提取","Glacier":"冰河","Heft":"分量","Ferocity":"狂暴","First Blood":"浴血鬥士","Expanse":"廣闊區域","Icicle":"冰柱","Hinder":"阻礙","Holy Descent":"神聖血統","Intense Agony":"劇烈苦痛","Last Gasp":"臨終恐息","Ironwood":"鐵木","Impetus":"動力","Hit and Run":"打帶跑","Innervate":"亢奮","Impale":"穿刺","Minion Instability":"復仇之靈","Long Fuse":"長引線","Payload":"承載","Nimble Reload":"靈活裝填","Outmaneuver":"Outmaneuver","Muster":"召集","Malady":"疾病","Mysticism":"秘術","Leverage":"槓桿","Minion Pact":"召喚物契約","Raging Cry":"憤怒戰吼","Profanity":"瀆神","Pursuit":"追擊","Practiced Combo":"熟練連擊","Retaliate":"報復","Potential":"潛力","Rageforged":"盛怒鍛造","Perfection":"完美","Retort":"反駁","Rip":"撕毀","Ritualistic Curse":"儀式詛咒","Reverberate":"回響","Retreat":"撤退","Shocking Leap":"震擊之躍","Sacrificial Lamb":"獻祭羔羊","Salvo":"齊射","Rupture":"殘破","Spectral Volley":"靈體齊射","Ricochet":"彈射","Unyielding":"屹立不搖","Suffuse":"瀰漫","Stomping Ground":"重踏地面","Steadfast":"穩若泰山","Upheaval":"動亂","Spell Cascade":"法術湧流","Tremors":"威震","Swift Affliction":"極速苦痛","Unabating":"勢頭不減","Strip Away":"剝奪","Zenith":"極盛之尊","Upwelling":"湧升流","Diamond":"鑽石","Time-Lost Diamond":"時迭鑽石","Volcanic Eruption":"火山迸發","Wildshards":"野性碎片","Time-Lost Emerald":"時迭綠寶石","Emerald":"翠綠碧雲","Volt":"電壓","Sapphire":"藍玉","Time-Lost Sapphire":"時迭藍寶石","Grand Spectrum":"巨光譜","Controlled Metamorphosis":"受控的蛻變","Against the Darkness":"力抗黑暗","Timeless Jewel":"永恆珠寶","From Nothing":"從無到有","Time-Lost Ruby":"時迭紅寶石","Ruby":"紅玉","Waystone (Tier 1)":"換界石（階級 1）","Expedition Logbook":"探險日誌","The Adorned":"朝氣之靈","Breachstone":"裂痕石","Simulacrum":"幻像異界","Prism of Belief":"信仰棱鏡","Waystone (Tier 10)":"換界石（階級 10）","An Audience with the King":"覲見國王","Heroic Tragedy":"英雄悲劇","Megalomaniac":"妄想症","Waystone (Tier 3)":"換界石（階級 3）","Waystone (Tier 5)":"換界石（階級 5）","Waystone (Tier 2)":"換界石（階級 2）","Waystone (Tier 4)":"換界石（階級 4）","Waystone (Tier 15)":"換界石（階級 15）","Waystone (Tier 16)":"換界石（階級 16）","Waystone (Tier 13)":"換界石（階級 13）","Waystone (Tier 12)":"換界石（階級 12）","Waystone (Tier 14)":"換界石（階級 14）","Waystone (Tier 11)":"換界石（階級 11）","Test of Strength Barya":"力量的測試代幣","Ancient Crisis Fragment":"遠古危機碎片","Weathered Crisis Fragment":"風化危機碎片","Test of Cunning Barya":"計謀的測試代幣","Faded Crisis Fragment":"褪色危機碎片","Waystone (Tier 8)":"換界石（階級 8）","Waystone (Tier 6)":"換界石（階級 6）","Test of Will Barya":"意志的測試代幣","Waystone (Tier 7)":"換界石（階級 7）","Waystone (Tier 9)":"換界石（階級 9）","Inscribed Ultimatum":"最後通牒雕刻","Test of Time Barya":"時間的測試代幣","Cowardly Fate":"怯懦之運","Djinn Barya":"巨靈之幣","Ritual Precursor Tablet":"祭祀碑牌","Expedition Precursor Tablet":"探險碑牌","Breach Precursor Tablet":"裂痕碑牌","Delirium Precursor Tablet":"譫妄碑牌","Precursor Tablet":"先行者碑牌","Overseer Precursor Tablet":"總督的先行者碑牌","Cruel Hegemony":"殘暴霸權","Deadly Fate":"致命之運","Glass Shank":"玻璃利片","The Grand Project":"偉大計劃","Freedom of Faith":"信仰的自由","Victorious Fate":"勝利之運","Crone Knife":"巫婆小刀","Simple Dagger":"簡易匕首","Season of the Hunt":"狩獵季節","Moon Dagger":"月之匕首","Slender Flail":"纖細鏈錘","Iron Flail":"鋼鐵鏈錘","Obsidian Dagger":"黑曜石匕首","Holy Flail":"神聖鏈錘","Engraved Knife":"紋刻小刀","Skinning Knife":"剝皮刀","Twin Flail":"雙生鏈錘","Splintered Flail":"分裂鏈錘","Chain Flail":"鎖鏈鏈錘","Smithing Hammer":"鍛造錘","Wooden Club":"木製棍棒","Bearded Axe":"鉤刺斧","Bandit Hatchet":"強盜斧","Crescent Axe":"新月斧","Torment Club":"磨難棍棒","Dull Hatchet":"鈍斧","Execratus Hammer":"詛咒之錘","Extended Cleaver":"加長砍斧","Hook Axe":"鉤斧","Calescent Hammer":"升溫之錘","Molten Hammer":"熔火之錘","Strife Pick":"鬥爭鎬","Spiked Club":"鈍釘木棒","Flanged Mace":"輪緣之錘","Warpick":"戰鎬","Battle Pick":"戰鬥鎬","Slim Mace":"纖細之錘","Plated Mace":"華麗之錘","Flared Mace":"閃光之錘","Structured Hammer":"建構之錘","Seaglass Spear":"海玻璃長鋒","Bandit Mace":"盜賊之錘","Construct Hammer":"建造錘","Brigand Mace":"強盜之錘","Crown Mace":"皇冠之錘","Fortified Hammer":"強化之錘","Marauding Mace":"劫掠之錘","Hardwood Spear":"硬木長鋒","Marching Mace":"行軍之錘","Stalking Spear":"潛獵長鋒","Hunting Spear":"狩獵長鋒","Orichalcum Spear":"山銅長鋒","Ironhead Spear":"鐵木長鋒","Sword Spear":"劍刃長鋒","Helix Spear":"螺旋長鋒","Striking Spear":"突擊長鋒","Steelhead Spear":"鋼尖長鋒","Winged Spear":"羽翅長鋒","Coursing Spear":"追獵長鋒","Swift Spear":"迅疾長鋒","Barbed Spear":"鉤刺長鋒","Branched Spear":"分支長鋒","Spiked Spear":"尖刺長鋒","Pronged Spear":"尖叉長鋒","Flying Spear":"翱翔長鋒","Jagged Spear":"鋸齒長鋒","War Spear":"戰爭長鋒","Broad Spear":"闊刃長鋒","Forked Spear":"叉狀長鋒","Grand Spear":"宏偉長鋒","Crossblade Spear":"十字刃長鋒","Rattling Sceptre":"雜響權杖","Charred Shortsword":"焦黑短劍","Shortsword":"短劍","Broadsword":"闊劍","Scimitar":"彎刀","Massive Spear":"巨型長鋒","Vampiric Blade":"嗜血之刃","Stoic Sceptre":"魔道權杖","Attuned Wand":"調和法杖","Omen Sceptre":"徵兆權杖","Shrine Sceptre":"神殿權杖","Siphoning Wand":"虹吸法杖","Crude Bow":"粗製弓","Acrid Wand":"刺鼻法杖","Withered Wand":"凋零法杖","Volatile Wand":"失衡法杖","Bone Wand":"骸骨法杖","Shortbow":"短弓","Composite Bow":"合成弓","Dualstring Bow":"雙弦弓","Guardian Bow":"防衛者之弓","Cavalry Bow":"騎兵之弓","Snakewood Shortbow":"蛇木短弓","Recurve Bow":"反曲弓","Ironwood Shortbow":"鐵木短弓","Warden Bow":"守護者之弓","Rider Bow":"騎士之弓","Protector Bow":"保衛者之弓","Makeshift Crossbow":"臨時十字弓","Tense Crossbow":"緊繃十字弓","Fanatic Bow":"盲信之弓","Adherent Bow":"信徒之弓","Gemini Bow":"雙子之弓","Zealot Bow":"狂熱者之弓","Warmonger Bow":"狂戰者之弓","Cultist Bow":"教徒之弓","Twin Bow":"雙生之弓","Militant Bow":"好戰者之弓","Robust Crossbow":"強健十字弓","Dyad Crossbow":"雙生十字弓","Varnished Crossbow":"亮漆十字弓","Painted Crossbow":"彩繪十字弓","Flexed Crossbow":"屈曲十字弓","Stout Crossbow":"牢固十字弓","Twin Crossbow":"成雙十字弓","Sturdy Crossbow":"堅固十字弓","Taut Crossbow":"緊繃十字弓","Engraved Crossbow":"紋刻十字弓","Bombard Crossbow":"轟擊十字弓","Gemini Crossbow":"雙子十字弓","Construct Crossbow":"絕命十字弓","Siege Crossbow":"攻城十字弓","Alloy Crossbow":"合金十字弓","Wyrm Quarterstaff":"蠕蟲細杖","Desolate Crossbow":"蒼涼十字弓","Wrapped Quarterstaff":"纏繞細杖","Bleak Crossbow":"無情十字弓","Cannonade Crossbow":"砲擊十字弓","Striking Quarterstaff":"打擊細杖","Long Quarterstaff":"加長細杖","Bolting Quarterstaff":"雷霆細杖","Barbarous Quarterstaff":"野蠻細杖","Sinister Quarterstaff":"邪惡細杖","Crackling Quarterstaff":"裂紋細杖","Reaching Quarterstaff":"延伸細杖","Crescent Quarterstaff":"新月細杖","Arcing Quarterstaff":"電弧細杖","Gothic Quarterstaff":"歌德細杖","Lunar Quarterstaff":"月神細杖","Waxing Quarterstaff":"白蠟細杖","Razor Quarterstaff":"剃刃細杖","Guardian Quarterstaff":"守護細杖","Barrier Quarterstaff":"屏障細杖","Slicing Quarterstaff":"斬割細杖","Steelpoint Quarterstaff":"鋼尖細杖","Aegis Quarterstaff":"神禦細杖","Bladed Quarterstaff":"帶刃細杖","Ashen Staff":"灰燼長杖","Pyrophyte Staff":"炎植長杖","Savage Greataxe":"野蠻巨斧","Arched Greataxe":"拱形巨斧","Chiming Staff":"鳴響長杖","Splitting Greataxe":"分裂巨斧","Voltaic Staff":"電流長杖","Elegant Glaive":"優雅長柄刀","Executioner Greataxe":"處刑者巨斧","Gelid Staff":"極寒長杖","Light Halberd":"輕巧斧槍","Studded Greatclub":"鑲釘巨棍棒","Rending Halberd":"撕扯斧槍","Anvil Maul":"鐵砧重錘","Ironwood Greathammer":"鐵木巨錘","Cultist Greathammer":"教徒巨錘","Snakewood Greathammer":"蛇木巨錘","Blacksmith Maul":"鐵匠重錘","Forge Maul":"鍛造重錘","Oak Greathammer":"橡木巨錘","Felled Greatclub":"墮落巨棍棒","Crumbling Maul":"崩毀重錘","Disintegrating Maul":"崩解重錘","Massive Greathammer":"巨型巨錘","Zealot Greathammer":"狂熱巨錘","Fanatic Greathammer":"盲信巨錘","Solemn Maul":"莊嚴重錘","Heavy Greathammer":"重型巨錘","Sacred Maul":"神聖重錘","Temple Maul":"神殿重錘","Leaden Greathammer":"麻木巨錘","Broad Greatsword":"闊刃巨劍","Blessed Claymore":"祝福大劍","Arced Longsword":"弧形長劍","Ruination Maul":"毀滅重錘","Brain Rattler":"腦亂者","Bluetongue":"藍舌","Corroded Longsword":"腐蝕長劍","Iron Greatsword":"鍛鐵巨劍","Pointed Maul":"尖銳重錘","Rippled Greatsword":"波紋巨劍","Death's Harp":"冥使之琴","Collapsing Horizon":"崩塌的地平線","Doomfletch":"滅世","Dusk Vigil":"暗暮守夜","Chainsting":"鏈鎖之刺","Cursecarver":"咒刻者","Chober Chaber":"忠誠之錘","Earthbound":"地縛者","Brynhand's Mark":"布林漢的印記","Daevata's Wind":"德瓦塔之風","INCOMPLETE":"未完成","Guiding Palm":"引導之掌","Frostbreath":"霜息","Hoghunt":"獵豬","Enezun's Charge":"艾尼尊的衝鋒","Font of Power":"力量水晶塔","Hrimnor's Hymn":"雷姆諾的奪命樂具","Pillar of the Caged God":"囚神杵","Mist Whisper":"迷霧低語者","Nebuloch":"銀河眾星","Matsya":"摩蹉","Lifesprig":"生機之記","Olrovasara":"歐洛瓦沙拉","Nazir's Judgement":"納齊爾的審判","Quill Rain":"驟雨之弦","Quecholli":"重擊之錘","Rampart Raptor":"壁壘猛禽","Redbeak":"赤紅短刃","Shyaba":"沙阿巴","Sanguine Diviner":"血色聖者","Sacred Flame":"神聖烈焰","Saitha's Spear":"賽塔的長鋒","Sculpted Suffering":"雕刻苦難","Seeing Stars":"見證群星","Taryn's Shiver":"塔林的顫慄之語","Splinterheart":"裂心","The Blood Thorn":"血棘","Splinter of Loratta":"蘿拉塔裂片","Tangletongue":"縛舌","Skysliver":"天銀","Slivertongue":"裂舌","Sire of Shards":"破碎傳承者","The Burden of Shadows":"暗影重擔","The Dancing Dervish":"狂舞德爾維希","The Searing Touch":"熾炎之使","The Empty Roar":"空洞怒吼","The Sentry":"哨兵","Trephina":"崔非那","The Wicked Quill":"邪惡羽毛","The Dark Defiler":"黑暗玷汙者","Trenchtimbre":"壕溝之音","Tyranny's Grip":"暴政之握","Tidebreaker":"破浪者","Widowhail":"鰥寡之托","Wylund's Stake":"威倫德的木樁","Winter's Bite":"寒冬嚙蝕","The Burden of Leadership":"領袖的重擔","Vase Relic":"器皿聖物","Incense Relic":"香爐聖物","Tapestry Relic":"聖經聖物","Seal Relic":"草紙聖物","Urn Relic":"古甕聖物","Amphora Relic":"陶罐聖物","Coffer Relic":"寶箱聖物","The Desperate Alliance":"絕望的同盟","The Remembered Tales":"被銘記的故事","The Changing Seasons":"流轉的季節","The Last Flame":"終焉烈焰","The Peacemaker's Draught":"和平使者藥水","Dusk Ring":"幽暗戒指","Evergrasping Ring":"永恆之握戒指","Prized Pain":"珍貴苦痛","Leatherbound Hood":"皮革兜帽","Magus Tiara":"瑪格思頭冠","Oak Buckler":"橡木輕盾","Indigon":"地印之環","Redblade Banner":"紅刃旗幟","Rondel de Ezo":"隆德爾．德．艾佐","Starkonja's Head":"斯塔空加之首","Fracturing Orb":"破裂石","Omen of Answered Prayers":"回應祈禱之兆","Omen of the Hunt":"狩獵之兆","Rabbit Talisman":"狡兔魔符","Forsaken Bangle":"Forsaken Bangle","The Black Cat":"The Black Cat","The Fall of the Axe":"斧頭之隕","Acrimony":"毒辣","Blood in the Eyes":"殺紅眼","Bone Shrapnel":"骨片","Charged Shots":"充能射擊","Brink":"邊緣","Caltrops":"蒺藜","Clash":"交鋒","Commandment":"誡命","Concoct":"調製","Desperation":"絕望","Defy":"違抗","Domain":"領域","Excoriate":"痛斥","Freezefork":"冰凍之叉","Greatwood":"大森林","Haemocrystals":"血晶","Incision":"切割","Loyalty":"忠誠","Overextend":"過分擴張","Punch Through":"透勁拳","Quill Burst":"驟羽爆發","Rearm":"重新佈署","Rusted Spikes":"銹蝕尖刺","Spar":"打擊練習","See Red":"赤紅目光","Tear":"撕裂","Tireless":"孜孜不倦","Stormchain":"風暴之鏈","Unerring Power":"精準力量","Unsteady Tempo":"不穩節奏","Untouchable":"無法觸碰","Unbending":"永不屈服","Verglas":"冰淞","Volatility":"易變","Wraeclast Besieged":"被圍攻的瓦爾克拉斯","Forgotten By Time":"時間之遺","Voltaxic Rift":"魔暴之痕","Dusk Amulet":"幽暗項鍊","Gloam Amulet":"黃昏項鍊","Tenebrous Amulet":"黑暗項鍊","Penumbra Ring":"半影戒指","Tenebrous Ring":"黑暗戒指","Yoke of Suffering":"磨難之軛","Heroic Armour":"英雄護甲","Velvet Cap":"天鵝絨便帽","Heatshiver":"寒焰","Leopold's Applause":"里歐波德的掌聲","Prism Guardian":"元素的庇護","Tabula Rasa":"無盡之衣","The Coming Calamity":"災難臨頭","Omen of Reinforcements":"增援之兆","Omen of Secret Compartments":"密室之兆","Greater Rune of Leadership":"高階領導符文","Greater Rune of Nobility":"高階崇高符文","Greater Rune of Tithing":"高階奉獻符文","Fox Talisman":"狐狸魔符","Battershout":"猛擊吶喊","Arms Length":"伸手可及","Catharsis":"宣洩","Charm Bounty":"護符恩惠","Commiserate":"憐憫","Dauntless":"無畏","Dazzle":"目眩","Delayed Reaction":"延遲反應","Delayed Gratification":"延遲滿足感","Flamepierce":"烈焰穿透","Gambleshot":"博弈射擊","Flow":"流動","Interlude":"間歇","Magnetism":"磁力","Rally":"集結","Rime":"霧淞","Refraction":"折射","Single Out":"Single Out","Syzygy":"朔望","Tumult":"Tumult","Twofold":"雙重","Volatile Power":"不穩定的力量","Warm Blooded":"滿腔熱血","Giant Maul":"巨型重錘","Mjölner":"沉默之雷","Spire of Ire":"怒火之塔","For Utopia":"For Utopia","Strong Hearted":"不屈之心","Carving Hatchet":"雕刻斧","The Hammer of Faith":"信仰之錘","Ring":"戒指","Sacrifice":"獻祭","Culling Strike":"撲殺","Reach":"目光","Clear Skies":"蒼空","Visions of Paradise":"天堂異象","Penumbra Amulet":"半影項鍊","Bursting Decay":"爆發腐蝕","The Gnashing Sash":"憤恨飾帶","Armoured Vest":"裝甲背心","Ornate Gauntlets":"華麗護手","Blacksteel Tower Shield":"黑鋼塔盾","Chernobog's Pillar":"五芒屏障","Death Articulated":"死亡之聲","Hyrri's Ire":"西里的戰衣","Rathpith Globe":"獻祭之心","Essence of Delirium":"譫妄精髓","Essence of Horror":"極恐精髓","Essence of Hysteria":"浮誇精髓","Essence of Insanity":"錯亂精髓","Xesht's Reliquary Key":"烈許的寶庫鑰匙","Ritualistic Reliquary Key":"儀式寶庫鑰匙","Rite of Passage":"儀式通道","Ancestral Aid":"先祖援助","Barbs":"倒刺","Figurehead":"傀儡","Thornskin":"荊棘之皮","Tearing Flail":"撕裂鏈錘","Ring Flail":"圓環鏈錘","Guarded Flail":"警惕鏈錘","Fury Cleaver":"狂怒砍斧","Commander Sword":"指揮官劍","Dark Blade":"黑暗之刃","Sickle Sword":"鐮劍","Ceremonial Halberd":"儀式斧槍","Monument Greataxe":"豐碑巨斧","Ancient Greatblade":"遠古巨刃","Flanged Greatblade":"凸緣巨刃","Regalia Longsword":"王權長劍","Stone Greatsword":"岩石巨劍","Obsidian Greatsword":"黑曜石巨劍","Keen Greatsword":"鋒利巨劍","Berek's Grip":"貝雷克的冰與雷之曲","Berek's Pass":"貝雷克的冰與火之歌","Berek's Respite":"貝雷克的火與雷之樂","Byrnabas":"布萊納巴斯","Cat O' Nine Tails":"九尾貓","Darkness Enthroned":"夜惡降臨","Eventide Petals":"暮色瓣落","Grip of Kulemak":"骷髏馬克的掌握","Hinekora's Sight":"悉妮蔻拉之眼","Mageblood":"魔血","Eshtera's Path":"艾許特拉之路","Safrin's Resolve":"薩弗林的決心","Zaida's Longevity":"扎伊達的長壽","Umbilicus Immortalis":"不朽繫命","Veilpiercer":"破帷者","Corsair Coat":"海盜外套","Corsair Vest":"海盜背心","Greater Orb of Transmutation":"高階蛻變石","Perfect Orb of Transmutation":"完美蛻變石","Greater Orb of Augmentation":"高階增幅石","Perfect Orb of Augmentation":"完美增幅石","Greater Chaos Orb":"高階混沌石","Perfect Chaos Orb":"完美混沌石","Greater Regal Orb":"高階富豪石","Perfect Regal Orb":"完美富豪石","Greater Exalted Orb":"高階崇高石","Perfect Exalted Orb":"完美崇高石","Hinekora's Lock":"悉妮蔻拉的髮絲","Cryptic Key":"晦澀之鑰","Uncut Skill Gems":"未切割的技能寶石","Idol of Estazunti":"艾斯祖太之偶","Runic Splinter":"符文斷片","Kulemak's Invitation":"骷髏馬克的邀請","Breachlord Sac":"裂痕領主囊腫","Primary Calamity Fragment":"第一災厄碎片","Secondary Calamity Fragment":"第二災厄碎片","Tertiary Calamity Fragment":"第三災厄碎片","Origin Spark":"原初光輝","Origin Cradle":"原初搖籃","Origin Core":"原初核心","The Trialmaster's Reliquary Key":"試煉大師的寶庫鑰匙","Tangmazu's Reliquary Key":"湯馬祖的寶庫鑰匙","Olroth's Reliquary Key":"奧爾羅斯的寶庫鑰匙","The Arbiter's Reliquary Key":"仲裁者的寶庫鑰匙","Zarokh's Reliquary Key: Against the Darkness":"澤洛克的寶庫鑰匙：力抗黑暗","Zarokh's Reliquary Key: Sandstorm Visage":"澤洛克的寶庫鑰匙：沙瀑面紗","Zarokh's Reliquary Key: Blessed Bonds":"澤洛克的寶庫鑰匙：祝福之絆","Zarokh's Reliquary Key: Sekhema's Resolve":"澤洛克的寶庫鑰匙：絲克瑪的決意","Zarokh's Reliquary Key: Temporalis":"澤洛克的寶庫鑰匙：時空之物","Azmeri Reliquary Key":"阿茲莫里的寶庫鑰匙","Verisium":"維里西姆","Exceptional Verisium":"卓越維里西姆","Mutated Verisium":"突變維里西姆","Corrupted Verisium":"汙染維里西姆","Founders Verisium":"始創維里西姆","Medved's Crest of the Circle":"梅德偉的圓環之徽","Vorana's Crest of the Scythe":"沃拉娜的鐮刀之徽","Uhtred's Crest of the Chalice":"烏特雷的聖杯之徽","Olroth's Crest of the Sun":"奧爾羅斯的烈陽之徽","Runic Alloy":"符文合金","Adaptive Alloy":"適應合金","Protective Alloy":"防護合金","Expansive Alloy":"延展合金","Swift Alloy":"迅捷合金","Cyclonic Alloy":"氣旋合金","Prismatic Alloy":"煥彩合金","Mystic Alloy":"秘能合金","Sovereign Alloy":"君主合金","Celestial Alloy":"星界合金","Transcendent Alloy":"超凡合金","The Runebinder's Alloy":"符文縛者的合金","The Runefather's Alloy":"符文之父的合金","Venerable Starlit Ore":"古老星耀礦石","Revered Starlit Ore":"崇敬星耀礦石","Veridical Starlit Ore":"真切星耀礦石","Warding Starlit Ore":"庇護星耀礦石","Starlit Ore":"星耀礦石","Liquid Verisium":"液態維里西姆","Lesser Robust Rune":"低階堅實符文","Lesser Adept Rune":"低階嫻熟符文","Lesser Resolve Rune":"低階決心符文","Lesser Ward Rune":"低階保護符文","Lesser Charging Rune":"低階充能符文","Robust Rune":"堅實符文","Adept Rune":"嫻熟符文","Resolve Rune":"決心符文","Ward Rune":"保護符文","Charging Rune":"充能符文","Greater Robust Rune":"高階堅實符文","Greater Adept Rune":"高階嫻熟符文","Greater Resolve Rune":"高階決心符文","Greater Ward Rune":"高階保護符文","Greater Charging Rune":"高階充能符文","Perfect Desert Rune":"完美沙漠符文","Perfect Glacial Rune":"完美冰川符文","Perfect Storm Rune":"完美暴風符文","Perfect Iron Rune":"完美鍛鐵符文","Perfect Body Rune":"完美肉體符文","Perfect Mind Rune":"完美心靈符文","Perfect Rebirth Rune":"完美重生符文","Perfect Inspiration Rune":"完美啟發符文","Perfect Stone Rune":"完美岩石符文","Perfect Vision Rune":"完美遠見符文","Perfect Robust Rune":"完美堅實符文","Perfect Adept Rune":"完美嫻熟符文","Perfect Resolve Rune":"完美決心符文","Perfect Ward Rune":"完美保護符文","Perfect Charging Rune":"完美充能符文","Hedgewitch Assandra's Rune of Wisdom":"流浪女巫艾珊德菈的智慧符文","Saqawal's Rune of the Sky":"斯卡沃的天空符文","Fenumus' Rune of Agony":"菲恩絲的苦痛符文","Farrul's Rune of Grace":"費爾羅的優雅符文","Farrul's Rune of the Chase":"費爾羅的追擊符文","Craiceann's Rune of Warding":"奎爾珊的守護符文","Saqawal's Rune of Memory":"斯卡沃的記憶符文","Saqawal's Rune of Erosion":"斯卡沃的侵蝕符文","Farrul's Rune of the Hunt":"費爾羅的狩獵符文","Craiceann's Rune of Recovery":"奎爾珊的恢復符文","Courtesan Mannan's Rune of Cruelty":"花魁蔓南的殘酷符文","Thane Grannell's Rune of Mastery":"爵士格蘭內爾的專精符文","Fenumus' Rune of Spinning":"菲恩絲的轉動符文","Countess Seske's Rune of Archery":"伯爵夫人瑟絲可的箭術符文","Thane Girt's Rune of Wildness":"爵士格特的野性符文","Fenumus' Rune of Draining":"菲恩絲的流失符文","Thane Myrk's Rune of Summer":"爵士邁爾克的盛夏符文","Lady Hestra's Rune of Winter":"赫絲緹菈女士的寒冬符文","Thane Leld's Rune of Spring":"爵士勒爾德的暖春符文","The Greatwolf's Rune of Claws":"巨狼之爪符文","The Greatwolf's Rune of Willpower":"巨狼意志符文","Rune of Vitality":"崇敬活力符文","Rune of the Hunt":"崇敬狩獵符文","Rune of Acrobatics":"崇敬巧技符文","Rune of Culmination":"崇敬終點符文","Rune of Renown":"崇敬聲望符文","Rune of Accumulation":"崇敬積累符文","Rune of Foundations":"崇敬基準符文","Rune of the Prism":"崇敬稜鏡符文","Rune of the Blossom":"崇敬精通符文","Rune of Consistency":"崇敬連貫符文","Rune of Reach":"崇敬觸及符文","Rune of Vital Flame":"崇敬生命火焰符文","Rune of Confrontation":"崇敬對峙符文","Masterwork Rune":"匠鍛符文","Passion of Aldur":"阿德爾的熱情","Breath of Aldur":"阿德爾的吐息","Ire of Aldur":"阿德爾的聖怒","Betrayal of Aldur":"阿德爾的背叛","Serle's Triumph":"瑟雷的凱旋","Cadigan's Epiphany":"卡迪根的頓悟","Astrid's Creativity":"阿斯垂德的創造","Uhtred's Sidereus":"烏特雷的星空","Kolr's Hunt":"克洛爾的狩獵","Vorana's Carnage":"沃拉娜的殘殺","Thrud's Might":"索魯德的強權","Medved's Tending":"梅德偉的照料","Katla's Gloom":"卡特拉的愁悵","Aldur's Legacy":"阿德爾的傳承","Warding Rune of Reinforcement":"增援保護符文","Warding Rune of Protection":"護佑保護符文","Warding Rune of Disintegration":"崩解保護符文","Warding Rune of Desperation":"絕望保護符文","Warding Rune of Symbiosis":"共生保護符文","Warding Rune of Courage":"勇氣保護符文","Warding Rune of Stability":"穩定保護符文","Warding Rune of Glancing":"斜擦保護符文","Warding Rune of Heart":"心源保護符文","Warding Rune of Nourishment":"滋養保護符文","Warding Rune of Annihilation":"殲滅保護符文","Warding Rune of Armature":"鎧甲保護符文","Warding Rune of Obsession":"執念保護符文","Warding Rune of Equinox":"均衡保護符文","Warding Rune of Salvaging":"救援保護符文","Warding Rune of Bodyguards":"護衛保護符文","Warding Rune of Hollowing":"空蝕保護符文","Ancient Rune of Splinters":"遠古分裂符文","Ancient Rune of Dueling":"遠古決鬥符文","Ancient Rune of the Titan":"遠古泰坦符文","Ancient Rune of Shattering":"遠古粉碎符文","Ancient Rune of Prowess":"遠古卓越符文","Ancient Rune of Control":"遠古控制符文","Ancient Rune of Discovery":"遠古探索符文","Ancient Rune of Decay":"遠古腐朽符文","Ancient Rune of Witchcraft":"遠古巫術符文","Ancient Rune of the Horde":"遠古部族符文","Ancient Rune of Animosity":"遠古敵意符文","Ancient Rune of Detonation":"遠古引爆符文","Ancient Rune of Retaliation":"遠古復仇符文","Legacy of Bramblejack":"傳承．刺棘寶甲","Legacy of Blackbraid":"傳承．黑辮","Legacy of Edyrns Tusks":"傳承．埃狄恩的曲牙","Legacy of Kingsguard":"傳承．王衛","Legacy of Bristleboar":"傳承．鬃豬","Legacy of Foxshade":"傳承．狐毛鎧","Legacy of Ashrend":"傳承．拂燼","Legacy of Briskwrap":"傳承．荒途","Legacy of The Unleashed":"傳承．束縛","Legacy of Horns of Bynden":"傳承．賓登之角","Legacy of Wings of Caelyn":"傳承．凱林之翼","Legacy of Ezomyte Peak":"傳承．艾茲麥的榮光","Legacy of Deidbell":"傳承．喪鐘","Legacy of Elevore":"傳承．愛勒弗","Legacy of Starkonja's Head":"傳承．斯塔空加之首","Legacy of Crown of Thorns":"傳承．刺棘之冠","Legacy of Greymake":"傳承．灰製","Legacy of Erian's Cobble":"傳承．埃里安的鵝卵石","Legacy of The Smiling Knight":"傳承．微笑騎士","Legacy of The Vile Knight":"傳承．惡劣騎士","Legacy of Northpaw":"傳承．北方之爪","Legacy of Candlemaker":"傳承．製燭者","Legacy of Deathblow":"傳承．致命一擊","Legacy of Legionstride":"傳承．帝國之靴","Legacy of Trampletoe":"傳承．踐踏之鞋","Legacy of Briarpatch":"傳承．薔薇眼罩","Legacy of Bushwhack":"傳承．突襲","Legacy of Wanderlust":"傳承．苦行之履","Legacy of The Knight-errant":"傳承．漂泊騎士","Legacy of Obern's Bastion":"傳承．歐伯恩的壁壘","Legacy of Dionadair":"傳承．捍衛者","Legacy of Wulfsbane":"傳承．狼之禍","Legacy of Chernobog's Pillar":"傳承．五芒屏障","Legacy of Alkem Eira":"傳承．神諭","Legacy of Oaksworn":"傳承．橡誓者","Legacy of Dunkelhalt":"傳承．唐克哈特","Legacy of Rondel de Ezo":"傳承．隆德爾．德．艾佐","Legacy of Brynhand's Mark":"傳承．布林漢的印記","Legacy of Trenchtimbre":"傳承．壕溝之音","Legacy of Mjölner":"傳承．沉默之雷","Legacy of Twisted Empyrean":"傳承．畸變星穹","Legacy of Hoghunt":"傳承．獵豬","Legacy of Hrimnor's Hymn":"傳承．雷姆諾的奪命樂具","Legacy of Brain Rattler":"傳承．腦亂者","Legacy of Lifesprig":"傳承．生機之記","Legacy of Duality":"傳承．二元性","Legacy of Tyranny's Grip":"傳承．暴政之握","Legacy of The Sentry":"傳承．哨兵","Legacy of Adonia's Ego":"傳承．艾多尼亞的自負","Legacy of Cursecarver":"傳承．咒刻者","Legacy of Dusk Vigil":"傳承．暗暮守夜","Legacy of The Blood Thorn":"傳承．血棘","Legacy of Quill Rain":"傳承．驟雨之弦","Legacy of Ironbound":"傳承．鐵縛者","Legacy of Amor Mandragora":"傳承．阿莫爾．曼德拉戈拉","Legacy of Spiteful Floret":"傳承．怨毒花蕊","Legacy of Svalinn":"傳承．史瓦林","Legacy of Keeper of the Arc":"傳承．電弧守護者","Legacy of Olrovasara":"傳承．歐洛瓦沙拉","Legacy of A Worthy Foe":"傳承．崇敬之敵","Legacy of Serle's Grit":"傳承．瑟雷之握","Legacy of Runeseeker's Call":"傳承．符文探求者之喚","Legacy of Facebreaker":"傳承．毀面者","Aldur's Saga":"阿德爾的傳奇","Medved's Saga":"梅德偉的傳奇","Vorana's Saga":"沃拉娜的傳奇","Uhtred's Saga":"烏特雷的傳奇","Olroth's Saga":"奧爾羅斯的傳奇","Blazing Flux":"烈火熔劑","Chilling Flux":"冰寒熔劑","Crackling Flux":"碎雷熔劑","Void Flux":"虛空熔劑","Thaumaturgic Flux (Level 2)":"奇術熔劑（等級2）","Thaumaturgic Flux (Level 3)":"奇術熔劑（等級3）","Thaumaturgic Flux (Level 4)":"奇術熔劑（等級4）","Thaumaturgic Flux (Level 5)":"奇術熔劑（等級5）","Thaumaturgic Flux (Level 6)":"奇術熔劑（等級6）","Thaumaturgic Flux (Level 7)":"奇術熔劑（等級7）","Thaumaturgic Flux (Level 8)":"奇術熔劑（等級8）","Thaumaturgic Flux (Level 9)":"奇術熔劑（等級9）","Thaumaturgic Flux (Level 10)":"奇術熔劑（等級10）","Thaumaturgic Flux (Level 11)":"奇術熔劑（等級11）","Thaumaturgic Flux (Level 12)":"奇術熔劑（等級12）","Thaumaturgic Flux (Level 13)":"奇術熔劑（等級13）","Thaumaturgic Flux (Level 14)":"奇術熔劑（等級14）","Thaumaturgic Flux (Level 15)":"奇術熔劑（等級15）","Thaumaturgic Flux (Level 16)":"奇術熔劑（等級16）","Thaumaturgic Flux (Level 17)":"奇術熔劑（等級17）","Thaumaturgic Flux (Level 18)":"奇術熔劑（等級18）","Thaumaturgic Flux (Level 19)":"奇術熔劑（等級19）","Thaumaturgic Flux (Level 20)":"奇術熔劑（等級20）","Perfect Flux":"完美熔劑","Emergent Vigour":"活力湧現","Emergent Possibility":"潛能湧現","Emergent Protection":"護佑湧現","Emergent Instinct":"直覺湧現","Carved Cunning":"雕紋狡詰","Carved Majesty":"雕紋威嚴","Carved Mischief":"雕紋惡戲","Carved Tenacity":"雕紋堅韌","Architect's Orb":"策匠石","Crystallised Corruption":"結晶腐化","Core Destabiliser":"核心擾亂器","Ancient Infuser":"遠古灌注器","Vaal Cultivation Orb":"瓦爾栽培寶珠","Yaomac's Orb of Sacrifice":"殘酷奉獻寶珠","Kopec's Orb of Sacrifice":"堅韌奉獻寶珠","Kamasa's Orb of Sacrifice":"瀆神奉獻寶珠","Yugul's Orb of Sacrifice":"皇家奉獻寶珠","Vaal Armourer's Infuser":"瓦爾護甲鍛造師的灌注器","Vaal Blacksmith's Infuser":"瓦爾鐵匠的灌注器","Vaal Arcanist's Infuser":"瓦爾奧術師的灌注器","Vaal Catalysing Infuser":"瓦爾催化灌注器","Orb of Extraction":"萃取石","Vaal Siphoner":"瓦爾虹吸器","Guatelitzi's Thesis":"瓜特利斯的假說","Citaqualotl's Thesis":"希特克拉多的假說","Jiquani's Thesis":"吉卡尼的假說","Quipolatl's Thesis":"克特帕托的假說","Hayoxi's Soul Core of Heatproofing":"荷霖蔡的隔熱靈魂核心","Zalatl's Soul Core of Insulation":"札爾特的絕緣靈魂核心","Topotante's Soul Core of Dampening":"托波譚提的阻挫靈魂核心","Atmohua's Soul Core of Retreat":"艾特瑪哈的撤退靈魂核心","Quipolatl's Soul Core of Flow":"克特帕托的流動靈魂核心","Tzamoto's Soul Core of Ferocity":"薩摩特的狂暴靈魂核心","Uromoti's Soul Core of Attenuation":"烏爾摩堤的消減靈魂核心","Opiloti's Soul Core of Assault":"歐派理堤的攻擊靈魂核心","Guatelitzi's Soul Core of Endurance":"瓜特利斯的的耐久靈魂核心","Xopec's Soul Core of Power":"柔派克的力量靈魂核心","Estazunti's Soul Core of Convalescence":"艾斯祖太的康復靈魂核心","Tacati's Soul Core of Affliction":"特卡蒂的苦痛靈魂核心","Cholotl's Soul Core of War":"斯拉托的戰爭靈魂核心","Citaqualotl's Soul Core of Foulness":"希特克拉多的腐壞靈魂核心","Xipocado's Soul Core of Dominion":"賽匹卡托的支配靈魂核心","Diluted Liquid Ire":"稀釋的液態憤怒","Diluted Liquid Guilt":"稀釋的液態罪惡","Diluted Liquid Greed":"稀釋的液態貪婪","Liquid Paranoia":"液態偏執","Liquid Envy":"液態忌妒","Liquid Disgust":"液態厭惡","Liquid Despair":"液態絕望","Concentrated Liquid Fear":"濃縮液態恐懼","Concentrated Liquid Suffering":"濃縮液態苦難","Concentrated Liquid Isolation":"濃縮液態孤立","Potent Liquid Melancholy":"增幅液態憂鬱","Potent Liquid Ferocity":"增幅液態蔑視","Potent Liquid Contempt":"增幅液態怨恨","Ancient Potent Liquid Melancholy":"遠古增幅液態憂鬱","Ancient Potent Liquid Ferocity":"遠古增幅液態蔑視","Ancient Potent Liquid Contempt":"遠古增幅液態怨恨","Ancient Diluted Liquid Ire":"遠古稀釋的液態憤怒","Ancient Diluted Liquid Guilt":"遠古稀釋的液態罪惡","Ancient Diluted Liquid Greed":"遠古稀釋的液態貪婪","Ancient Liquid Paranoia":"遠古液態偏執","Ancient Liquid Envy":"遠古液態忌妒","Ancient Liquid Disgust":"遠古液態厭惡","Ancient Liquid Despair":"遠古液態絕望","Ancient Concentrated Liquid Fear":"遠古濃縮液態恐懼","Ancient Concentrated Liquid Suffering":"遠古濃縮液態苦難","Ancient Concentrated Liquid Isolation":"遠古濃縮液態孤立","Lavish Wombgift":"奢華之胎贈","Ornate Wombgift":"華麗之胎贈","Banded Wombgift":"捆扎之胎贈","Signet Wombgift":"圖章之胎贈","Revelatory Wombgift":"啟示之胎贈","Necrotic Catalyst":"死靈催化劑","Refined Flesh Catalyst":"精製血肉催化劑","Refined Neural Catalyst":"精製神經催化劑","Refined Carapace Catalyst":"精製甲殼催化劑","Refined Uul-Netol's Catalyst":"精製烏爾尼多的催化劑","Refined Xoph's Catalyst":"精製索伏的催化劑","Refined Tul's Catalyst":"精製托沃的催化劑","Refined Esh's Catalyst":"精製艾許的催化劑","Refined Chayula's Catalyst":"精製夏烏拉的催化劑","Refined Reaver Catalyst":"精製掠奪催化劑","Refined Sibilant Catalyst":"精製嘶鳴催化劑","Refined Skittering Catalyst":"精製飛掠催化劑","Refined Adaptive Catalyst":"精製適性催化劑","Refined Necrotic Catalyst":"精製死靈催化劑","Petition Splinter":"願力斷片","Call of the Shadows":"闇影呼喚","Head of the King":"國王首級","Omen of Homogenising Exaltation":"均勻喜悅之兆","Omen of Homogenising Coronation":"均勻加冕之兆","Omen of Gambling":"博弈之兆","Omen of Bartering":"還價之兆","Omen of the Blessed":"祝福之兆","Omen of Chaotic Rarity":"混沌稀有度之兆","Omen of Chaotic Quantity":"混沌數量之兆","Omen of Chaotic Monsters":"混沌怪物之兆","Omen of Chaotic Effectiveness":"混沌效用之兆","Omen of Chance":"機會之兆","Omen of the Ancients":"遠古之兆","Omen of Sanctification":"聖化之兆","Omen of Dextral Crystallisation":"右旋結晶之兆","Omen of Sinistral Crystallisation":"左旋結晶之兆","Omen of Catalysing Exaltation":"催化喜悅之兆","Omen of Abyssal Echoes":"深淵迴響之兆","Omen of the Sovereign":"領主之兆","Omen of the Liege":"諸侯之兆","Omen of the Blackblooded":"黑血者之兆","Omen of Putrefaction":"腐敗之兆","Omen of Light":"光明之兆","Omen of Sinistral Necromancy":"左旋死靈術之兆","Omen of Dextral Necromancy":"右旋死靈術之兆","Raven-Touched Shard":"渡鴉碎片","Bear Idol":"巨熊魔偶","Primate Idol":"靈長魔偶","Stag Idol":"雄鹿魔偶","Boar Idol":"野豬魔偶","Snake Idol":"蝮蛇魔偶","Wolf Idol":"野狼魔偶","Cat Idol":"靈貓魔偶","Owl Idol":"夜梟魔偶","Ox Idol":"公牛魔偶","Fox Idol":"狐狸魔偶","Rabbit Idol":"狡兔魔偶","Idol of Sirrius":"席里斯魔偶","Idol of Thruldana":"特盧達納魔偶","Idol of Grold":"格羅德魔偶","Idol of Eeshta":"義許塔魔偶","Idol of Egrin":"埃格林魔偶","Idol of Maxarius":"馬薩里斯魔偶","Idol of Ralakesh":"芮勒蓋許魔偶","Idol of the Sycophant":"奉承魔偶","Idol of the Martyr":"烈士魔偶","Idol of the Pharisee":"偽善魔偶","Idol of Greust":"古斯特魔偶","Idol of Yeena":"伊娜魔偶","Idol of Eramir":"艾米爾魔偶","Idol of Oak":"歐克魔偶","Idol of Alira":"阿莉亞魔偶","Idol of Kraityn":"克雷頓魔偶","Idol of Silk":"斯克魔偶","Gnawed Jawbone":"破碎的顎骨","Preserved Jawbone":"保存良好的顎骨","Ancient Jawbone":"古老的顎骨","Gnawed Rib":"破碎的肋骨","Preserved Rib":"保存良好的肋骨","Ancient Rib":"古老的肋骨","Gnawed Collarbone":"破碎的鎖骨","Preserved Collarbone":"保存良好的鎖骨","Ancient Collarbone":"古老的鎖骨","Altered Collarbone":"畸變的鎖骨","Preserved Cranium":"保存良好的顱骨","Preserved Vertebrae":"保存良好的脊椎","Amanamu's Gaze":"阿姆那姆的邪眼","Tecrod's Gaze":"特克羅德的邪眼","Kurgal's Gaze":"柯戈的邪眼","Ulaman's Gaze":"烏拉曼的邪眼","Lesser Essence of the Body":"低階肉體精髓","Lesser Essence of the Mind":"低階心智精髓","Lesser Essence of Enhancement":"低階強化精髓","Lesser Essence of Abrasion":"低階磨礪精髓","Lesser Essence of Flames":"低階烈焰精髓","Lesser Essence of Insulation":"低階隔絕精髓","Lesser Essence of Ice":"低階寒冰精髓","Lesser Essence of Thawing":"低階解凍精髓","Lesser Essence of Electricity":"低階電能精髓","Lesser Essence of Grounding":"低階接地精髓","Lesser Essence of Ruin":"低階毀滅精髓","Lesser Essence of Command":"低階命令精髓","Lesser Essence of Battle":"低階戰鬥精髓","Lesser Essence of Sorcery":"低階巫術精髓","Lesser Essence of Haste":"低階迅捷精髓","Lesser Essence of Alacrity":"低階輕快精髓","Lesser Essence of the Infinite":"低階無限精髓","Lesser Essence of Seeking":"低階探尋精髓","Lesser Essence of Opulence":"低階豐裕精髓","Essence of Abrasion":"磨礪精髓","Essence of Insulation":"隔絕精髓","Essence of Thawing":"解凍精髓","Essence of Grounding":"接地精髓","Essence of Command":"命令精髓","Essence of Alacrity":"輕快精髓","Essence of Seeking":"探尋精髓","Essence of Opulence":"豐裕精髓","Greater Essence of Abrasion":"高階磨礪精髓","Greater Essence of Insulation":"高階隔絕精髓","Greater Essence of Thawing":"高階解凍精髓","Greater Essence of Grounding":"高階接地精髓","Greater Essence of Command":"高階命令精髓","Greater Essence of Alacrity":"高階輕快精髓","Greater Essence of Seeking":"高階探尋精髓","Greater Essence of Opulence":"高階豐裕精髓","Perfect Essence of the Body":"完美肉體精髓","Perfect Essence of the Mind":"完美心智精髓","Perfect Essence of Enhancement":"完美強化精髓","Perfect Essence of Abrasion":"完美磨礪精髓","Perfect Essence of Flames":"完美烈焰精髓","Perfect Essence of Insulation":"完美隔絕精髓","Perfect Essence of Ice":"完美寒冰精髓","Perfect Essence of Thawing":"完美解凍精髓","Perfect Essence of Electricity":"完美電能精髓","Perfect Essence of Grounding":"完美接地精髓","Perfect Essence of Ruin":"完美毀滅精髓","Perfect Essence of Command":"完美命令精髓","Perfect Essence of Battle":"完美戰鬥精髓","Perfect Essence of Sorcery":"完美巫術精髓","Perfect Essence of Haste":"完美迅捷精髓","Perfect Essence of Alacrity":"完美輕快精髓","Perfect Essence of the Infinite":"完美無限精髓","Perfect Essence of Seeking":"完美探尋精髓","Perfect Essence of Opulence":"完美豐裕精髓","Essence of the Abyss":"深淵精髓","Essence of the Breach":"裂痕精髓","Uncut Support Gem (Level 1)":"未切割的輔助寶石（等級 1）","Uncut Support Gem (Level 2)":"未切割的輔助寶石（等級 2）","Uncut Support Gem (Level 3)":"未切割的輔助寶石（等級 3）","Uncut Support Gem (Level 4)":"未切割的輔助寶石（等級 4）","Uncut Support Gem (Level 5)":"未切割的輔助寶石（等級 5）","Uncut Spirit Gem (Level 4)":"未切割的精魂寶石（等級 4）","Uncut Spirit Gem (Level 5)":"未切割的精魂寶石（等級 5）","Uncut Spirit Gem (Level 6)":"未切割的精魂寶石（等級 6）","Uncut Spirit Gem (Level 7)":"未切割的精魂寶石（等級 7）","Uncut Spirit Gem (Level 8)":"未切割的精魂寶石（等級 8）","Uncut Spirit Gem (Level 9)":"未切割的精魂寶石（等級 9）","Uncut Spirit Gem (Level 10)":"未切割的精魂寶石（等級 10）","Uncut Spirit Gem (Level 11)":"未切割的精魂寶石（等級 11）","Uncut Spirit Gem (Level 12)":"未切割的精魂寶石（等級 12）","Uncut Spirit Gem (Level 13)":"未切割的精魂寶石（等級 13）","Uncut Spirit Gem (Level 14)":"未切割的精魂寶石（等級 14）","Uncut Spirit Gem (Level 15)":"未切割的精魂寶石（等級 15）","Uncut Spirit Gem (Level 16)":"未切割的精魂寶石（等級 16）","Uncut Spirit Gem (Level 17)":"未切割的精魂寶石（等級 17）","Uncut Spirit Gem (Level 18)":"未切割的精魂寶石（等級 18）","Uncut Spirit Gem (Level 19)":"未切割的精魂寶石（等級 19）","Uncut Spirit Gem (Level 20)":"未切割的精魂寶石（等級 20）","Uncut Skill Gem (Level 1)":"未切割的技能寶石（等級 1）","Uncut Skill Gem (Level 2)":"未切割的技能寶石（等級 2）","Uncut Skill Gem (Level 3)":"未切割的技能寶石（等級 3）","Uncut Skill Gem (Level 4)":"未切割的技能寶石（等級 4）","Uncut Skill Gem (Level 5)":"未切割的技能寶石（等級 5）","Uncut Skill Gem (Level 6)":"未切割的技能寶石（等級 6）","Uncut Skill Gem (Level 7)":"未切割的技能寶石（等級 7）","Uncut Skill Gem (Level 8)":"未切割的技能寶石（等級 8）","Uncut Skill Gem (Level 9)":"未切割的技能寶石（等級 9）","Uncut Skill Gem (Level 10)":"未切割的技能寶石（等級 10）","Uncut Skill Gem (Level 11)":"未切割的技能寶石（等級 11）","Uncut Skill Gem (Level 12)":"未切割的技能寶石（等級 12）","Uncut Skill Gem (Level 13)":"未切割的技能寶石（等級 13）","Uncut Skill Gem (Level 14)":"未切割的技能寶石（等級 14）","Uncut Skill Gem (Level 15)":"未切割的技能寶石（等級 15）","Uncut Skill Gem (Level 16)":"未切割的技能寶石（等級 16）","Uncut Skill Gem (Level 17)":"未切割的技能寶石（等級 17）","Uncut Skill Gem (Level 18)":"未切割的技能寶石（等級 18）","Uncut Skill Gem (Level 19)":"未切割的技能寶石（等級 19）","Uncut Skill Gem (Level 20)":"未切割的技能寶石（等級 20）","Atalui's Bloodletting":"阿特路伊的出血","Einhar's Beastrite":"埃哈的野獸儀式","Brutus' Brain":"布魯特斯的腦","Uruk's Smelting":"厄羅克的鍛鍊","Paquate's Pact":"帕科特的協議","Vilenta's Propulsion":"范尼達的奮進","Ailith's Chimes":"艾里絲的管鐘","Tecrod's Revenge":"特克羅德的復仇","Doedre's Undoing":"德瑞的毀滅","Ratha's Assault":"菈妲的強襲","Arjun's Medal":"亞瓊的獎章","Kaom's Madness":"岡姆的癲狂","Sione's Temper":"西奧妮的鍛鍊","Ixchel's Torment":"薩雷許的折磨","Romira's Requital":"羅米拉的報復","Tawhoa's Tending":"塔赫亞的照顧","Dominus' Grasp":"神主的掌握","Dialla's Desire":"達拉的渴望","Kalisa's Crescendo":"卡莉莎的漸強","Kulemak's Dominion":"骷髏馬克的支配","Amanamu's Tithe":"阿姆那姆的稅賦","Xoph's Pyre":"索伏的燃焰","Esh's Radiance":"艾許的光芒","Tul's Stillness":"托沃的寧靜","Uul-Netol's Embrace":"烏爾尼多的擁抱","Rakiata's Flow":"萊基亞塔的流動","Garukhan's Resolve":"卡洛翰的決心","Tasalio's Rhythm":"塔薩里奧的律動","Tacati's Ire":"特卡蒂的憤怒","Rigwald's Ferocity":"瑞佛的狂暴","Khatal's Rejuvenation":"卡塔爾的恢復","Bhatair's Vengeance":"瓦特爾的復仇","Uhtred's Exodus":"烏特雷的出走","Uhtred's Omen":"烏特雷的徵兆","Uhtred's Augury":"烏特雷的占卜術","Daresso's Passion":"德瑞索的熱情","Ahn's Citadel":"漢恩的城塞","Atziri's Allure":"阿茲里的魅惑","Hayoxi's Fulmination":"荷霖蔡的轟鳴","Zarokh's Refrain":"澤洛克的克制","Kurgal's Leash":"柯戈的繩索","Varashta's Blessing":"瓦拉什塔的祝福","Arbiter's Ignition":"仲裁者的燃灼","Arakaali's Lust":"艾爾卡莉之慾","Xibaqua's Rending":"賽巴昆的撕裂","Guatelitzi's Ablation":"瓜特利斯的消融","Atziri's Communion":"阿茲里的共融","Atziri's Impatience":"阿茲里的不耐","Zerphi's Infamy":"澤佛伊的惡名","Zarokh's Revolt":"澤洛克的反叛","Oisín's Oath":"歐辛的誓言","Cirel's Cultivation":"西瑞爾的耕植","Morgana's Tempest":"魔甘娜的風暴","Her Declaration":"她的宣告","Prototype Seventeen":"十七號原型機","Seraph's Heart":"神使之心","Uhtred's Rite":"烏特雷的儀式","Trickster's Shard":"欺詐者的碎片","Arbiter's Reach":"仲裁者的延伸","Tangmazu's Thurible":"湯馬祖的提爐","Esh's Prowess":"艾許的威能","Breachlord's Rift":"裂痕領主的裂隙","Breachlord's Amalgam":"裂痕領主的融合","Vruun's Aftermath":"弗倫的餘波","Vruun's Inevitability":"弗倫的必然","Uhtred's Constellation":"烏特雷的星座","Medved's Felling":"梅德偉的殞落","Vorana's Siege":"沃拉娜的圍攻","Styrn's Mountain":"斯塔恩的山巔","Styrn's Ferocity":"斯塔恩的暴行","Styrn's Anthem":"斯塔恩的贊歌","Catha's Brilliance":"凱莎的輝煌","Mórrigan's Insight":"莫里根的洞察","Tul's Avalanche":"托沃的雪崩","Olroth's Hubris":"奧爾羅斯的傲慢","Olroth's Conviction":"奧爾羅斯的信念","Legacy of Edyrn's Tusks":"傳承．埃狄恩的曲牙"};
  const TWMAP = {"pseudo.pseudo_total_cold_resistance":"+#% 冰冷抗性","pseudo.pseudo_total_fire_resistance":"+#% 火焰抗性","pseudo.pseudo_total_lightning_resistance":"+#% 閃電抗性","pseudo.pseudo_total_elemental_resistance":"+#% 元素抗性","pseudo.pseudo_total_chaos_resistance":"+#% 總混沌抗性","pseudo.pseudo_total_resistance":"+#% 總抗性","pseudo.pseudo_count_resistances":"# 總抗性","pseudo.pseudo_count_elemental_resistances":"# 元素抗性","pseudo.pseudo_total_all_elemental_resistances":"+#% 元素抗性","pseudo.pseudo_total_strength":"+# 力量","pseudo.pseudo_total_dexterity":"+# 敏捷","pseudo.pseudo_total_intelligence":"+# 智慧","pseudo.pseudo_total_all_attributes":"+# 全能力","pseudo.pseudo_total_attributes":"+# 全能力","pseudo.pseudo_total_life":"+# 最大生命","pseudo.pseudo_total_mana":"+# 最大魔力","pseudo.pseudo_total_energy_shield":"+# 最大能量護盾","pseudo.pseudo_increased_energy_shield":"增加 #% 最大能量護盾","pseudo.pseudo_increased_movement_speed":"#% 增加移動速度","pseudo.pseudo_number_of_enchant_mods":"# 附魔詞綴","pseudo.pseudo_number_of_implicit_mods":"# 固定詞綴","pseudo.pseudo_number_of_prefix_mods":"# 前綴","pseudo.pseudo_number_of_suffix_mods":"# 後綴","pseudo.pseudo_number_of_affix_mods":"# 詞綴","pseudo.pseudo_number_of_desecrated_prefix_mods":"#褻瀆前綴","pseudo.pseudo_number_of_desecrated_suffix_mods":"#褻瀆後綴","pseudo.pseudo_number_of_desecrated_mods":"#褻瀆詞綴","pseudo.pseudo_number_of_unrevealed_prefix_mods":"#未揭露前綴","pseudo.pseudo_number_of_unrevealed_suffix_mods":"#未揭露後綴","pseudo.pseudo_number_of_unrevealed_mods":"#未揭露詞綴","pseudo.pseudo_number_of_empty_prefix_mods":"# 空前綴","pseudo.pseudo_number_of_empty_suffix_mods":"# 空後綴","pseudo.pseudo_number_of_empty_affix_mods":"# 空詞綴","pseudo.pseudo_number_of_fractured_mods":"# 破裂詞綴","pseudo.pseudo_number_of_crafted_mods":"# 工藝詞綴","pseudo.pseudo_number_of_uses_remaining":"# 次剩餘使用次數（碑牌）","explicit.stat_1050105434":"#最大魔力","explicit.stat_3299347043":"#最大生命","explicit.stat_4220027924":"#%冰冷抗性","explicit.stat_3372524247":"#%火焰抗性","explicit.stat_1671376347":"#%閃電抗性","explicit.stat_3917489142":"增加#%找到的物品稀有度","explicit.stat_328541901":"#點智慧","explicit.stat_3261801346":"#點敏捷","explicit.stat_4080418644":"#點力量","explicit.stat_3325883026":"#每秒生命回復","explicit.stat_789117908":"增加#%魔力回復率","explicit.stat_803737631":"#命中值","explicit.stat_4052037485":"#最大能量護盾 (部分)","explicit.stat_4015621042":"增加#%能量護盾","explicit.stat_2974417149":"增加#%法術傷害","explicit.stat_3032590688":"攻擊附加#至#物理傷害","explicit.stat_2891184298":"增加#%施法速度","explicit.stat_2250533757":"增加#%移動速度","explicit.stat_2901986750":"#%全元素抗性","explicit.stat_915769802":"暈眩門檻#","explicit.stat_3981240776":"#精魂","explicit.stat_3695891184":"每個被擊殺的敵人，獲得#生命","explicit.stat_1368271171":"每個被擊殺的敵人，獲得#魔力","explicit.stat_2923486259":"#%混沌抗性","explicit.stat_124859000":"增加#%閃避值 (部分)","explicit.stat_3639275092":"增加#%能力值需求","explicit.stat_2482852589":"增加#%最大能量護盾","explicit.stat_53045048":"#閃避值 (部分)","explicit.stat_1509134228":"增加#%物理傷害","explicit.stat_1754445556":"攻擊附加#至#閃電傷害","explicit.stat_1263695895":"增加#%照亮範圍","explicit.stat_1062208444":"增加#%護甲值 (部分)","explicit.stat_587431675":"增加#%暴擊率","explicit.stat_3489782002":"#最大能量護盾","explicit.stat_4067062424":"攻擊附加#至#冰冷傷害","explicit.stat_1573130764":"攻擊附加#至#火焰傷害","explicit.stat_2144192055":"#閃避值","explicit.stat_2106365538":"增加#%閃避值","explicit.stat_1999113824":"增加#%閃避和能量護盾","explicit.stat_2231156303":"增加#%閃電傷害","explicit.stat_3291658075":"增加#%冰冷傷害","explicit.stat_1379411836":"#點全部能力值","explicit.stat_1940865751":"附加#至#物理傷害","explicit.stat_2451402625":"增加#%護甲值和閃避","explicit.stat_2866361420":"增加#%護甲值","explicit.stat_3484657501":"#護甲值 (部分)","explicit.stat_691932474":"#命中值 (部分)","explicit.stat_3321629045":"增加#%護甲值和能量護盾","explicit.stat_3556824919":"增加#%暴擊傷害加成","explicit.stat_3962278098":"增加#%火焰傷害","explicit.stat_3336890334":"附加#至#閃電傷害","explicit.stat_2881298780":"#至#點物理荊棘傷害","explicit.stat_210067635":"增加#%攻擊速度 (部分)","explicit.stat_736967255":"增加#%混沌傷害","explicit.stat_681332047":"增加#%攻擊速度","explicit.stat_1276056105":"增加#%地圖內所獲取的金幣數量（金幣堆）","explicit.stat_2968503605":"增加#%易燃幅度","explicit.stat_1037193709":"附加#至#冰冷傷害","explicit.stat_709508406":"附加#至#火焰傷害","explicit.stat_2162097452":"全部召喚物技能等級#","explicit.stat_737908626":"增加#%法術暴擊率","explicit.stat_9187492":"全部近戰技能的等級#","explicit.stat_1202301673":"全部投射物技能等級#","explicit.stat_3141070085":"增加#%元素傷害","explicit.stat_809229260":"#護甲值","explicit.stat_57434274":"增加#%地圖內所獲取的經驗量","explicit.stat_518292764":"#%暴擊率","explicit.stat_124131830":"全部法術技能等級#","explicit.stat_2557965901":"以#%物理攻擊傷害偷取生命","explicit.stat_770672621":"召喚物增加#%最大生命","explicit.stat_274716455":"增加#%法術暴擊傷害加成","explicit.stat_707457662":"以#%物理攻擊傷害偷取魔力","explicit.stat_1444556985":"承受的#%傷害補償為生命","explicit.stat_2306002879":"增加#%地圖內找到的物品稀有度","explicit.stat_1589917703":"增加#%召喚物造成的傷害","explicit.stat_387439868":"增加#%攻擊元素傷害","explicit.stat_3759663284":"增加#%投射物速度","explicit.stat_1836676211":"增加#%藥劑充能獲取","explicit.stat_2339757871":"增加#%能量護盾充能率","explicit.stat_2777224821":"增加#%地圖內找到的換界石數量","explicit.stat_51994685":"增加#%藥劑生命恢復率","explicit.stat_3984865854":"增加#%精魂","explicit.stat_1389754388":"增加#%護符效果持續時間","explicit.stat_1782086450":"能量護盾開始充能速度加快#%","explicit.stat_1839076647":"增加#%投射物傷害","explicit.stat_3278136794":"獲得等同於傷害#%的額外閃電傷害","explicit.stat_3015669065":"獲得等同於傷害#%的額外火焰傷害","explicit.stat_2194114101":"增加#%攻擊暴擊率","explicit.stat_2694482655":"#%的暴擊傷害加成","explicit.stat_3714003708":"增加#%攻擊傷害的暴擊傷害加成","explicit.stat_2505884597":"獲得等同於傷害#%的額外冰冷傷害","explicit.stat_1412217137":"增加#%藥劑魔力恢復率","explicit.stat_2843214518":"增加#%攻擊傷害","explicit.stat_3417711605":"傷害穿透#%冰冷抗性","explicit.stat_293638271":"增加#%感電機率","explicit.stat_473429811":"增加#%冰凍累積","explicit.stat_44972811":"增加#%生命回復率","explicit.stat_680068163":"增加#%暈眩門檻","explicit.stat_2112395885":"增加#%生命偷取量","explicit.stat_55876295":"以#%物理傷害偷取生命","explicit.stat_239367161":"增加#%暈眩累積","explicit.stat_669069897":"以#%物理傷害偷取魔力","explicit.stat_624954515":"增加#%命中值","explicit.stat_3791899485":"增加#%點燃幅度","explicit.stat_3873704640":"增加#%地圖含有的魔法怪物","explicit.stat_1310194496":"增加#%全域物理傷害","explicit.stat_1002362373":"增加#%近戰傷害","explicit.stat_1714706956":"增加#%魔法怪物群大小","explicit.stat_2023107756":"擊殺時恢復#%生命","explicit.stat_3793155082":"增加#%地圖含有的稀有怪物數量","explicit.stat_2748665614":"增加#%最大魔力","explicit.stat_983749596":"增加#%最大生命","explicit.stat_2709367754":"近戰擊中時，獲得#層盛怒","explicit.stat_2753083623":"增加#%怪物的暴擊率","explicit.stat_57326096":"#%怪物暴擊傷害加成","explicit.stat_2481353198":"增加#%格擋率 (部分)","explicit.stat_2624927319":"增加#%怪物群數量","explicit.stat_2174054121":"擊中時有#%機率造成流血","explicit.stat_472520716":"承受的#%傷害補償為魔力","explicit.stat_3909654181":"怪物增加#%攻擊、施放、移動速度","explicit.stat_4188894176":"持弓類武器時增加#%傷害","explicit.stat_3585532255":"增加#%護符充能獲取","explicit.stat_818778753":"傷害穿透#%閃電抗性","explicit.stat_95249895":"#%更多怪物生命","explicit.stat_280731498":"增加#%範圍效果","explicit.stat_791928121":"增加#%暈眩累積","explicit.stat_4147897060":"增加#%格擋機率","explicit.stat_101878827":"增加#%存在範圍的範圍效果","explicit.stat_689816330":"增加#%地圖內含有神殿的機率","explicit.stat_1423639565":"召喚物#%全部元素抗性","explicit.stat_748522257":"增加#%暈眩持續時間","explicit.stat_427684353":"增加#%十字弓傷害","explicit.stat_1545858329":"全部閃電法術技能等級#","explicit.stat_2390685262":"增加#%地圖內找到的物品數量","explicit.stat_3091578504":"召喚物增加#%攻擊和施法速度","explicit.stat_644456512":"減少#%藥劑充能使用","explicit.stat_3292710273":"遭敵人擊中時，獲得#層盛怒","explicit.stat_821241191":"增加#%藥劑的生命恢復","explicit.stat_1054098949":"+#%怪物元素抗性","explicit.stat_2487305362":"增加#%你所施加之中毒的幅度","explicit.stat_1316278494":"增加#%戰吼速度","explicit.stat_821021828":"每擊中一名敵人，獲得#生命","explicit.stat_3759735052":"弓增加#%攻擊速度","explicit.stat_1241625305":"增加#%弓技能的傷害","explicit.stat_2017682521":"增加#%地圖內的怪物群大小","explicit.stat_512071314":"怪物造成等同於傷害#%的額外閃電傷害","explicit.stat_92381065":"怪物造成等同於傷害#%的額外火焰傷害","explicit.stat_795138349":"擊中時有#%機率造成中毒","explicit.stat_4101943684":"增加#%怪物的暈眩門檻","explicit.stat_1994551050":"增加#%怪物異常狀態門檻","explicit.stat_1366840608":"增加#%充能","explicit.stat_95221307":"怪物有#%機率在擊中時造成中毒","explicit.stat_3033371881":"獲得等同#%閃避值的偏斜值","explicit.stat_211727":"怪物造成等同於傷害#%的額外冰冷傷害","explicit.stat_4045894391":"增加#%細杖傷害","explicit.stat_388617051":"每次使用增加#%充能","explicit.stat_1890519597":"增加#%怪物傷害","explicit.stat_3377888098":"增加#%技能效果持續時間","explicit.stat_2506820610":"怪物有#%機率在擊中時引起流血","explicit.stat_115425161":"增加#%怪物的暈眩累積","explicit.stat_2549889921":"減少#%玩家獲得的藥劑充能","explicit.stat_416040624":"獲得等同於最大能量護盾#%的額外暈眩門檻","explicit.stat_2065500219":"增加#%怪物的效用","explicit.stat_4181072906":"玩家擁有#%更少生命和能量護盾恢復率","explicit.stat_1692879867":"增加#%你身上的流血持續時間","explicit.stat_970213192":"增加#%技能速度","explicit.stat_2570249991":"怪物為閃避的","explicit.stat_1629357380":"玩家正在持續被時空鎖鏈詛咒","explicit.stat_3668351662":"增加#%感電持續時間","explicit.stat_337935900":"怪物遭暴擊時，減少#%承受的額外傷害","explicit.stat_986397080":"減少#%你身上的點燃持續時間","explicit.stat_2539290279":"怪物為裝甲的","explicit.stat_1135928777":"增加#%十字弓攻擊速度","explicit.stat_1829102168":"增加#%敵人身上的傷害型異常狀態持續時間","explicit.stat_3877264671":"怪物增加#%元素異常狀態施加","explicit.stat_3196823591":"增加#%獲得的充能","explicit.stat_2887760183":"怪物獲得等同於最大生命#%的額外最大能量護盾","explicit.stat_554690751":"玩家正在持續被元素要害詛咒","explicit.stat_2029171424":"玩家正在持續被衰弱詛咒","explicit.stat_133340941":"區域中有多個點燃地面","explicit.stat_3851254963":"增加#%圖騰傷害","explicit.stat_3544800472":"增加#%元素異常狀態門檻","explicit.stat_2653955271":"傷害穿透#%火焰抗性","explicit.stat_3374165039":"增加#%圖騰設置速度","explicit.stat_4159248054":"增加#%戰吼冷卻時間恢復率","explicit.stat_3067892458":"觸發法術增加#%造成的法術傷害","explicit.stat_1181419800":"增加#%錘傷害","explicit.stat_3166958180":"增加#%你所施加之流血的幅度","explicit.stat_3741323227":"增加#%藥劑效果持續時間","explicit.stat_2523933828":"增加#%來自裝備盾牌的護甲、閃避與能量護盾","explicit.stat_4279535856":"增加#%地圖內有含有保險箱的機率","explicit.stat_3477720557":"區域會有多塊感電地面","explicit.stat_3376488707":"玩家#%最大抗性","explicit.stat_591105508":"全部火焰法術技能等級#","explicit.stat_686254215":"增加#%圖騰生命","explicit.stat_2839066308":"增加#%魔力偷取量","explicit.stat_1825943485":"增加#%地圖內含有精髓的機率","explicit.stat_565784293":"增加#%擊退距離","explicit.stat_1898978455":"怪物傷害穿透#%元素抗性","explicit.stat_872504239":"使用錘時，增加#%暈眩累積","explicit.stat_349586058":"區域會有多塊冰緩地面","explicit.stat_3283482523":"增加#%細杖攻擊速度","explicit.stat_700317374":"增加#%恢復量","explicit.stat_3174700878":"增加#%來自已裝備法器的能量護盾","explicit.stat_3119612865":"召喚物有#%額外物理傷害減免","explicit.stat_4142653832":"地圖增加#%怪物稀有度","explicit.stat_2222186378":"增加#%藥劑的魔力恢復","explicit.stat_656461285":"增加#%智慧","explicit.stat_1873752457":"每秒獲得#充能","explicit.stat_99927264":"減少#%你身上的感電持續時間","explicit.stat_2527686725":"增加#%你所施加之感電的幅度","explicit.stat_1570770415":"減少#%護符充能使用","explicit.stat_4139681126":"增加#%敏捷","explicit.stat_734614379":"增加#%力量","explicit.stat_1874553720":"減少#%你身上的冰緩持續時間","explicit.stat_1200678966":"增加#%從已裝備箭袋獲得的加成","explicit.stat_491450213":"增加#%召喚物的暴擊率","explicit.stat_21071013":"增加#%捷光環技能造成的傷害","explicit.stat_1852872083":"擊中對稀有和傳奇增加#%傷害","explicit.stat_2160282525":"減少#%你身上的冰凍持續時間","explicit.stat_798469000":"增加#%稀有箱子數量","explicit.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","explicit.stat_440490623":"增加#%你以暴擊施加之傷害型異常狀態的幅度","explicit.stat_153777645":"增加#%詛咒範圍效果","explicit.stat_2898517796":"增加#%魔法箱子的數量","explicit.stat_3301100256":"增加#%你身上的中毒持續時間","explicit.stat_4010677958":"處於你存在範圍中的友方每秒回復#生命","explicit.stat_1303248024":"增加#%你所施加之異常狀態的幅度","explicit.stat_1854213750":"召喚物增加#%暴擊傷害加成","explicit.stat_2254480358":"全部冰冷法術技能等級#","explicit.stat_2582079000":"#護符欄位","explicit.stat_3787460122":"奉獻增加#%最大生命","explicit.stat_889691035":"每10點敏捷，增加#%攻擊速度便","explicit.stat_434750362":"每10點智慧，增加#%攻擊的範圍效果","explicit.stat_1791136590":"每10點力量，增加#%武器傷害","explicit.stat_3233599707":"增加#%武器切換速度","explicit.stat_4095671657":"#%最大火焰抗性","explicit.stat_1588049749":"怪物增加#%命中值","explicit.stat_2200661314":"怪物造成等同於傷害#%的額外混沌傷害","explicit.stat_3485067555":"增加#%敵人身上的冰緩持續時間","explicit.stat_1879340377":"怪物破壞的護甲值等同於造成的#%物理傷害","explicit.stat_2321178454":"有#%機率穿透一個敵人","explicit.stat_3796523155":"怪物身上的詛咒具有#%更少效果","explicit.stat_941368244":"玩家有#%更多冷卻時間恢復率","explicit.stat_1210760818":"增加#%地圖內裂痕的怪物群大小","explicit.stat_1604736568":"擊殺時恢復#%魔力（珠寶）","explicit.stat_828533480":"殺死敵人時有#%機率獲得一顆充能","explicit.stat_4236566306":"增加#%主要技能獲得能量","explicit.stat_169946467":"使用弓類武器時增加#%命中值","explicit.stat_627767961":"當你有一個作用中的護符，增加#%傷害","explicit.stat_1011760251":"#%最大閃電抗性","explicit.stat_1772247089":"增加#%造成異常狀態的機率","explicit.stat_3824372849":"增加#%詛咒持續時間","explicit.stat_3362812763":"#%的護甲值也會套用至元素傷害","explicit.stat_3523867985":"增加#%護甲值、閃避和能量護盾","explicit.stat_2797971005":"攻擊每擊中一名敵人，獲得#生命","explicit.stat_1315743832":"增加#%荊棘傷害","explicit.stat_3780644166":"增加#%冰凍門檻","explicit.stat_2541588185":"增加#%持續時間（護符）","explicit.stat_4226189338":"全部混沌法術技能等級#","explicit.stat_2854751904":"處於你存在範圍中的友方造成#至#額外攻擊閃電傷害","explicit.stat_231864447":"地圖內含有額外的一個稀有箱子","explicit.stat_3192728503":"增加#%十字弓裝填速度","explicit.stat_849987426":"處於你存在範圍中的友方造成#至#額外攻擊火焰傷害","explicit.stat_1238227257":"你身上的減益效果加快#%失效","explicit.stat_1998951374":"處於你存在範圍中的友方增加#%攻擊速度","explicit.stat_1600707273":"全部物理法術技能等級#","explicit.stat_1569101201":"增加#%強化攻擊造成的傷害","explicit.stat_2301718443":"增加#%對完全破甲敵人造成的傷害","explicit.stat_2347036682":"處於你存在範圍中的友方造成#至#額外攻擊冰冷傷害","explicit.stat_1718147982":"增加#%召喚物命中值","explicit.stat_3169585282":"處於你存在範圍中的友方命中值#","explicit.stat_1697447343":"增加#%細杖的冰凍累積","explicit.stat_1594812856":"增加#%戰吼傷害","explicit.stat_1776411443":"增加#%護甲值破壞","explicit.stat_1062710370":"增加#%敵人身上的點燃、感電和冰緩持續時間","explicit.stat_318953428":"攻擊擊中有#%機率致盲敵人","explicit.stat_2594634307":"印記技能增加#%技能效果持續時間","explicit.stat_289128254":"處於你存在範圍中的友方增加#%施法速度","explicit.stat_1714971114":"增加#%印記技能的施法速度","explicit.stat_3732878551":"地圖內的稀有怪物有#%滿溢機率獲得一條額外詞綴","explicit.stat_173226756":"增加#%恢復率","explicit.stat_3057012405":"處於你存在範圍中的友方增加#%暴擊傷害加成","explicit.stat_1250712710":"處於你存在範圍中的友方增加#%暴擊率","explicit.stat_2011656677":"增加#%中毒持續時間","explicit.stat_3146310524":"擊中時造成目眩","explicit.stat_3473929743":"增加#%釘身累積","explicit.stat_2365392475":"使用後恢復#生命","explicit.stat_1120862500":"使用後恢復#魔力","explicit.stat_1261612903":"擊中造成的冰冷傷害貢獻至易燃和點燃幅度，而非冰緩幅度或冰凍累積","explicit.stat_2949096603":"擊中造成的火焰傷害貢獻至感電機率，而非易燃和點燃幅度","explicit.stat_1011772129":"擊中的閃電傷害貢獻至冰凍累積，而非感電機率","explicit.stat_924253255":"增加#%你身上的減益效果緩速程度","explicit.stat_2768835289":"增加#%法術物理傷害","explicit.stat_1405298142":"若你近期未遭暈眩，增加#%暈眩門檻","explicit.stat_2639966148":"召喚物的復甦速度加快#%","explicit.stat_3676141501":"#%最大冰冷抗性","explicit.stat_1574590649":"處於你存在範圍中的友方造成#至#額外攻擊物理傷害","explicit.stat_2458962764":"#%最大生命轉換為能量護盾","explicit.stat_3850614073":"#%處於你存在範圍中的友方全元素抗性","explicit.stat_3119292058":"被你的擊中造成冰緩的敵人視同被冰凍而能被粉碎","explicit.stat_1309819744":"怪物發射#個額外投射物","explicit.stat_1468737867":"地圖內含有額外的一個神殿","explicit.stat_1004011302":"增加#%冷卻時間恢復率","explicit.stat_3240183538":"地圖內含有額外的#個保險箱","explicit.stat_3222482040":"怪物擊中時有#%機率偷取暴擊、狂怒和耐力球","explicit.stat_1459321413":"增加#%流血持續時間","explicit.stat_2480498143":"#%技能魔力消耗轉換為生命消耗","explicit.stat_1228337241":"獲得等同於最大生命#%的額外最大能量護盾","explicit.stat_2448633171":"所受傷害的#%會穿透能量護盾","explicit.stat_1708461270":"增加怪物#%範圍效果","explicit.stat_1769611692":"地圖中的譫妄會增加#%玩家的譫妄程度","explicit.stat_2672805335":"增加#%攻擊和施法速度","explicit.stat_1017648537":"擊中造成的閃電傷害會貢獻至觸電累積","explicit.stat_2200293569":"魔力藥劑每秒獲得#充能","explicit.stat_3398787959":"獲得等同於傷害#%的額外混沌傷害","explicit.stat_395808938":"地圖內含有額外的一個精髓","explicit.stat_918325986":"你變形期間，增加#%技能速度","explicit.stat_3815617979":"增加#%地圖內有含有阿茲莫里魂靈的機率","explicit.stat_2535267021":"與你存在範圍內的友方共享能量球","explicit.stat_1686824704":"將#%的冰冷傷害轉換為閃電傷害","explicit.stat_2154246560":"增加#%傷害","explicit.stat_335699483":"當你施放一個法術時，偷取#%最大生命","explicit.stat_267210597":"增加#%地圖內有含有召喚法陣的機率","explicit.stat_1177404658":"增加#%全域護甲、閃避、和能量護盾","explicit.stat_3962960008":"地圖內的譫妄有#%更多機率生成傳奇頭目","explicit.stat_3465791711":"增加#%地圖內的譫妄怪物怪物群大小","explicit.stat_1102738251":"生命藥劑每秒獲得#充能","explicit.stat_2676834156":"同時賦予#層守護","explicit.stat_624534143":"增加#%地圖內包含的裂痕怪物所掉落的裂痕裂片數量","explicit.stat_4187571952":"無法獲得智慧的固有加成","explicit.stat_2214228141":"投射物會穿透所有被點燃的敵人","explicit.stat_1049080093":"攻擊獲得等同於傷害#%的額外火焰傷害","explicit.stat_826162720":"施放一個法術時觸發餘燼齊射技能","explicit.stat_2440073079":"變形期間增加#%傷害","explicit.stat_2503377690":"#%恢復量立即恢復","explicit.stat_3836551197":"增加#%地圖內掉落的幻像斷片數量","explicit.stat_3049505189":"地圖有#%的機率含有額外的裂痕","explicit.stat_965913123":"消耗屍體時，有#%機率不摧毀屍體","explicit.stat_240445958":"區域含有額外#群亡靈","explicit.stat_828179689":"增加#%你所施加之冰緩的幅度","explicit.stat_4287671144":"賦予存在範圍內的友方你自身#%的基礎生命回復","explicit.stat_710476746":"增加#%裝填速度","explicit.stat_1689473577":"區域含有額外#群超越的怪物","explicit.stat_997343726":"每擁有一個不死召喚物，獲得等同於傷害#%的混沌傷害","explicit.stat_2949706590":"區域含有額外#群鍛鐵守衛","explicit.stat_1436812886":"區域含有額外#群艾茲麥怪物","explicit.stat_4181857719":"區域含有額外#群瓦爾怪物","explicit.stat_3309089125":"區域含有額外#群刺荊怪物","explicit.stat_4130878258":"區域含有額外#群法里登怪物","explicit.stat_3757259819":"區域含有額外#群野獸","explicit.stat_811217923":"擊殺感電敵人時觸發電球技能","explicit.stat_3592067990":"區域含有額外#群染疫的怪物","explicit.stat_3544050945":"#%法術魔力消耗轉換為生命消耗","explicit.stat_3762913035":"地圖內的不穩定裂痕會在穩定後生成一名額外稀有怪物]","explicit.stat_603021645":"你存在範圍內的隊員施放法術時，\n你獻祭#%的魔力，而隊伍成員會偷取該魔力","explicit.stat_3027830452":"獲得等同於最大魔力#%的最大能量護盾","explicit.stat_1433051415":"處於你的存在範圍之中的敵人會被點燃，等同於造成#基礎火焰傷害","explicit.stat_474294393":"減少#%技能魔力消耗","explicit.stat_210092264":"將#%的元素傷害轉換為冰冷傷害","explicit.stat_40154188":"將#%的元素傷害轉換為火焰傷害","explicit.stat_289540902":"將#%的元素傷害轉換為閃電傷害","explicit.stat_943702197":"召喚物獲得等同於其最大生命#%的額外最大能量護盾","explicit.stat_3771516363":"額外#%物理傷害減免","explicit.stat_3371943724":"每移動1.2公尺時觸發分解技能","explicit.stat_3837707023":"召喚物#%混沌抗性","explicit.stat_2550456553":"稀有怪物有#個額外詞綴","explicit.stat_1839832419":"貧魔狀態下使用魔力藥劑會立即恢復","explicit.stat_1200347828":"貧血狀態下使用生命藥劑會立即恢復生命","explicit.stat_2518900926":"植物技能增加#%傷害","explicit.stat_2041668411":"物理傷害造成釘身","explicit.stat_1165163804":"增加#%長矛攻擊速度","explicit.stat_704919631":"暴擊時觸發雷彈技能","explicit.stat_1289045485":"暴擊無視敵對怪物的閃電抗性","explicit.stat_1805182458":"增加#%盟友的最大生命","explicit.stat_3868118796":"攻擊會額外連鎖1次","explicit.stat_3464380325":"投射物裂化至#個目標","explicit.stat_1702195217":"#%至格擋率","explicit.stat_2696027455":"增加#%長矛傷害","explicit.stat_2356156926":"移動時會掉落持續8秒的點燃地面，並會引發點燃，造成等同於你#%最大生命的火焰傷害","explicit.stat_458438597":"生命值所受的#%傷害由魔力扣除","explicit.stat_2353576063":"增加#%詛咒幅度","explicit.stat_648019518":"使用時，會扣除生命恢復值#%的魔力","explicit.stat_1261982764":"增加#%生命恢復","explicit.stat_1084853859":"你地圖內的譫妄迷霧永不消散","explicit.stat_3503160529":"將#%的火焰傷害轉換為冰冷傷害","explicit.stat_2412053423":"每10精魂增加#%法術傷害","explicit.stat_2153364323":"#點智慧需求","explicit.stat_2957407601":"奉獻技能增加#%持續時間","explicit.stat_842299438":"若你近期裝填過時，十字弓攻擊發射的弩箭有#%機率不會消耗彈藥","explicit.stat_854225133":"你沒有生命回復","explicit.stat_3398301358":"獲得等同於最大能量護盾#%的額外異常狀態門檻","explicit.stat_2637470878":"增加#%護甲破壞持續時間","explicit.stat_892489594":"增加#%被擊中時遭施加異常狀態的機率","explicit.stat_610276769":"受到異常狀態影響時，增加#%移動速度","explicit.stat_2905515354":"你受到來自格擋擊中的#%傷害","explicit.stat_3450276548":"擊中受冰緩敵人時致盲","explicit.stat_2929867083":"增加#%貧血狀態時找到的物品稀有度","explicit.stat_1631928082":"召喚物傷害增減也會影響你","explicit.stat_3811191316":"增加#%召喚物的範圍效果","explicit.stat_990363519":"你存在範圍內的敵人具有#%火焰抗性","explicit.stat_4104094246":"地圖內的不穩定裂痕會在計時器填滿後再過額外一秒才崩塌","explicit.stat_234296660":"增加#%盟友造成的傷害","explicit.stat_3003542304":"投射物分裂時有#%機率發射1個額外投射物","explicit.stat_796381300":"擊中時隨機獲得#%的移動速度加成，直到再次擊中","explicit.stat_3119172063":"增加#%地圖頭目的掉落物品數量","explicit.stat_3860150265":"增加#%地圖頭目賦予的經驗","explicit.stat_613752285":"當你施放法術時，犧牲#%生命以獲得等量的能量護盾","explicit.stat_4255069232":"增加#%地圖頭目掉落物品的稀有度","explicit.stat_2230687504":"力量可滿足近戰武器和近戰技能的其他能力值需求","explicit.stat_423304126":"當你處於最大魔力的#%或更高時，視為滿魔狀態","explicit.stat_4145314483":"滿魔力時，增加#%攻擊速度","explicit.stat_2262736444":"異能魔力","explicit.stat_674553446":"攻擊附加#至#混沌傷害","explicit.stat_2734787892":"地圖內的裂痕巢穴擁有額外一波巢裔怪物","explicit.stat_356835700":"你處於最大生命的#%或更低時，會視為貧血狀態","explicit.stat_4256314560":"你的暴擊球達最大數量時，對你造成感電","explicit.stat_1453197917":"擊中時有#%機率獲得一顆暴擊球","explicit.stat_2310741722":"增加#%藥劑的生命和魔力恢復","explicit.stat_50721145":"你的速度不受緩速影響","explicit.stat_2135899247":"暴擊球達最大數量時，會失去所有暴擊球","explicit.stat_2895144208":"暴擊時癱瘓","explicit.stat_2282052746":"增加#%地圖內的祭祀神壇重骰所需的貢禮數量","explicit.stat_2118708619":"若你近期消耗過屍體，增加#%傷害","explicit.stat_2500154144":"在你地圖內祭祀神壇的重骰恩賜之物次數變為雙倍","explicit.stat_1228222525":"增加#%區域中祭祀神壇恩惠的貢禮消耗","explicit.stat_2933846633":"擊中時造成目眩","explicit.stat_3885405204":"弓的攻擊額外發射#支箭矢","explicit.stat_1004468512":"#%的物理傷害承受為火焰傷害","explicit.stat_1993950627":"#至#點火焰荊棘傷害","explicit.stat_1618482990":"當你擊殺一名敵人時，有#%機率開始能量護盾充能","explicit.stat_1689729380":"有#%機率避免因遭擊中而死亡","explicit.stat_1094937621":"暴擊無視敵對怪物的元素抗性","explicit.stat_3314057862":"你造成的點燃會散播至停留於1.5公尺內達1秒的其他敵人","explicit.stat_2894895028":"未處於生命全滿狀態時，持續傷害會穿透你的能量護盾，\n每秒獻祭#%魔力並恢復等量生命","explicit.stat_3764198549":"每3秒，消耗附近屍體恢復#%生命","explicit.stat_2511217560":"增加#%暈眩恢復","explicit.stat_1374654984":"抵禦物理傷害時，其#%補償為生命","explicit.stat_2588474575":"地圖頭目會遭到阿茲莫里魂靈狩獵","explicit.stat_1466716929":"遭敵人暴擊時，獲得#層盛怒","explicit.stat_3528245713":"堅鐵之力","explicit.stat_281311123":"鋼鐵意志","explicit.stat_1419390131":"若能量護盾充能於近期開始生效，則不會被傷害阻斷","explicit.stat_98977150":"苦痛靈曲","explicit.stat_1902409192":"使用一個技能時，失去#生命","explicit.stat_2592455368":"當你靜止不動時，周圍會生成一團雲煙","explicit.stat_78985352":"擊中時，有#%的機率威嚇敵人，持續4秒","explicit.stat_2635559734":"武器攻擊的基礎暴擊率為#%","explicit.stat_3308030688":"站立時，增加#%魔力回復率","explicit.stat_3973629633":"增加#%凋零幅度","explicit.stat_159726667":"增加#%在地圖內的祭祀神壇所獻祭的怪物提供的貢禮數量","explicit.stat_3045072899":"召喚物的抗性與你相同","explicit.stat_2081918629":"增加#%鑲嵌的物品效果","explicit.stat_1158324489":"撲殺被冰凍的敵人","explicit.stat_3761294489":"以此武器擊中的所有傷害貢獻至冰凍累積","explicit.stat_4258409981":"當稀有和傳奇敵人處於你的存在範圍，每秒增加#%對其造成的擊中傷害，上限為200%","explicit.stat_2567751411":"戰吼技能增加#%範圍效果","explicit.stat_11014011":"戰吼引爆附近屍體，造成等同於其#%生命的物理傷害","explicit.stat_215346464":"你在被感電後，有#秒無法被感電","explicit.stat_4275855121":"你造成的詛咒會反射給你","explicit.stat_3612464552":"你在被冰凍後，有#秒無法被冰凍","explicit.stat_2306924373":"你在被冰緩後，有#秒無法被冰緩","explicit.stat_947072590":"你在被點燃後，有#秒無法被點燃","explicit.stat_3612407781":"#受到的投射物攻擊物理傷害","explicit.stat_326965591":"霸體","explicit.stat_67637087":"若你近期沒有被擊中，承受#%更少傷害","explicit.stat_1073310669":"若你近期被擊中，增加#%閃避值","explicit.stat_2715190555":"#%荊棘的暴擊率","explicit.stat_2720982137":"鬥旗技能增加#%持續時間","explicit.stat_3175722882":"每層脆弱再生使每秒回復#%生命","explicit.stat_1173537953":"最多#層脆弱再生","explicit.stat_3841984913":"每秒獲得#脆弱生長","explicit.stat_344174146":"增加#%每層脆弱生長使魔力回復率","explicit.stat_1306791873":"遭擊中時，失去所有脆弱生長","explicit.stat_1683578560":"烈士意志","explicit.stat_381470861":"格擋時撲殺敵人","explicit.stat_2091621414":"擊中時會造成流血","explicit.stat_3423694372":"擊中時有#%機率被施加流血","explicit.stat_3205239847":"承受的#%擊中火焰傷害視為物理傷害","explicit.stat_1869147066":"鬥旗技能增加#%生成的榮耀","explicit.stat_1181501418":"#層最大盛怒","explicit.stat_1435496528":"獲得等同於你#%最大魔力的冰冷荊棘傷害","explicit.stat_3596695232":"如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","explicit.stat_3627052716":"將#%的閃電傷害轉換為冰冷傷害","explicit.stat_4081947835":"投射物有#%機率從地形額外連鎖一次","explicit.stat_2214130968":"必定對遭沉重暈眩的敵人造成暴擊","explicit.stat_3942946753":"貧血狀態時，每秒回復#%最大生命","explicit.stat_836936635":"每秒回復#%生命","explicit.stat_38301299":"貧血狀態時，#%火焰抗性","explicit.stat_3393547195":"滿血時增加#%移動速度","explicit.stat_88817332":"滿血時增加#%閃避值","explicit.stat_4176970656":"召喚物死亡時受到#物理傷害","explicit.stat_769129523":"造成雙倍暈眩累積","explicit.stat_585231074":"舉起盾牌時無移動速度懲罰","explicit.stat_1457411584":"每4秒，根據每#每秒回復的生命恢復1生命","explicit.stat_3947672598":"不會套用至來自回復的生命恢復","explicit.stat_185580205":"護符每秒獲得#充能","explicit.stat_1170174456":"增加#%耐力球持續時間","explicit.stat_939832726":"每消耗一顆耐力球，恢復#%生命","explicit.stat_2995914769":"每層盛怒增加#%護甲","explicit.stat_1458461453":"地圖頭目會擁有#個額外的詞綴","explicit.stat_3350944114":"增加#%地圖內的譫妄迷霧消散速度","explicit.stat_3028809864":"如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","explicit.stat_712554801":"增加#%你的印記技能效果","explicit.stat_3605721598":"你的擊中所造成的生命偷取也會使處於你存在範圍內的友方也能偷取等量生命","explicit.stat_62849030":"暴擊時使敵人中毒","explicit.stat_1092987622":"反射#%受到的近戰物理傷害給攻擊者","explicit.stat_3414243317":"荊棘可以對所有擊中賦予反擊","explicit.stat_352044736":"每一層盛怒也會增加#%暈眩門檻","explicit.stat_4224965099":"敵人擊中你的閃電傷害相當幸運","explicit.stat_1653625239":"地圖內的裂痕會生成額外一個稀有怪物","explicit.stat_538241406":"傷害型異常狀態造成傷害加速#%","explicit.stat_632761194":"生命回復改為套用至能量護盾","explicit.stat_886931978":"貧血狀態時使用有#%更多恢復量","explicit.stat_551040294":"增加#%地圖內的譫妄生成破碎之鏡","explicit.stat_841429130":"你造成的流血會加劇","explicit.stat_2438634449":"你的攻擊暴擊時，有#%機率加劇目標身上的流血","explicit.stat_1090596078":"增加#%地圖內裂痕生成的魔法怪物","explicit.stat_258119672":"閃避翻滾距離#公尺","explicit.stat_3801067695":"減少#%你身上的感電效果","explicit.stat_1269971728":"減少#%你身上的點燃效果","explicit.stat_1478653032":"減少#%你所承受的冰緩效果","explicit.stat_2440265466":"地圖有#%的機率含有額外三個裂痕","explicit.stat_1585769763":"增加#%致盲效果","explicit.stat_4058681894":"你沒有暴擊傷害加成","explicit.stat_315791320":"光環技能增加#%幅度","explicit.stat_1104825894":"詛咒啟動速度加快#%","explicit.stat_1040569494":"若你近期用過閃避翻滾，增加#%閃避值","explicit.stat_2456523742":"增加#%使用長矛時暴擊傷害加成","explicit.stat_1811130680":"增加#%魔力恢復","explicit.stat_959641748":"使用時，會扣除魔力恢復值#%的生命","explicit.stat_3742865955":"增加#%召喚物的號令技能造成的傷害","explicit.stat_3739186583":"擊中時會擊退敵人","explicit.stat_1961849903":"無法使用投射物攻擊","explicit.stat_3675300253":"打擊造成擴散傷害","explicit.stat_1352729973":"增加#%地圖內含有盜賊流亡者的機率","explicit.stat_3686997387":"舉起盾牌時，暈眩門檻加倍","explicit.stat_3035140377":"全部攻擊技能等級#","explicit.stat_2875218423":"格擋的傷害補償為魔力","explicit.stat_1030153674":"擊殺時恢復#%魔力","explicit.stat_3749630567":"消耗#%更少藥劑充能","explicit.stat_1978899297":"#%最大全元素抗性","explicit.stat_1535626285":"#點力量與智慧","explicit.stat_261503687":"攻擊獲得等同於物理傷害#%的額外混沌傷害","explicit.stat_2973498992":"擊中的混沌傷害也會貢獻至冰凍累積","explicit.stat_2315177528":"擊中的混沌傷害也會貢獻至觸電累積","explicit.stat_1158842087":"獲得等同於#%元素傷害的額外冰冷傷害","explicit.stat_289086688":"擊中時破壞#點護甲值","explicit.stat_359380213":"此武器完全破壞護甲時，施加元素曝曬","explicit.stat_2022332470":"你流血時承受火焰傷害而非物理傷害","explicit.stat_1373370443":"技能有#%更長的完美時機空檔","explicit.stat_1569159338":"增加#%招架傷害","explicit.stat_588512487":"地圖有#個額外變動詞綴","explicit.stat_3891355829|1":"升級範圍至中","explicit.stat_3276224428":"貧魔狀態時使用有#%更多恢復量","explicit.stat_227523295":"#最大暴擊球數量","explicit.stat_358129101":"地圖內含有#個額外阿茲莫里魂靈","explicit.stat_983582600":"你施加的點燃造成混沌傷害而非火焰傷害","explicit.stat_1086147743":"增加#%敵人點燃持續時間","explicit.stat_3550887155":"獲得等同於#%元素傷害的額外閃電傷害","explicit.stat_701564564":"獲得等同於#%元素傷害的額外火焰傷害","explicit.stat_586037801":"增加#%褻瀆詞綴幅度","explicit.stat_1816894864":"被你的擊中所冰緩的敵人根據冰緩幅度增加承受傷害","explicit.stat_1484500028":"攻擊獲得等同於傷害#%的額外冰冷傷害","explicit.stat_2416869319":"得到#%召喚物生命恢復","explicit.stat_3590792340":"增加#%魔力藥劑充能獲取","explicit.stat_2839545956":"地圖內含有額外的一個召喚法陣","explicit.stat_1697951953":"增加#%危險的傷害","explicit.stat_3240073117":"增加#%生命恢復率","explicit.stat_874646180":"敵人進入你的存在範圍時，加劇其身上的流血","explicit.stat_1485480327":"增加#%召喚物禁錮累積","explicit.stat_4009879772":"增加#%生命藥劑充能獲取","explicit.stat_4163415912":"每個鑲嵌的插槽使精魂+#","explicit.stat_4164870816":"增加#%每顆暴擊球使暴擊傷害加成","explicit.stat_2350411833":"你每秒失去#%最大能量護盾","explicit.stat_999436592":"偷取的多餘生命恢復會套用至能量護盾","explicit.stat_2930706364":"格擋時永久威嚇敵人","explicit.stat_2812872407":"藥劑的生命恢復同時套用至能量護盾","explicit.stat_2895378479":"增加#%地圖內稀有裂痕怪物的效用","explicit.stat_1207554355":"增加#%箭矢速度","explicit.stat_412462523":"#%更多攻擊傷害","explicit.stat_933768533":"每鑲嵌一個插槽，增加#%全域護甲、閃備與能量護盾","explicit.stat_2301852600":"對被擊殺敵人2公尺內的敵人造成等同於溢出傷害#%的傷害","explicit.stat_313223231":"增加#%每個鑲嵌的插槽使找到的物品稀有度","explicit.stat_1451444093":"暴擊擊中會二分","explicit.stat_1508661598":"此武器造成的擊中沒有暴擊傷害加成","explicit.stat_1457896329":"增加#%地圖頭目掉落的換界石數量","explicit.stat_3037553757":"增加#%戰吼增益效果","explicit.stat_2293111154":"召喚物攻擊速度增減也會影響你","explicit.stat_2308632835":"增加#%產生不死召喚物技能的保留效率","explicit.stat_472809816":"增加#%地圖內找到的胎贈數量","explicit.stat_1345835998":"增加#%地圖內的祭祀神壇所需的貢禮數量","explicit.stat_4219853180":"增加#%地圖內的祭祀神壇獎勵為預兆的機率","explicit.stat_1195849808":"擊殺時，你獲得持續#秒的猛攻","explicit.stat_3226351972":"地圖內含有的譫妄迷霧會在消散前額外持續#秒","explicit.stat_3563080185":"增加#%撲殺門檻","explicit.stat_911712882":"每個鑲嵌的插槽增加#%最大魔力","explicit.stat_2593651571":"每個鑲嵌的插槽使全元素抗性+#%","explicit.stat_4077035099":"天賦樹中在範圍內未連結的技能仍然可以配置","explicit.stat_65133983":"移動時會掉落持續8秒的感電地面","explicit.stat_429143663":"鬥旗技能增加#%範圍效果","explicit.stat_2838161567":"減少50%技能保留的精魂","explicit.stat_265717301":"藥劑無法恢復生命","explicit.stat_259470957":"擊殺效果會觸發兩次","explicit.stat_4012215578":"擊中的所有傷害貢獻至中毒幅度","explicit.stat_720908147":"每20點敏捷，增加#%攻擊速度","explicit.stat_3111921451":"每20點智慧，攻擊附加#至#閃電傷害","explicit.stat_3751072557":"詛咒無啟動延遲","explicit.stat_2778285247":"增加#%地圖內找到的巢裔之血數量","explicit.stat_1031644647":"地圖內的祭祀神壇所復活的怪物增加#%為魔法怪物的機率","explicit.stat_793801176":"能量產生量翻倍","explicit.stat_849085925":"增加#%被你冰凍的敵人所受到的傷害","explicit.stat_1602191394":"增加#%找到物品的稀有度\n使你其他的物品稀有度詞綴無效","explicit.stat_1576794517":"在你存在範圍中由任何人擊殺的敵人會視為由你擊殺","explicit.stat_3979184174":"地圖內的祭祀神壇所復活的怪物增加#%為稀有怪物的機率","explicit.stat_2702182380":"每個鑲嵌的插槽增加#%最大生命","explicit.stat_28208665":"地圖內的祭祀神壇所延遲的恩惠之物出現速度加快#%","explicit.stat_1526933524":"立即恢復","explicit.stat_295075366":"增加#%力量需求","explicit.stat_3441651621":"#受到的攻擊擊中物理傷害","explicit.stat_1755296234":"目標可同時受到你的#個中毒影響","explicit.stat_410952253":"無法擁有能量護盾","explicit.stat_243380454":"地圖內的深淵生成#隻額外稀有怪物","explicit.stat_4294267596":"遭暴擊時不會承受額外傷害","explicit.stat_4256531808":"地圖內的深淵坑洞有兩倍機率含有獎勵","explicit.stat_2402413437":"當你使用魔力藥劑，能量護盾充能會開始生效","explicit.stat_1520059289":"猛攻","explicit.stat_4078695":"#最大狂怒球數量","explicit.stat_752930724":"增加#%裝備與技能寶石的能力值需求","explicit.stat_1488650448":"#至元素異常狀態門檻","explicit.stat_174664100":"增加#%召喚物移動速度","explicit.stat_2777675751":"使用魔力藥劑時賦予等同於該藥劑恢復量#%的保護，持續4秒","explicit.stat_2524254339":"撲殺","explicit.stat_3371085671":"傳奇怪物會擁有#個額外的詞綴","explicit.stat_2161347476":"命中值加倍","explicit.stat_4195198267":"格擋傷害會使敵人中毒，視同造成#基礎混沌傷害","explicit.stat_2463230181":"#%滿溢機率發射額外一枚箭矢","explicit.stat_1875158664":"巨人之血","explicit.stat_3679696791":"最大格擋率的詞綴改為套用於最大抗性","explicit.stat_1465760952":"不能格擋","explicit.stat_3276271783":"每1點最大能量護盾使你每秒回復#生命","explicit.stat_944630113":"增加#%地圖內的深淵生成的怪物數量","explicit.stat_4283407333":"全部技能寶石等級#","explicit.stat_2045949233":"你自身使用的重擊技能有#%機率造成額外一次餘震","explicit.stat_2333085568":"每級使所有能力值#","explicit.stat_3384885789":"此武器的暴擊率為#%","explicit.stat_2134207902":"+100%的護甲值也會套用至閃電傷害","explicit.stat_1546580830":"敵人處於你的存在範圍之中時，其閃電抗性與你相同","explicit.stat_3999959974":"閃電抗性不影響承受的閃電傷害","explicit.stat_2323782229":"地圖內的譫妄迷霧在擊殺稀有怪物時會暫停1秒","explicit.stat_3971919056":"生命會自行充能","explicit.stat_1541516339":"增加#%每有一顆狂怒球，移動速度","explicit.stat_3465022881":"#%閃電和混沌抗性","explicit.stat_554899692":"#護符欄位（全域）","explicit.stat_4101445926":"增加#%魔力消耗效用","explicit.stat_1540254896":"易燃幅度加倍","explicit.stat_394473632":"範圍內小型天賦也會賦予 增加#%易燃幅度","explicit.stat_2801937280":"祭血術","explicit.stat_664024640":"你可以在不同技能中，額外鑲嵌一個相同的族裔輔助寶石","explicit.stat_2714890129":"生命偷取可以使最大生命溢出","explicit.stat_2513318031":"增加#%每個鑲嵌的插槽使能力值","explicit.stat_2504358770":"增加#%地圖內包含的裂痕擴張和關閉的速度","explicit.stat_890040946":"增加#%地圖內瓦爾烽塔周遭的怪物群大小","explicit.stat_1910743684":"此武器造成的所有傷害都會累積觸電","explicit.stat_1256719186":"增加#%持續時間（藥劑）","explicit.stat_1710200734":"增加#%來自地圖內深淵的褻瀆通貨掉落機率","explicit.stat_599749213":"所有火焰技能的等級#","explicit.stat_3538915253":"擊中敵人時，在20秒內獲得等同於敵人強度的最大附加閃電傷害，最高總計#","explicit.stat_1736538865":"靜止時，你的周圍產生奉獻地面。","explicit.stat_2932359713":"未保留生命已滿時不移除效果","explicit.stat_1776968075":"你不具有元素抗性","explicit.stat_480796730":"#%至最大格擋機率","explicit.stat_599320227":"有#%機率使觸發技能返還消耗的一半能量","explicit.stat_3753748365":"當你處於貧血狀態時，敵人擊中你的傷害相當不幸","explicit.stat_1967040409":"法術技能增加#%範圍效果","explicit.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","explicit.stat_2789248444":"地圖內的深淵怪物增加#%擁有深淵詞綴的機率","explicit.stat_3972229254":"#%的護甲值也會套用至混沌傷害","explicit.stat_2722831300":"地圖內的深淵增加有#%機率前往無盡深淵","explicit.stat_3885501357":"增加#%自已裝備右手戒指獲得的加成","explicit.stat_513747733":"增加#%自已裝備左手戒指獲得的加成","explicit.stat_258955603":"每隔5秒替換：\n承受#%更多擊中傷害\n承受#%更多持續傷害","explicit.stat_21824003":"暴擊殺死敵人時，增加#%其掉落的物品稀有度","explicit.stat_53386210":"技能增加#%精魂保留效用","explicit.stat_3401186585":"增加#%受招架減益效果持續時間","explicit.stat_1519615863":"擊中時有#%機率造成流血","explicit.stat_1563503803":"有#%機率避免擊中造成的混沌傷害","explicit.stat_3491722585":"你存在範圍內的敵人會受到威嚇","explicit.stat_2415497478":"有#%機率避免擊中造成的物理傷害","explicit.stat_2739148464":"無能力值需求","explicit.stat_4258251165":"在你存在範圍內的友方獲得等同於#%傷害的額外混沌傷害","explicit.stat_720388959":"藥劑的生命恢復會立即生效","explicit.stat_1658498488":"無法對你造成腐化之血","explicit.stat_3814876985":"暴擊時有#%機率獲得一顆暴擊球","explicit.stat_2955966707":"對你的冰緩效果反轉","explicit.stat_3222402650":"範圍內小型天賦也會賦予 增加#%元素傷害","explicit.stat_2653231923":"增加#%法術的魔力消耗效用","explicit.stat_2369960685":"使用護符所消耗充能的#%會充能你的生命藥劑","explicit.stat_2002533190":"被包圍時，每秒回復#%生命","explicit.stat_474452755":"無法閃避敵人的攻擊","explicit.stat_1224838456":"在你存在範圍內的敵人獲得等同於#%傷害的額外混沌傷害","explicit.stat_3154256486":"當你處於最大魔力的#%或更低時，視為貧血狀態","explicit.stat_1143240184":"當你處於最大生命的#%或更低時，視為貧魔狀態","explicit.stat_3175163625":"增加#%殺死敵人時掉落的金幣數量","explicit.stat_3891350097":"使用時，恢復等同於生命藥劑恢復量 #% 的魔力","explicit.stat_1301765461":"#%最大混沌抗性","explicit.stat_1060572482":"增加#%範圍內小型天賦的效果","explicit.stat_2716923832":"使用時，恢復等同於魔力藥劑恢復量 #% 的生命","explicit.stat_2080373320":"你存在範圍內的敵人會受到致盲","explicit.stat_905072977":"來自擊中的物理傷害貢獻至冰緩幅度和冰凍累積","explicit.stat_3783473032":"博德克壟罩於你的存在範圍","explicit.stat_3160511599":"地圖同時被視為草原地圖","explicit.stat_1359775981":"有#%機率擁有一群額外怪物在地圖內的瓦爾烽塔周遭","explicit.stat_2833226514":"#點力量需求","explicit.stat_632698321":"增加#%地圖內的瓦爾烽塔召喚額外怪物的機率","explicit.stat_1555237944":"當你獲得一顆能量球時，有#%機率獲得一顆額外的能量球","explicit.stat_378817135":"#%火焰和混沌抗性","explicit.stat_4010198893":"使用技能時每消耗一個連擊可獲得終極#秒","explicit.stat_2443032293":"使用技能時每消耗一個連擊可獲得#守護，持續0.5秒","explicit.stat_3070990531":"你在遠距離不會有命中懲罰","explicit.stat_3418590244":"只能使用在先行者高塔地圖\n完成高塔會使周遭地圖改為可進入狀態","explicit.stat_3891355829|2":"升級範圍至大","explicit.stat_3835551335":"不會中毒","explicit.stat_3550168289":"地圖內含有#名額外盜賊流亡者","explicit.stat_3650992555":"你施加的減益效果增加#%緩速幅度","explicit.stat_331731406":"不會被點燃","explicit.stat_2518598473":"當你點燃一名敵人時，承受#點火焰傷害","explicit.stat_4065505214":"增加#%插槽中靈魂核心效果","explicit.stat_2920970371":"增加#%你身上的詛咒持續時間","explicit.stat_3518087336":"閃避翻滾會躲避所有擊中","explicit.stat_2566921799":"使用時賦予一顆暴擊球","explicit.stat_1137305356":"範圍內小型天賦也會賦予 增加#%法術傷害","explicit.stat_820939409":"攻擊每擊中一名敵人，獲得#魔力","explicit.stat_1726753705":"恢復#%更多生命","explicit.stat_64726306":"不能使用其他戒指","explicit.stat_3464644319":"效果期間內無固有盛怒損失","explicit.stat_3598623697":"在效果期間所受傷害的#%補償為生命","explicit.stat_555311715":"在效果期間內遭敵人擊中時，獲得#盛怒","explicit.stat_280890192":"使用時賦予一顆狂怒球","explicit.stat_2433436306":"增加#%地圖內的不穩定裂痕含有烈許的統領．弗倫的機率","explicit.stat_3393628375":"#%冰冷和混沌抗性","explicit.stat_2889272422":"地圖內有#%機率掉落高一等級的胎贈","explicit.stat_491899612":"不會被感電","explicit.stat_2420248029":"流血時，承受來自擊中的所有傷害貢獻至對你造成的冰緩幅度","explicit.stat_1298316550":"閃避翻滾可穿過敵人","explicit.stat_65135897":"無法使用盾牌技能","explicit.stat_1967051901":"裝填額外1發弩箭","explicit.stat_1717295693":"擊中流血目標的所有傷害貢獻至冰緩幅度","explicit.stat_1856590738":"此物品會被視為手套，自插槽中的物品獲得加成","explicit.stat_4112450013":"你在流血期間移動時，不會受到額外傷害","explicit.stat_2103650854":"增加#%你身上的秘能波動效果","explicit.stat_2371108370":"如果地圖先前不為照耀狀態，完成地圖會改為使地圖被照耀","explicit.stat_1367119630":"你所施加的詛咒能夠影響無咒的敵人","explicit.stat_3826125995":"法術的投射物無法穿透","explicit.stat_2910761524":"法術技能有#%機率發射額外2個投射物","explicit.stat_2933024469":"右手戒指欄位：法術的投射物無法分裂","explicit.stat_2147773348":"能量護盾會根據未限冰冷抗性增加","explicit.stat_1000566389":"元素異常狀態門檻會根據未限混沌抗性增加","explicit.stat_3647242059":"左手戒指欄位：法術的投射物無法連鎖","explicit.stat_713266390":"護甲會根據未限火焰抗性增加","explicit.stat_419098854":"閃避值會根據未限閃電抗性增加","explicit.stat_1920747151":"非引導法術額外消耗你的#%最大生命","explicit.stat_1135194732":"可擁有額外#個滴注詞綴","explicit.stat_2901213448":"#至全部元素技能的等級","explicit.stat_2437476305":"左手戒指欄位：法術的投射物會分裂","explicit.stat_1555918911":"右手戒指欄位：法術的投射物+#次連鎖","explicit.stat_1291285202":"中毒時，承受來自擊中的所有傷害貢獻至對你造成的冰緩幅度","explicit.stat_3156445245":"過去20秒內每使用一次閃避翻滾，減少#%移動和技能速度","explicit.stat_937291386":"地圖內的祭祀神壇有#%機率不消耗貢禮","explicit.stat_1375667591":"擊中中毒目標的所有傷害貢獻至冰緩幅度","explicit.stat_1147690586":"全部閃電技能等級#","explicit.stat_3665922113":"範圍內小型天賦也會賦予 增加#%最大能量護盾","explicit.stat_2793222406":"增加#%自已裝備戒指獲得的加成","explicit.stat_1315418254":"狂熱者的誓言","explicit.stat_758226825":"你的最大能量護盾等於你#%的力量","explicit.stat_1312381104":"每10智慧每秒回復#生命","explicit.stat_2104359366":"最大能量護盾無法被轉換","explicit.stat_2442527254":"範圍內小型天賦也會賦予 增加#%冰冷傷害","explicit.stat_4173554949":"範圍內核心天賦也會賦予 增加#%暈眩累積","explicit.stat_2954360902":"範圍內小型天賦也會賦予 增加#%召喚物造成的傷害","explicit.stat_2378065031":"增加#%詛咒技能的施法速度","explicit.stat_2890355696":"地圖有#%機率包含4道額外深淵","explicit.stat_3666476747":"範圍內小型天賦也會賦予 增加#%生命偷取量","explicit.stat_1022759479":"範圍內核心天賦也會賦予 增加#%施法速度","explicit.stat_30642521":"你可以施加#個額外的詛咒","explicit.stat_2626360934":"可被元素地面強化的疾風技能視為\n受到冰緩地面強化","explicit.stat_4117005593":"技能每消耗3生命，獲得等同於傷害#%的混沌傷害","explicit.stat_3490187949":"地圖內含有額外#道深淵","explicit.stat_3787436548":"威宏史觀","explicit.stat_1016759424":"你施加的流血造成火焰傷害而非物理傷害","explicit.stat_2942704390":"技能上限+#","explicit.stat_1221641885":"火焰傷害同時貢獻於流血的幅度","explicit.stat_250458861":"此物品僅可鑲嵌靈魂核心","explicit.stat_900933517":"地圖中的譫妄迷霧增加#%裂鏡碎片的生成量","explicit.stat_1195319608":"增加#%已裝備身體護甲的能量護盾","explicit.stat_484792219":"範圍內小型天賦也會賦予 增加#%暈眩門檻","explicit.stat_2397460217":"你的生命藥劑同時作用於你的召喚物","explicit.stat_2439129490":"混沌抗性為0","explicit.stat_4046380260":"在生命藥劑作用期間召喚物將不會死亡","explicit.stat_3591307827":"有#%機率為地圖新增一名瓦爾烽塔傳奇怪物","explicit.stat_1013492127":"法術發射#個額外投射物\n法術的投射物以環狀射出","explicit.stat_1361645249":"你存在範圍內的友方具有與你相同的格擋機率","explicit.stat_664606484":"每有一個已關閉的坑洞，增加#%深淵怪物效用，最多100%","explicit.stat_4219583418":"增加#%地圖內的探險事件怪物所掉落的文物數量","explicit.stat_693180608":"當你的盟友位於你的存在範圍內時，增加#%傷害","explicit.stat_1185341308":"範圍內核心天賦也會賦予 增加#%生命回復率","explicit.stat_1539368271":"增加#%地圖內的探險事件放置炸藥的距離","explicit.stat_2044810874":"此物品會被視為盾牌，自插槽中的物品獲得加成","explicit.stat_3108672983":"每種傷害類型只會骰出最低或最高傷害數值","explicit.stat_455816363":"範圍內小型天賦也會賦予 增加#%投射物傷害","explicit.stat_3256879910":"範圍內小型天賦也會賦予 增加#%魔力回復率","explicit.stat_3289828378":"增加#%地圖內的探險事件爆炸的範圍","explicit.stat_3552135623":"抵禦偏斜擊中的#%傷害","explicit.stat_2957287092":"傷害格擋率會帶來幸運","explicit.stat_3849649145":"使用時會製造奉獻地面","explicit.stat_1161337167":"已汙染時仍可調整","explicit.stat_3122852693":"手持法器時，#%至格擋機率","explicit.stat_2224139044":"變形時你使用的每第二個重擊技能會受到先祖強化\n變形時你使用的每第二個打擊技能會受到先祖強化","explicit.stat_2466011626":"擊中造成的閃電傷害有#%機率為幸運","explicit.stat_331648983":"當你裝填時，觸發雙靈波動，\n交替獲得#冰冷波動或#火焰波動","explicit.stat_2035336006":"來自腐化寶石的技能的#%魔力消耗轉換為生命消耗","explicit.stat_2348696937":"法術有#%機率在擊中時造成持續4秒的凋零","explicit.stat_3605834869":"技能獲得等同於#%魔力消耗的額外生命消耗","explicit.stat_2741291867":"區域被深淵佔據","explicit.stat_2768899959":"範圍內小型天賦也會賦予 增加#%閃電傷害","explicit.stat_1509210032":"使用時賦予你最大盛怒","explicit.stat_3091132047":"你的基礎能量護盾充能延遲為#秒","explicit.stat_2890401248":"你存在中的敵人被阻礙","explicit.stat_1273508088":"每消耗20點盛怒，獲得1德魯伊之賦","explicit.stat_2514439422":"增加#%地圖內瓦爾烽塔的寶箱為稀有的機率","explicit.stat_1840985759":"攻擊增加#%範圍效果","explicit.stat_39209842":"使用時生成持續4秒的點燃地面來點燃敵人，造成等同於你最大生命#%的火焰傷害","explicit.stat_3517228691":"地圖同時被視為沙漠地圖","explicit.stat_1337740333":"範圍內小型天賦也會賦予 增加#%近戰傷害","explicit.stat_33298888":"攻擊擊中時施加#秒的靈體火焰","explicit.stat_321765853":"擊中#承受物理傷害","explicit.stat_2526112819":"以此武器造成的擊中會施加#殘忍瘋狂","explicit.stat_2252419505":"無法被偏斜的擊中輕微暈眩","explicit.stat_4238331303":"累積禁錮達#%時即禁錮敵人，而非100%","explicit.stat_2772033465":"將#%的火焰傷害轉換為閃電傷害","explicit.stat_3452269808":"有#%機率避免投射物","explicit.stat_1827379101":"你存在範圍中的敵人擁有等同於其殘忍瘋狂的強度","explicit.stat_1994296038":"範圍內小型天賦也會賦予 增加#%閃避值","explicit.stat_3351912431":"轉換所有護甲值為閃避值","explicit.stat_2424163939":"敵人對你造成的物理擊中傷害視為幸運","explicit.stat_2267564181":"視為被包圍的敵人需求數量增加#個","explicit.stat_2163764037":"獲得等同於最大生命#%-#%的物理荊棘傷害","explicit.stat_2201614328":"若你近期被擊中，每秒回復#%最大生命","explicit.stat_451403019":"藥劑以外的生命恢復無法使生命恢復到高於貧血狀態","explicit.stat_1659564104":"若你近期造成暴擊，增加#%魔力回復率","explicit.stat_1458880585":"若你近期未造成暴擊，無法回復魔力","explicit.stat_3509362078":"來自已裝備身體護甲的閃避值增加#%","explicit.stat_2822644689":"範圍內核心天賦也會賦予 增加#%攻擊速度","explicit.stat_3918757604":"你承受的#%偏斜擊中傷害，會先由可受傷害的盟友生命扣除","explicit.stat_1207006772":"每失去50能量護盾，#偏斜值","explicit.stat_170426423":"每100最大生命，增加#%非引導法術的暴擊率","explicit.stat_1417267954":"範圍內小型天賦也會賦予 增加#%全域物理傷害","explicit.stat_3735888493":"#%更多最大物理攻擊傷害","explicit.stat_2423248184":"#%更少最小物理攻擊傷害","explicit.stat_1426522529":"範圍內小型天賦也會賦予 增加#%攻擊傷害","explicit.stat_3858398337":"範圍內小型天賦也會賦予 增加#%護甲值","explicit.stat_139889694":"範圍內小型天賦也會賦予 增加#%火焰傷害","explicit.stat_4274637468":"超過0%的混沌抗性每有1%，即將#%最大生命轉換為其兩倍的護甲","explicit.stat_1539671749":"當你擁有能量護盾時會以#%護甲防禦","explicit.stat_2886108529":"持續傷害無法穿透你的能量護盾","explicit.stat_2257118425":"瓦爾冥約","explicit.stat_2980117882":"此藥劑無法使用，但會持續套用其效果","explicit.stat_1027889455":"每100最大生命，增加#%非引導法術的傷害","explicit.stat_2138799639":"箭矢分裂後會穿透所有目標","explicit.stat_70760090":"你擊中的#%物理傷害會造成失血","explicit.stat_2421436896":"箭矢會分裂","explicit.stat_548198834":"此武器增加#%近戰打擊範圍","explicit.stat_4021234281":"此武器造成的任何數量的中毒可以同時影響同一目標","explicit.stat_3885634897":"用此武器擊中時有#%機率造成中毒","explicit.stat_2918129907":"當你的圖騰死亡時，會對你施加一個隨機的詛咒，並無視詛咒數量上限","explicit.stat_3821543413":"範圍內核心天賦也會賦予 增加#%格擋機率","explicit.stat_429867172":"#召喚圖騰最大數量","explicit.stat_2704905000":"範圍內核心天賦也會賦予 增加#%法術暴擊率","explicit.stat_533892981":"範圍內小型天賦也會賦予 增加#%命中值","explicit.stat_1896066427":"範圍內小型天賦也會賦予 傷害穿透#%冰冷抗性","explicit.stat_3655769732":"#%至全部技能的品質","explicit.stat_864099561":"地圖同時被視為森林地圖","explicit.stat_986616727":"受詛咒的敵人死亡時，你施加的詛咒擴散至3公尺內的敵人","explicit.stat_2482970488":"當你存在範圍內有受詛咒的敵人時，每秒獲得1層黑暗低語","explicit.stat_1613322341":"你禁錮的敵人承受#%更少傷害","explicit.stat_4043376133":"你造成深淵耗損時，增加#%其幅度","explicit.stat_314741699":"你的存在範圍內有稀有或傳奇敵人時，增加#%攻擊速度","explicit.stat_2359002191":"範圍內核心天賦也會賦予 增加#%暴擊傷害加成","explicit.stat_2760643568":"增加#%對於受深淵耗損影響的敵人施加異常狀態的機率","explicit.stat_4015438188":"對你存在範圍內的目標，增加#%擊中傷害","explicit.stat_3394832998":"範圍內核心天賦也會賦予 能量護盾開始充能速度加快#%","explicit.stat_3399499561":"每一召喚物增加#%傷害","explicit.stat_2998305364":"不能造成元素傷害","explicit.stat_378796798":"範圍內小型天賦也會賦予 召喚物增加#%最大生命","explicit.stat_1972661424":"#%更多生命藥劑恢復量","explicit.stat_1133965702":"增加#%本區域中金幣的掉落量","explicit.stat_2704225257":"#精魂","explicit.stat_538848803":"#點力量與敏捷","explicit.stat_3503117295":"敵人在你的存在範圍內死亡時，恢復你最大生命的#%","explicit.stat_4142786792":"以此武器擊中的所有傷害貢獻至釘身累積","explicit.stat_2677352961":"增加#%對遭沉重暈眩的敵人的近戰傷害","explicit.stat_3774577097":"你被致盲","explicit.stat_1010703902":"顛倒作用於你的致盲效果","explicit.stat_1546604934":"獲得等同於#%閃避值的額外護甲值","explicit.stat_535217483":"增加#%此武器的投射物速度","explicit.stat_798767971":"你的最大抗性為#%","explicit.stat_514290151":"獲得等同於最大魔力#%的護甲值","explicit.stat_1309799717":"範圍內小型天賦也會賦予 增加#%混沌傷害","explicit.stat_3407300125":"魔力回復率增減也會\n套用於能量護盾充能率","explicit.stat_1536107934":"你無法衝刺","explicit.stat_1752419596":"獲得等同#%護甲值的偏斜值","explicit.stat_3391917254":"範圍內核心天賦也會賦予 增加#%範圍效果","explicit.stat_2077117738":"範圍內核心天賦也會賦予 增加#%暴擊率","explicit.stat_253641217":"範圍內核心天賦也會賦予 增加#%點燃幅度","explicit.stat_3926910174":"每層符文鎧甲附加#至#物理荊棘傷害","explicit.stat_3669820740":"範圍內核心天賦也會賦予 承受的#%傷害補償為生命","explicit.stat_2538411280":"強化攻擊的技能有#%機率不計該次攻擊","explicit.stat_275498888":"最大品質為#%","explicit.stat_1580426064":"無法使用生命藥劑\n非傳奇生命藥劑將持續套用其效果\n來自生命藥劑的恢復無法為立即恢復\n來自生命藥劑的恢復僅能套用於你","explicit.stat_3225608889":"範圍內小型天賦也會賦予 召喚物#%全部元素抗性","explicit.stat_4126210832":"必定擊中","explicit.stat_1133453872":"#點敏捷需求","explicit.stat_945774314":"範圍內小型天賦也會賦予 持弓類武器時增加#%傷害","explicit.stat_281201999":"擊退方向顛倒","explicit.stat_3414998042":"暴擊無法引出穿刺","explicit.stat_3058238353":"暴擊會造成穿刺","explicit.stat_3106718406":"範圍內核心天賦也會賦予 召喚物增加#%攻擊和施法速度","explicit.stat_1895552497":"每5盛怒同時賦予承受傷害#%的生命補償","explicit.stat_3625518318":"召喚物死亡時獲得秘能波動","explicit.stat_932866937":"生命和魔力藥劑可裝備於任一欄位","explicit.stat_3628041050":"你存在範圍中的敵人每秒獲得1層殘忍瘋狂","explicit.stat_1675120891":"貧血時偏斜機率很幸運","explicit.stat_30438393":"範圍內小型天賦也會賦予 召喚物有#%額外物理傷害減免","explicit.stat_1602294220":"範圍內小型天賦也會賦予 增加#%戰吼速度","explicit.stat_281990982":"你與處於你存在範圍中的友方增加#%施法速度","explicit.stat_2726713579":"範圍內核心天賦也會賦予 擊殺時恢復#%生命","explicit.stat_2300185227":"#點敏捷與智慧","explicit.stat_3408222535":"你與處於你存在範圍中的友方增加#%攻擊速度","explicit.stat_2223678961":"附加#至#混沌傷害","explicit.stat_2392824305":"範圍內核心天賦也會賦予 使用錘時，增加#%暈眩累積","explicit.stat_2131720304":"範圍內核心天賦也會賦予 遭敵人擊中時，獲得#層盛怒","explicit.stat_1145481685":"範圍內小型天賦也會賦予 增加#%圖騰設置速度","explicit.stat_2056107438":"範圍內核心天賦也會賦予 增加#%戰吼冷卻時間恢復率","explicit.stat_2173791158":"在你存在範圍內的友方獲得等同於#%傷害的額外火焰傷害","explicit.stat_2786852525":"敵人身處你的存在範圍時，其元素傷害抵抗以最低抗性為依據","explicit.stat_3081479811":"處於你的存在範圍中的友方每秒回復#%最大生命","explicit.stat_300723956":"攻擊擊中時會施加切割","explicit.stat_868556494":"範圍內小型天賦也會賦予 傷害穿透#%閃電抗性","explicit.stat_315717203":"你產生的痕跡被拾起時會同時影響你與你存在範圍內的友方","explicit.stat_1350127730":"增加#%痕跡技能的保留效用","explicit.stat_517664839":"範圍內小型天賦也會賦予 增加#%十字弓傷害","explicit.stat_1436284579":"不會被致盲","explicit.stat_3452816629":"每#力量擁有1%更多空手傷害","explicit.stat_3273962791":"空手時，近戰打擊範圍#公尺","explicit.stat_1955786041":"擁有#至#物理傷害，頭目每被打爛一張臉即#至#","explicit.stat_1291132817":"每1力量+1護甲值","explicit.stat_980177976":"範圍內小型天賦也會賦予 增加#%藥劑的生命恢復","explicit.stat_818877178":"增加#%受招架減益效果的幅度","explicit.stat_627896047":"當你的雙手欄位為空時，可視同使用單手錘進行攻擊\n使用裝備單手錘傷害的空手攻擊會使用此物品的傷害","explicit.stat_1810907437":"存在範圍的範圍加倍","explicit.stat_1432756708":"範圍內小型天賦也會賦予 傷害穿透#%火焰抗性","explicit.stat_442393998":"範圍內小型天賦也會賦予 增加#%圖騰生命","explicit.stat_2976476845":"範圍內核心天賦也會賦予 增加#%擊退距離","explicit.stat_4062529591":"無法禁錮敵人","explicit.stat_1039268420":"範圍內小型天賦也會賦予 增加#%感電機率","explicit.stat_3429148113":"範圍內核心天賦也會賦予 增加#%來自裝備盾牌的護甲、閃避與能量護盾","explicit.stat_3811649872":"法術傷害的增減也會套用至攻擊","explicit.stat_2089152298":"#%的招架物理傷害轉換為冰冷傷害","explicit.stat_3201111383":"招架的暈眩累積加成改為套用至冰凍累積","explicit.stat_1515531208":"#至#點冰冷荊棘傷害","explicit.stat_1852184471":"範圍內小型天賦也會賦予 增加#%錘傷害","explicit.stat_83011992":"處於你存在範圍中的敵人不具有元素抗性","explicit.stat_3641543553":"範圍內核心天賦也會賦予 弓增加#%攻擊速度","explicit.stat_2272980012":"範圍內核心天賦也會賦予 增加#%敵人身上的傷害型異常狀態持續時間","explicit.stat_2516303866":"你的暴擊傷害加成為250%","explicit.stat_1416406066":"增加#%精魂","explicit.stat_343703314":"擊殺受到符文之父的挑戰影響的目標時，獲得等同於其強度的符文之父的自誇","explicit.stat_3430033313":"副手擊中施加符文之父的挑戰","explicit.stat_774222208":"舉起時對你前方#公尺內的敵人施加符文之父的挑戰，每2秒不超過一次","explicit.stat_2039822488":"#%最大品質","explicit.stat_2104138899":"招架時施加#層暴擊弱點","explicit.stat_2108821127":"範圍內小型天賦也會賦予 增加#%圖騰傷害","explicit.stat_1552666713":"範圍內小型天賦也會賦予 增加#%能量護盾充能率","explicit.stat_462424929":"範圍內核心天賦也會賦予 增加#%你所施加之中毒的幅度","explicit.stat_3513818125":"範圍內小型天賦也會賦予 增加#%感電持續時間","explicit.stat_715957346":"範圍內核心天賦也會賦予 增加#%十字弓攻擊速度","explicit.stat_2913235441":"當你殺死一個稀有怪物時，獲得其詞綴，持續60秒","explicit.stat_949573361":"以此武器擊中時，造成等同於#%傷害的破壞護甲","explicit.stat_3278008231":"你以擊中所擊殺的完全破甲敵人會粉碎","explicit.stat_2969557004":"範圍內核心天賦也會賦予 近戰擊中時，獲得#層盛怒","explicit.stat_223138829":"對你前方3公尺內敵人施加元素曝曬，\n持續4秒，舉起時每0.25秒觸發","explicit.stat_391602279":"範圍內核心天賦也會賦予 增加#%你所施加之流血的幅度","explicit.stat_1653682082":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外暈眩門檻","explicit.stat_1911237468":"招架期間增加#%暈眩門檻","explicit.stat_2442647190":"當你格擋時，恢復#%最大生命","explicit.stat_944643028":"範圍內小型天賦也會賦予 擊中時有#%機率造成流血","explicit.stat_1952324525":"所有攻擊視為強化攻擊","explicit.stat_3294218801":"地圖內的瓦爾烽塔周遭擁有額外#群怪物","explicit.stat_473917671":"範圍內小型天賦也會賦予 觸發法術增加#%造成的法術傷害","explicit.stat_2598171606":"無法使用戰吼","explicit.stat_1000739259":"不會被輕微暈眩","explicit.stat_504054855":"#%更快閃避翻滾","explicit.stat_469006068":"當你閃避翻滾時，獲得等同於#%已失去能量護盾的守護，持續4秒","explicit.stat_2971398565":"神聖翱翔","explicit.stat_1338406168":"最大守護會改為基於最大能量護盾","explicit.stat_2074866941":"增加#%曝曬效果","explicit.stat_1070816711":"地圖內含有額外一道深淵","explicit.stat_2717786748":"範圍內核心天賦也會賦予 增加#%敏捷","explicit.stat_1083387327":"增加#%地圖內的探險事件所生成的符文怪物掉落的探險日誌數量","explicit.stat_3271982291":"地圖同時被視為水域地圖","explicit.stat_782941180":"法術傷害的#%轉化為生命偷取","explicit.stat_821948283":"範圍內小型天賦也會賦予 增加#%細杖傷害","explicit.stat_3755999954":"地圖同時被視為沼澤地圖","explicit.stat_1076031760":"招架沒有範圍限制","explicit.stat_3482326075":"痕跡可從#%更遠距離撿拾","explicit.stat_3963171183":"受你施加的深淵耗損影響的目標被致盲","explicit.stat_3113764475":"範圍內核心天賦也會賦予 增加#%技能效果持續時間","explicit.stat_1842384813":"範圍內核心天賦也會賦予 增加#%力量","explicit.stat_1133346493":"法術傷害造成暴擊擊中時有#%機率很幸運","explicit.stat_3409275777":"範圍內小型天賦也會賦予 增加#%元素異常狀態門檻","explicit.stat_2466785537":"範圍內核心天賦也會賦予 增加#%法術暴擊傷害加成","explicit.stat_2469544361":"敵人身上每有1%冰緩幅度，便獲得等同於#%冰冷傷害的額外火焰傷害","explicit.stat_3042527515":"地圖內含有額外的一個神殿","explicit.stat_1640965354":"增加#%地圖內含有的符文怪物印記的數量","explicit.stat_111835965":"範圍內核心天賦也會賦予 增加#%細杖攻擊速度","explicit.stat_4097102799":"受你施加的深淵耗損影響的目標被阻礙","explicit.stat_4056809290":"無法施加元素異常狀態","explicit.stat_2840989393":"範圍內小型天賦也會賦予 擊中時有#%機率造成中毒","explicit.stat_3700202631":"範圍內小型天賦也會賦予 增加#%魔力偷取量","explicit.stat_1458343515":"此物品會被視為頭盔，自插槽中的物品獲得加成","explicit.stat_1056492907":"使用時開始能量護盾充能","explicit.stat_2694800111":"增加#%地圖內的探險事件含有稀有怪物的數量","explicit.stat_1773308808":"範圍內小型天賦也會賦予 增加#%藥劑效果持續時間","explicit.stat_3088348485":"範圍內小型天賦也會賦予 增加#%護符效果持續時間","explicit.stat_3917429943":"賦予引導隕石神殿的效果","explicit.stat_1087787187":"此物品會被視為身體護甲，自插槽中的物品獲得加成","explicit.stat_2459662130":"暴擊時獲得流順之風，每秒只能觸發一次","explicit.stat_3830953767":"格擋時，有#%機率對敵人施加衰弱詛咒","explicit.stat_3583542124":"增加#%投射物的格擋率","explicit.stat_3488640354":"受招架敵人承受更多法術傷害，而非更多攻擊傷害","explicit.stat_367897259":"遭擊中時，失去所有流順之風","explicit.stat_2733960806":"此物品會被視為長靴，自插槽中的物品獲得加成","explicit.stat_2162684861":"地圖內含有額外的一個精髓","explicit.stat_3881997959":"增加25%移動速度，每#點閃避值額外增加1%，上限為75%。\n除套用至衝刺以外的其他移動速度詞綴將失效","explicit.stat_3148264775":"你沒有精魂","explicit.stat_1881230714":"以此武器擊中且為最後一擊時，有#%機率獲得猛攻","explicit.stat_2800412928":"賦予引導暴風神殿的效果","explicit.stat_1015576579":"來自已裝備身體護甲的護甲值增加#%","explicit.stat_3893409915":"增加#%對受深淵耗損影響的目標的禁錮累積","explicit.stat_3419203492":"範圍內核心天賦也會賦予 增加#%來自已裝備法器的能量護盾","explicit.stat_3872034802":"屠戮打擊","explicit.stat_2593644209":"每有一顆暴擊球#%全元素抗性","explicit.stat_1136768410":"貧血狀態時增加#%施法速度","explicit.stat_525523040":"範圍內核心天賦也會賦予 擊殺時恢復#%魔力","explicit.stat_2101383955":"傷害穿透#%元素抗性","explicit.stat_1583884108":"地圖同時被視為山地地圖","explicit.stat_3774951878":"範圍內小型天賦也會賦予 增加#%藥劑的魔力恢復","explicit.stat_1150343007":"擊中傷害的#%會先由你的可傷害盟友承受","explicit.stat_2695354435":"貧血狀態時，增加#%全域閃避值","explicit.stat_2972244965":"近期你每使用法術造成一次暴擊擊中，增加#%法術暴擊傷害加成","explicit.stat_3859848445":"範圍內核心天賦也會賦予 增加#%詛咒範圍效果","explicit.stat_3040603554":"地圖內含有額外的一個保險箱","explicit.stat_2849546516":"範圍內核心天賦也會賦予 增加#%主要技能獲得能量","explicit.stat_1166140625":"範圍內核心天賦也會賦予 增加#%你所施加之感電的幅度","explicit.stat_1940774881":"有#%機率從地圖內的瓦爾烽塔獲得額外一個額外水晶","explicit.stat_4092130601":"範圍內核心天賦也會賦予 增加#%你以暴擊施加之傷害型異常狀態的幅度","explicit.stat_1129429646":"範圍內小型天賦也會賦予 增加#%武器切換速度","explicit.stat_2369495153":"若你近期有消耗一顆暴擊球，技能消耗效用增加#%","explicit.stat_4128965096":"每使用擲彈技能#次獲得1層炸裂節奏\n擁有10層時移除所有炸裂節奏並獲得炸裂狂熱，持續10秒","explicit.stat_3969608626":"未保留魔力已滿時不移除效果","explicit.stat_3311259821":"效果結束時，對你造成等同於當前魔力#%的混沌傷害","explicit.stat_1910039112":"在效果期間內每3秒，對3公尺內的敵人造成等同於在該秒數內所消耗魔力#%的混沌傷害","explicit.stat_425242359":"承受的#%擊中物理傷害視為閃電傷害","explicit.stat_2107703111":"範圍內小型天賦也會賦予 奉獻增加#%最大生命","explicit.stat_3550545679":"攻擊會消耗1顆耐力球並造成暴擊","explicit.stat_3164544692":"每擁有一顆耐力球，每秒受到#混沌傷害","explicit.stat_3249412463":"召喚物的打擊擁有近戰擴散","explicit.stat_3703496511":"格擋時威嚇敵人，持續#秒","explicit.stat_2720781168":"攻擊投射物會在穿透#次後返回","explicit.stat_3775736880":"當你撲殺目標時，獲得1層恐懼化型","explicit.stat_883169830":"投射物每穿透1次，增加#%造成的擊中傷害","explicit.stat_3868746097":"敵人對你具有視距離而定的命中懲罰","explicit.stat_1163615092":"投射物每穿透1次，增加#%暴擊機率","explicit.stat_833138896":"範圍內核心天賦也會賦予 獲得等同於傷害#%的額外冰冷傷害","explicit.stat_4032352472":"範圍內核心天賦也會賦予 增加#%存在範圍的範圍效果","explicit.stat_150391334":"每個鑲嵌的插槽使最大生命#","explicit.stat_147764878":"範圍內小型天賦也會賦予 擊中對稀有和傳奇增加#%傷害","explicit.stat_2620375641":"護符不使用充能","explicit.stat_3851480592":"達到最大盛怒時失去所有盛怒","explicit.stat_2284588585":"達到最大盛怒時獲得一顆能量球，效果每#秒只能觸發一次","explicit.stat_1272938854":"若你近期未被擊中則閃避值加倍","explicit.stat_1352561456":"範圍內核心天賦也會賦予 增加#%攻擊傷害的暴擊傷害加成","explicit.stat_701923421":"每個鑲嵌的插槽使對你的擊中減少#%暴擊傷害加成","explicit.stat_1073942215":"增加#%敵人身上的冰凍持續時間","explicit.stat_1321104829":"範圍內核心天賦也會賦予 增加#%你所施加之異常狀態的幅度","explicit.stat_3613173483":"#%空手近戰攻擊的暴擊率","explicit.stat_3835522656":"空手近戰擊中附加#至#閃電傷害","explicit.stat_1354656031":"你造成的凋零有無限的持續時間","explicit.stat_2609822974":"你所施加的詛咒有無限的持續時間","explicit.stat_4123841473":"閃電技能額外連鎖#次","explicit.stat_3982604001":"技能在效果持續時間內擁有#%更長的完美時機空檔","explicit.stat_1237409891":"無法被手動使用","explicit.stat_4089835882":"範圍內小型天賦也會賦予 增加#%護甲值破壞","explicit.stat_1500744699":"最大閃避機率為50%","explicit.stat_3832076641":"將於你釋放一個擁有完美時機的技能時使用","explicit.stat_310246444":"偷取時增加#%傷害","explicit.stat_234657505":"賦予引導霜寒神殿的效果","explicit.stat_1777421941":"範圍內核心天賦也會賦予 增加#%投射物速度","explicit.stat_3843204146":"若你近期有消耗一顆狂怒球，增加#%生命偷取量","explicit.stat_1679776108":"你所造成的深淵耗損有無限的持續時間","explicit.stat_2678930256":"抵禦遭擊中所承受的混沌傷害時，其#%會補償為生命和魔力","explicit.stat_1036267537":"每個鑲嵌的插槽使最大魔力#","explicit.stat_1509533589":"你對敵人施加的異常狀態中每有一種元素異常狀態，增加#%\n敵人承受的傷害","explicit.stat_830345042":"範圍內小型天賦也會賦予 增加#%冰凍門檻","explicit.stat_2432200638":"補償為生命的承受傷害也會補償為能量護盾","explicit.stat_3709513762":"元素要害技能等級#","explicit.stat_3994876825":"範圍內小型天賦也會賦予 #%閃電抗性","explicit.stat_3891922348":"每支射出的箭矢為逐漸增強、碎片、倒轉、鑽石、貪婪，或重擊箭矢","explicit.stat_1404134612":"你與處於你存在範圍中的友方#%混沌抗性","explicit.stat_2996245527":"你無法被冰緩或冰凍","explicit.stat_3628935286":"範圍內核心天賦也會賦予 增加#%召喚物的暴擊率","explicit.stat_3865605585":"範圍內核心天賦也會賦予 增加#%攻擊暴擊率","explicit.stat_3679769182":"每個鑲嵌的插槽使暈眩門檻#","explicit.stat_593241812":"範圍內核心天賦也會賦予 召喚物增加#%暴擊傷害加成","explicit.stat_2880019685":"使用近戰攻擊擊中敵人時，有#%機率對其造成你的荊棘傷害","explicit.stat_1123023256":"#%每個鑲嵌的插槽使混沌抗性","explicit.stat_1327522346":"移動時增加#%魔力回復率","explicit.stat_3474271079":"每個鑲嵌的插槽使所有能力值#","explicit.stat_412709880":"範圍內核心天賦也會賦予 增加#%造成異常狀態的機率","explicit.stat_1067622524":"盟友對你標記的目標增加#%傷害","explicit.stat_603573028":"你可以擁有任意數量的不同類型盟友","explicit.stat_2884937919":"範圍內小型天賦也會賦予 #%冰冷抗性","explicit.stat_3893788785":"情況許可時，弓的攻擊會消耗你所擁有最大生命藥劑充能的#%，造成等同於藥劑生命恢復量#%的附加物理傷害","explicit.stat_3246948616":"在效果期間，敵人擊中你的閃電傷害相當幸運","explicit.stat_4159551976":"你的暴擊率無法被重骰","explicit.stat_806994543":"若你近期消耗過一顆耐力球，增加#%荊棘傷害","explicit.stat_1175213674":"承受的#%擊中元素傷害視為混沌傷害","explicit.stat_4250009622":"#%機率中毒","explicit.stat_3395186672":"範圍內小型天賦也會賦予 增加#%強化攻擊造成的傷害","explicit.stat_3065378291":"範圍內小型天賦也會賦予 增加#%捷光環技能造成的傷害","explicit.stat_2295988214":"將#%的元素傷害轉換為混沌傷害","explicit.stat_3387008487":"以200%護甲值防禦","explicit.stat_3960211755":"最大物理傷害減免為50%","explicit.stat_4106787208":"長矛技能擊中時產生一支血石之槍，每個目標至多產生30支","explicit.stat_1087108135":"範圍內小型天賦也會賦予 增加#%詛咒持續時間","explicit.stat_1247628870":"範圍內小型天賦也會賦予 增加#%最大魔力","explicit.stat_774059442":"#最大符文保護","explicit.stat_1834658952":"範圍內小型天賦也會賦予 增加#%對完全破甲敵人造成的傷害","explicit.stat_61644361":"範圍內核心天賦也會賦予 增加#%敵人身上的冰緩持續時間","explicit.stat_1990472846":"遭敵人擊中前恢復失去生命的#%","explicit.stat_3170380905":"每擁有#%格擋率，獲得等同於1%傷害的火焰傷害","explicit.stat_3666934677":"增加#%獲得的經驗","explicit.stat_3635316831":"你可單手握持雙手斧、錘以及劍","explicit.stat_1888024332":"你可以擁有兩個不同類型的盟友","explicit.stat_668076381":"使滿血敵人受到沉重暈眩","explicit.stat_4007482102":"不能使用胸甲","explicit.stat_1550131834":"以法術暴擊時，施加#層的暴擊弱點","explicit.stat_1867725690":"每25力量，此武器造成的擊中有5%機率觸發熔火噴濺","explicit.stat_1078455967":"全部冰冷技能等級#","explicit.stat_2312741059":"以此武器加劇任何流血也會使目標加劇所有點燃","explicit.stat_4186798932":"每25力量附加#至#攻擊火焰傷害","explicit.stat_3181887481":"你承受等同於#%技能魔力消耗的物理傷害","explicit.stat_2036307261":"每擁有1%格擋機率，以此武器造成的擊中即附加#至#物理傷害","explicit.stat_1243721142":"箭矢會於穿透一名護甲被完全破壞的目標後返回","explicit.stat_2531622767":"裝備護甲物品每擁有100總物品護甲值，即增加#%格擋機率","explicit.stat_2337295272":"若你近期造成擊中 ，增加#%召喚物造成的傷害","explicit.stat_1505023559":"範圍內核心天賦也會賦予 增加#%流血持續時間","explicit.stat_332337290":"每個鑲嵌的插槽每秒具有#生命回復","explicit.stat_2948688907":"範圍內小型天賦也會賦予 #%火焰抗性","explicit.stat_2256120736":"範圍內核心天賦也會賦予 你身上的減益效果加快#%失效","explicit.stat_2217513089":"範圍內核心天賦也會賦予 #%最大閃電抗性","explicit.stat_338620903":"範圍內核心天賦也會賦予 獲得等同於傷害#%的額外火焰傷害","explicit.stat_40618390":"範圍內核心天賦也會賦予 增加#%智慧","explicit.stat_1009412152":"擊中時有#%機率加劇流血","explicit.stat_1160637284":"範圍內小型天賦也會賦予 增加#%戰吼傷害","explicit.stat_1493211587":"法術傷害擊中時有#%機率造成中毒","explicit.stat_666077204":"增加#%盟友的攻擊速度","explicit.stat_1373860425":"消耗生命的法術增加#%法術傷害","explicit.stat_618665892":"在效果期間賦予猛攻","explicit.stat_279110104":"被你點燃的敵人身上的凋零不會失效","explicit.stat_3642528642|7":"只會影響極大範圍內的天賦","explicit.stat_1910297038":"你施加的凋零同時增加受到的火焰傷害","explicit.stat_1809641701":"範圍內小型天賦也會賦予 增加#%最大生命","explicit.stat_724806967":"你存在中的敵人有曝曬","explicit.stat_852470634":"範圍內核心天賦也會賦予 獲得等同於傷害#%的額外閃電傷害","explicit.stat_4287372938":"巨熊技能會將#%物理傷害轉換為火焰傷害","explicit.stat_2480962043":"消耗榮耀的技能每2秒回復#榮耀","explicit.stat_3274422940":"增加#%冰晶的生命","explicit.stat_746505085":"複製對側戒指效果","explicit.stat_1862508014":"範圍內核心天賦也會賦予 #%最大冰冷抗性","explicit.stat_2156230257":"以此武器擊中的所有傷害貢獻至冰緩幅度","explicit.stat_2836928993":"處於你存在範圍中的敵人視為擁有兩倍強度","explicit.stat_3923947492":"當你處於冰緩狀態時，對你的擊中暴擊機率增加#%","explicit.stat_4151994709":"範圍內核心天賦也會賦予 #%最大火焰抗性","explicit.stat_2725205297":"增加#%你所賦予的不潔之力增益效果幅度","explicit.stat_3007552094":"你具有不潔之力","explicit.stat_1285594161":"範圍內小型天賦也會賦予 使用弓類武器時增加#%命中值","explicit.stat_1320662475":"範圍內小型天賦也會賦予 增加#%荊棘傷害","explicit.stat_3752589831":"範圍內小型天賦也會賦予 當你有一個作用中的護符，增加#%傷害","explicit.stat_3579898587":"範圍內核心天賦也會賦予 你變形期間，增加#%技能速度","explicit.stat_76982026":"犧牲#點生命以在射擊時不會消耗最後一發弩箭","explicit.stat_3823990000":"擊殺時有#%機率裝填一發弩箭到所有的十字弓技能","explicit.stat_2408983956":"被感電時增加#%暴擊傷害加成","explicit.stat_3441501978":"#%火焰與閃電抗性","explicit.stat_2818518881":"每10點智慧，增加#%法術傷害","explicit.stat_533542952":"擊中時造成元素曝曬","explicit.stat_3480095574":"增加#%對你生效的護符效果","explicit.stat_127081978":"範圍內核心天賦也會賦予 增加#%細杖的冰凍累積","explicit.stat_4277795662":"#%冰冷與閃電抗性","explicit.stat_885925163":"當你變形成動物型態時，從你存在中的每一名敵人複製一條詞綴\n以此方式獲得的詞綴會在#秒後或是下一次變形時失去","explicit.stat_3642528642|2":"只會影響小範圍內的天賦","explicit.stat_3843734793":"每100最大魔力，增加#%非引導法術的傷害","explicit.stat_1367999357":"每100最大魔力，增加#%非引導技能的法術暴擊率","explicit.stat_2650053239":"近期每消耗共200魔力，增加#%技能消耗","explicit.stat_2952939159":"你擊殺受深淵耗損影響的目標時獲得#易爆","explicit.stat_347220474":"你近期每花費200總魔力，增加#%法術傷害","explicit.stat_1953536251":"在你存在範圍內的敵人至少擁有#%生命保留","explicit.stat_1087531620":"範圍內核心天賦也會賦予 增加#%冰凍累積","explicit.stat_3593063598":"魔力恢復以外的回復無法恢復魔力","explicit.stat_2479683456":"召喚物每秒回復#%最大生命","explicit.stat_60826109":"對目標施加中毒時，對其致盲","explicit.stat_3954735777":"攻擊有#%機率在擊中時造成中毒","explicit.stat_3642528642|3":"只會影響中至小範圍內的天賦","explicit.stat_3773763721":"此物品同時獲得鑲嵌的靈魂核心鑲嵌於頭盔的效果","explicit.stat_4162678661":"範圍內小型天賦也會賦予 印記技能增加#%技能效果持續時間","explicit.stat_1827854662":"區域含有額外1位培育之后","explicit.stat_2363593824":"增加#%補償效果速度","explicit.stat_1777740627":"將承受傷害損失的生命改為保留，\n直到你#秒內沒受到傷害","explicit.stat_4245256219":"技能寶石沒有能力值需求","explicit.stat_3915618954":"此物品同時獲得鑲嵌的靈魂核心鑲嵌於手套的效果","explicit.stat_3314050176":"生命偷取轉換為能量護盾偷取","explicit.stat_1382805233":"移動時增加#%偏斜率","explicit.stat_3856744003":"範圍內核心天賦也會賦予 增加#%十字弓裝填速度","explicit.stat_2202308025":"範圍內小型天賦也會賦予 增加#%印記技能的施法速度","explicit.stat_793875384":"範圍內小型天賦也會賦予 增加#%召喚物命中值","explicit.stat_302024054":"點燃時每秒回復#%最大生命","explicit.stat_4019237939":"獲得等同於傷害#%的額外物理傷害","explicit.stat_2158617060":"增加#%統治者持續時間","explicit.stat_2915988346":"#%火焰與冰冷抗性","explicit.stat_310945763":"增加#%生命消耗效用","explicit.stat_2475221757":"增加#%後綴效果","explicit.stat_775597083":"地圖內含有額外的一個阿茲莫里魂靈","explicit.stat_3605616594":"召喚物死亡時獲得猛攻，持續4秒","explicit.stat_4245905059":"每100最大生命，增加#%非引導法術的異常狀態幅度","explicit.stat_3642528642|4":"只會影響中範圍內的天賦","explicit.stat_3893509584":"召喚物具有不潔之力","explicit.stat_2066964205":"範圍內核心天賦也會賦予 增加#%藥劑充能獲取","explicit.stat_150590298":"此物品同時獲得鑲嵌的靈魂核心鑲嵌於鞋子的效果","explicit.stat_3176481473":"滿能量護盾時，增加#%法術傷害","explicit.stat_654207792":"範圍內小型天賦也會賦予 若你近期未遭暈眩，增加#%暈眩門檻","explicit.stat_3044685077":"當你擁有至少200力量時，#精魂","explicit.stat_1282318918":"當你擁有至少200智慧時，#精魂","explicit.stat_332217711":"每顆巨光譜增加#%最大生命","explicit.stat_120737942":"地圖內的祭祀神壇可以額外重骰一次","explicit.stat_740421489":"你每擁有5%冰冷抗性，增加#%冰晶的最大生命值","explicit.stat_3429986699":"你與處於你存在範圍中的友方增加#%命中值","explicit.stat_3581035970":"每100最大生命增加#%增益技能的精魂保留效用","explicit.stat_1776945532":"你擊殺的敵人有#%機率爆炸，造成等同四分之一其最大生命的混沌傷害","explicit.stat_221701169":"範圍內核心天賦也會賦予 增加#%中毒持續時間","explicit.stat_3389184522":"暴擊的偷取立即生效","explicit.stat_1323216174":"範圍內核心天賦也會賦予 增加#%敵人身上的點燃、感電和冰緩持續時間","explicit.stat_19819865":"你擊殺受深淵耗損影響的目標時\n有#%機率使你的其中一名持續召喚物復甦","explicit.stat_3642528642|6":"只會影響大範圍內的天賦","explicit.stat_2109189637":"#%的閃電傷害轉換為混沌傷害","explicit.stat_2418601510":"擊中的混沌傷害也會貢獻至感電機率","explicit.stat_2610562860":"範圍內小型天賦也會賦予 攻擊擊中有#%機率致盲敵人","explicit.stat_1486714289":"召喚物擊中時有#%機率造成殘忍瘋狂","explicit.stat_2342939473":"現有能量護盾的#%也會賦予元素傷害減免","explicit.stat_324579579":"每20精魂增加#%攻擊速度","explicit.stat_4258000627":"範圍內小型天賦也會賦予 擊中時造成目眩","explicit.stat_1705072014":"承受來自擊中的所有傷害貢獻至對你造成的冰緩幅度","explicit.stat_2668499289":"受你施加的深淵耗損影響的目標被虛弱","explicit.stat_4149923257":"受你施加的深淵耗損影響的目標無法施加元素異常狀態","explicit.stat_2061237517":"#全部腐化法術技能寶石","explicit.stat_3418580811|23":"緬懷#個奧爾羅斯血脈值得歌頌的事蹟\n範圍內的天賦受卡爾葛征服","explicit.stat_1944020877":"範圍內核心天賦也會賦予 增加#%釘身累積","explicit.stat_2586152168":"統治者增益效果恢復期加快#%","explicit.stat_1088082880":"消耗生命施放的法術獲得#%傷害的額外物理傷害","explicit.stat_4234573345":"增加#%範圍內核心天賦的效果","explicit.stat_2694614739":"當你擁有至少200敏捷時，#精魂","explicit.stat_2320654813":"範圍內核心天賦也會賦予 增加#%護符充能獲取","explicit.stat_3642528642|1":"只會影響極小範圍內的天賦","explicit.stat_2051332707":"增加#%你擊殺受深淵耗損影響的目標時\n獲得的藥劑充能","explicit.stat_2889664727":"有#%機率避免來自擊中的閃電傷害","explicit.stat_42242677":"有#%機率避免來自擊中的火焰傷害","explicit.stat_3743375737":"有#%機率避免來自擊中的冰冷傷害","explicit.stat_2890792988":"你的擊中可以穿透元素抗性，最低降低至-50%","explicit.stat_3078574625":"增加#%地圖內的探險事件魔符的效果","explicit.stat_2879778895":"每10秒，獲得1種隨機非傷害型神殿增益效果，持續20秒","explicit.stat_1695767482":"格擋時對目標造成持續#秒的腐化之血\n每秒造成等同於你最大生命#%的物理傷害","explicit.stat_2690740379":"範圍內小型天賦也會賦予 鬥旗技能增加#%持續時間","explicit.stat_679087890":"目前每保有1%能量護盾，以等同於具有#%更多護甲值來防禦擊中","explicit.stat_266564538":"範圍內小型天賦也會賦予 變形期間增加#%傷害","explicit.stat_3161573445":"若你在過去10秒內使用生命藥劑，每秒回復#%最大生命","explicit.stat_3642528642|8":"只會影響巨大範圍內的天賦","explicit.stat_825825364":"生命偷取恢復依據你的混沌傷害，而非物理傷害","explicit.stat_2387539034":"此武器的攻擊穿透#%的閃電抗性","explicit.stat_447757144":"每當你消耗1顆能量球時，會觸發混沌波動，並獲得#混沌波動","explicit.stat_3418580811|22":"緬懷#個梅德偉血脈值得歌頌的事蹟\n範圍內的天賦受卡爾葛征服","explicit.stat_3874491706":"你每擁有一個重複的魔遺，即增加#%所有魔遺效果","explicit.stat_2480151124":"裝備沒有能力值需求","explicit.stat_2975078312":"增加#%深淵怪物賦予的經驗","explicit.stat_2456226238":"敵人在你的存在範圍內死亡時，恢復你最大魔力的#%","explicit.stat_4100842845":"效果期間內來自藥劑的魔力回復可以溢出最大魔力","explicit.stat_34174842":"每20精魂增加#%施法速度","explicit.stat_1147913864":"效果期間內若你沒有符文保護，則每秒失去#%生命","explicit.stat_860443350":"範圍內小型天賦也會賦予 減少#%你身上的冰凍持續時間","explicit.stat_1949851472":"使用一個護符時，有#%機率使用另一個護符且不消耗充能","explicit.stat_3642528642|5":"只會影響中至大範圍內的天賦","explicit.stat_1986082444":"受你施加的深淵耗損影響的目標無法造成暴擊","explicit.stat_1726353460":"深淵耗損也附加#%閃電抗性","explicit.stat_3979226081":"深淵耗損也附加#%冰冷抗性","explicit.stat_3474941090":"範圍內小型天賦也會賦予 減少#%你身上的點燃持續時間","explicit.stat_3948285912":"#衰弱技能等級","explicit.stat_1484026495":"+#最大魁儡大師層數","explicit.stat_1388221282":"深淵裂縫有#%機率生成的所有怪物稀有度至少為魔法","explicit.stat_4157613372":"深淵坑洞有#%機率生成的所有怪物稀有度至少為魔法","explicit.stat_4246007234":"貧血時增加#%攻擊傷害","explicit.stat_2157692677":"攻擊額外消耗你的#%最大魔力","explicit.stat_3258071686":"攻擊會附加等同於#%最大魔力的最大閃電傷害","explicit.stat_1627878766":"範圍內小型天賦也會賦予 減少#%你身上的感電持續時間","explicit.stat_3138344128":"在效果期間，以200%護甲值防禦","explicit.stat_2157870819":"#絕望技能等級","explicit.stat_1972391381":"增加#%變動抗性詞綴的大小","explicit.stat_1347539079":"#%滿溢機率發射一發額外投射物","explicit.stat_2907381231":"範圍內核心天賦也會賦予 鬥旗技能增加#%生成的榮耀","explicit.stat_1042153418":"#時空鎖鏈技能等級","explicit.stat_2604619892":"增加#%敵人身上的元素異常狀態持續時間","explicit.stat_1548338404":"目標每受一個詛咒影響，法術擊中即獲得#%傷害的額外物理傷害","explicit.stat_1793470535":"你施加的詛咒無視詛咒上限","explicit.stat_2653175601":"目標每受一個詛咒影響，法術擊中即獲得#%傷害的額外混沌傷害","explicit.stat_2939415499":"#%更多詛咒幅度","explicit.stat_2603051299":"範圍內核心天賦也會賦予 獲得等同於傷害#%的額外混沌傷害","explicit.stat_2705185939":"你的攻擊擊中時，有#%機率加劇目標身上的流血","explicit.stat_2264240911":"範圍內小型天賦也會賦予 #%混沌抗性","explicit.stat_3182714256":"允許前綴#","explicit.stat_3350232544":"若你近期沒有使用過閃避翻滾，閃避翻滾距離#公尺","explicit.stat_57896763":"若你近期使用過閃避翻滾，閃避翻滾距離#公尺","explicit.stat_2306588612":"若你的存在範圍內沒有敵人，以此弓造成的可重複攻擊會重複#次","explicit.stat_4121454694":"使用護符時恢復#%魔力","explicit.stat_3386297724":"範圍內核心天賦也會賦予 #%技能魔力消耗轉換為生命消耗","explicit.stat_2991563371":"深淵耗損也附加#%火焰抗性","explicit.stat_1590846356":"範圍內小型天賦也會賦予 植物技能增加#%傷害","explicit.stat_1311130924":"若能量護盾低於一半，承受擊中傷害的#%會穿透能量護盾","explicit.stat_3492740640":"法術擊中時獲得1層符文束縛，每0.5秒不超過一次\n當你變形時失去所有符文束縛以獲得同等數量的無縛潛能","explicit.stat_3418580811|21":"緬懷#個沃拉娜血脈值得歌頌的事蹟\n範圍內的天賦受卡爾葛征服","explicit.stat_1740229525":"此武器的攻擊穿透#%的冰冷抗性","explicit.stat_718638445":"允許後綴#","explicit.stat_1404607671":"噬魂者","explicit.stat_1381474422":"增加#%你所施加之傷害型異常狀態的幅度","explicit.stat_461663422":"增加#%含有已汙染魔法珠寶的\n珠寶插槽天賦效果","explicit.stat_2678924815":"來自擊中的元素傷害貢獻於易燃、點燃與冰緩的幅度、冰凍累積以及感電機率","explicit.stat_3198163869":"渡鴉所觸","explicit.stat_4108426433":"#%承受的火焰傷害改為冰冷傷害","explicit.stat_3198708642":"#%承受的閃電傷害改為冰冷傷害","explicit.stat_3336230913":"#最大符文保護","explicit.stat_396200591":"技能有#秒冷卻時間","explicit.stat_1731760476":"範圍內核心天賦也會賦予 #%最大混沌抗性","explicit.stat_3128773415":"你的速度在衝刺時不受緩速影響","explicit.stat_504915064":"範圍內核心天賦也會賦予 增加#%護甲破壞持續時間","explicit.stat_693237939":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外異常狀態門檻","explicit.stat_1772929282":"你所詛咒的敵人#%混沌抗性","explicit.stat_2148576938":"當你閃避翻滾時獲得超重，持續4秒","explicit.stat_1002973905":"使用後恢復所有魔力","explicit.stat_3076483222|62634":"獻祭最多20 顆崇高石，以在完成試煉時獲得兩倍獎勵","explicit.stat_3932115504":"移動時，投射物攻擊有#%機率發射2個額外投射物","explicit.stat_4255854327":"對於受深淵耗損影響的敵人，增加#%命中值","explicit.stat_3134931479":"你施加的深淵耗損同時會使目標有10%機率於死亡時爆炸，造成等同於其十分之一生命的物理傷害","explicit.stat_3891355829|3":"將範圍升級至非常大","explicit.stat_1058934731":"暫時召喚物技能具有 # 召出召喚物上限","explicit.stat_1014398896":"在任意藥劑效果期間增加#%法術傷害","explicit.stat_242161915":"每顆鑲嵌的巨光譜#%全元素抗性","explicit.stat_324210709":"若你近期消耗過一顆狂怒球，增加#%感電幅度","explicit.stat_2934385135":"你擊殺受深淵耗損影響的目標時獲得#盛怒","explicit.stat_3084372306":"被包圍時增加#%的生命回復率","explicit.stat_2825946427":"增加#%投射物對距離超過6公尺的敵人造成的擊中傷害","explicit.stat_3620731914":"以該武器攻擊獲得等同於物理傷害#%的各種元素額外傷害","explicit.stat_1895238057":"被包圍時增加#%的魔力回復率","explicit.stat_2614251226":"擊中受深淵耗損影響的目標時有#%率施加凋零","explicit.stat_1793740180":"獲得等同於已裝備身體護甲的物品護甲值#%的物理荊棘傷害","explicit.stat_1052498387":"每秒對你存在範圍內的敵人造成暴擊弱點，持續#秒","explicit.stat_2580617872":"範圍內核心天賦也會賦予 增加#%你身上的減益效果緩速程度","explicit.stat_2422708892|18684":"範圍火之化身內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_1464727508":"你存在範圍內的敵人會受到致盲","explicit.stat_3076483222|64921":"獻祭最多10 顆瓦爾寶珠，以在完成試煉時獲得兩倍獎勵","explicit.stat_1781372024":"擊殺一個中毒的敵人時，恢復#%最大生命","explicit.stat_3350279336":"增加#%攻擊消耗效用","explicit.stat_4215035940":"物品受腐化時，獲得兩個附魔","explicit.stat_1430165758":"每顆巨光譜增加#%精魂","explicit.stat_231726304":"此物品同時獲得鑲嵌的靈魂核心鑲嵌於盾牌的效果","explicit.stat_758893621":"獲得等同於#%物理傷害的額外冰冷傷害","explicit.stat_145581225":"在任何藥劑效果期間，增加#%施放速度","explicit.stat_1850249186":"每100最大魔力增加#%法術傷害","explicit.stat_566086661":"以此武器攻擊時會附加等同於#%至#%最大魔力的冰冷傷害","explicit.stat_1683568809":"將錘技能#%的火焰傷害轉換為冰冷傷害","explicit.stat_3451259830":"你擊殺受深淵耗損影響的目標時\n有#%機率獲得猛攻，持續3秒","explicit.stat_360553763":"地圖內的深淵怪物根據每1關閉的坑洞增加難度和獎勵","explicit.stat_1393838912":"當你擊中一名擁有暴露破綻時吞噬一個靈魂","explicit.stat_891466814":"每4秒在你的存在範圍內產生一個神性碎片","explicit.stat_110659965":"使稀有和傳奇敵人暴露弱點","explicit.stat_1266413530":"範圍內核心天賦也會賦予 增加#%長矛攻擊速度","explicit.stat_1443502073":"增加#%前綴效果","explicit.stat_1092555766":"生命偷取恢復量同時基於你的閃電傷害與物理傷害","explicit.stat_232701452":"若你近期有消耗一顆暴擊球，增加#%冰凍累積","explicit.stat_3491815140":"每100最大生命增加#%法術傷害","explicit.stat_263495202":"增加#%消耗效用","explicit.stat_2422708892|25100":"範圍幻景綠洲內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2285766967":"承受來自擁有暴露破綻敵人的#%傷害會補償為生命","explicit.stat_1544773869":"增加#%擲彈技能冷卻時間恢復率","explicit.stat_3753446846":"地圖內的探險事件含有#魔符","explicit.stat_3181677174":"使用時會被蝮蛇之魂附身，持續#秒","explicit.stat_2422708892|14540":"範圍烈士意志內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|37484":"範圍原初飢餓內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_3936121440":"範圍內核心天賦也會賦予 增加#%凋零幅度","explicit.stat_4031148736":"你只能在這件物品上鑲嵌紅寶石珠寶","explicit.stat_2422708892|44017":"範圍堅毅之心內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|33404":"範圍青春永駐內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_3040571529":"增加#%偏斜值","explicit.stat_1494950893":"範圍內小型天賦也會賦予 增加#%盟友造成的傷害","explicit.stat_2709646369":"範圍內核心天賦也會賦予 生命值所受的#%傷害由魔力扣除","explicit.stat_2422708892|34497":"範圍心靈永止內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_830161081":"增加#%符文保護","explicit.stat_3398283493":"此武器的攻擊穿透#%的火焰抗性","explicit.stat_3598729471":"你只能在這件物品上鑲嵌翡翠珠寶","explicit.stat_3076483222|49977":"獻祭最多10 顆混沌石，以在完成試煉時獲得兩倍獎勵","explicit.stat_1999910726":"增加#%你產生的痕跡效果","explicit.stat_1515657623":"#最大耐力球數量","explicit.stat_2422708892|55048":"範圍苦痛靈曲內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|45202":"範圍先祖魂約內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_3120508478":"增加#%對受禁錮敵人的傷害","explicit.stat_2896115339":"承受元素傷害的#%補償為能量護盾","explicit.stat_335885735":"帶有深淵領主印記","explicit.stat_21302430":"你只能在這件物品上鑲嵌藍寶石珠寶","explicit.stat_2250681686":"擲彈技能有+#次冷卻使用次數","explicit.stat_4142814612":"範圍內小型天賦也會賦予 鬥旗技能增加#%範圍效果","explicit.stat_2422708892|52":"範圍狂熱者的誓言內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_1756380435":"範圍內小型天賦也會賦予 召喚物#%混沌抗性","explicit.stat_2770044702":"範圍內核心天賦也會賦予 增加#%詛咒幅度","explicit.stat_2422708892|19288":"範圍側身之擊內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2840930496":"每當你使用號令技能時，有#%滿溢機率獲得一層傀儡大師","explicit.stat_446027070":"當你暴擊時，有#%機率獲得秘能波動","explicit.stat_4097212302":"#最大元素灌注數量","explicit.stat_1493485657":"法術增加#%冷卻時間恢復率","explicit.stat_3631920880":"閃電抗性不受地區懲罰影響","explicit.stat_2809428780":"範圍內小型天賦也會賦予 增加#%長矛傷害","explicit.stat_844449513":"範圍內核心天賦也會賦予 增加#%移動速度","explicit.stat_264262054|5":"黃金之遺","explicit.stat_2912416697":"範圍內核心天賦也會賦予 增加#%致盲效果","explicit.stat_2422708892|32349":"範圍巨人之血內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_4207433208":"冰冷抗性不受地區懲罰影響","explicit.stat_2573406169":"增加#%投射物對2公尺內敵人的暴擊傷害加成","explicit.stat_2706625504":"增加#%投射物對距離超過6公尺的敵人暴擊機率","explicit.stat_3418580811|28":"以#個玷污的靈魂榮耀烏拉曼之名\n半徑範圍內的天賦受深淵族征服\n褻瀆此物品會使其變得不穩定","explicit.stat_3173882956":"範圍內核心天賦也會賦予 傷害型異常狀態造成傷害加速#%","explicit.stat_138421180":"範圍內核心天賦也會賦予 增加#%使用長矛時暴擊傷害加成","explicit.stat_3991877392":"範圍內核心天賦也會賦予 #精魂","explicit.stat_4258524206":"擊中時有#%機率額外累積一個連擊","explicit.stat_4180952808":"範圍內核心天賦也會賦予 增加#%從已裝備箭袋獲得的加成","explicit.stat_1805633363":"召喚物技能增加#%保留效用","explicit.stat_3076483222|54496":"獻祭最多20 顆富豪石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2374711847":"範圍內核心天賦也會賦予 奉獻技能增加#%持續時間","explicit.stat_2422708892|33369":"範圍瓦爾冥約內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_1365232741":"增加#%擲彈持續時間","explicit.stat_3131442032":"增加#%擲彈傷害","explicit.stat_3076483222|20358":"獻祭最多10 顆點金石，以在完成試煉時獲得兩倍獎勵","explicit.stat_1685559578":"使用時會被野豬之魂附身，持續#秒","explicit.stat_4258720395":"範圍內核心天賦也會賦予 投射物分裂時有#%機率發射1個額外投射物","explicit.stat_1892122971":"範圍內小型天賦也會賦予 若你近期消耗過屍體，增加#%傷害","explicit.stat_3763491818":"使用時會被猿猴之魂附身，持續#秒","explicit.stat_2422708892|56605":"範圍守護內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|46742":"範圍元素之相內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|33979":"範圍能量連結內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_1359862146":"可以從戰士的起點配置天賦","explicit.stat_3247805335":"火焰抗性不受地區懲罰影響","explicit.stat_1691403182":"增加#%召喚物的冷卻時間恢復率","explicit.stat_1310597900":"玩家擁有#%更多生命、魔力和能量護盾恢復率","explicit.stat_179541474":"範圍內核心天賦也會賦予 增加#%你的印記技能效果","explicit.stat_2189090852":"每裝備一件已污染物品，增加#%最大神性","explicit.stat_1153919467":"你受存在範圍中受深淵耗損影響的目標擁有兩倍強度","explicit.stat_2422708892|45918":"範圍心靈昇華內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_467146530":"技能消耗神性而不是魔力或生命","explicit.stat_1803659985":"#%更少護甲、閃避與能量護盾","explicit.stat_3119282240":"增加#%玩家的最大生命和能量護盾","explicit.stat_2896801635":"轉換100%最大能量護盾為最大神性","explicit.stat_264262054|8":"水銀之遺","explicit.stat_738592688":"可以從傭兵的起點配置天賦","explicit.stat_2422708892|51749":"範圍祭血術內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2665488635":"暴擊時造成閃電曝曬","explicit.stat_3314536008":"點燃敵人時對其造成冰冷曝曬","explicit.stat_1538879632":"感電敵人時對其造成火焰曝曬","explicit.stat_2468595624":"增加#%投射物對距離2公尺內的敵人造成的擊中傷害","explicit.stat_3463873033":"使用時會被公牛之魂附身，持續#秒","explicit.stat_3685424517":"使用時會被公鹿之魂附身，持續#秒","explicit.stat_878697053":"增加#%最大神性","explicit.stat_3418580811|27":"以#個玷污的靈魂榮耀特克羅德之名\n半徑範圍內的天賦受深淵族征服\n褻瀆此物品會使其變得不穩定","explicit.stat_2146799605":"#%更少移動速度","explicit.stat_3504441212":"使用時會被狼之魂附身，持續#秒","explicit.stat_2334956771":"範圍內核心天賦也會賦予 投射物有#%機率從地形額外連鎖一次","explicit.stat_3418580811|25":"以#個玷污的靈魂榮耀骷髏馬克之名\n半徑範圍內的天賦受深淵族征服\n褻瀆此物品會使其變得不穩定","explicit.stat_2638756573":"範圍內小型天賦也會賦予 增加#%盟友的最大生命","explicit.stat_2422708892|14226":"範圍和死共舞內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_3243034867":"範圍內核心天賦也會賦予 光環技能增加#%幅度","explicit.stat_3418580811|24":"以#個玷污的靈魂榮耀阿姆納姆之名\n半徑範圍內的天賦受深淵族征服\n褻瀆此物品會使其變得不穩定","explicit.stat_4270096386":"對你的擊中增加#%暴擊率","explicit.stat_942519401":"範圍內核心天賦也會賦予 增加#%生命藥劑充能獲取","explicit.stat_3403424702":"使用時會被熊之魂附身，持續#秒","explicit.stat_4103440490":"玩家被衰弱詛咒","explicit.stat_2326202293":"玩家被時空鎖鏈詛咒","explicit.stat_538981065":"擲彈有#%機率啟動第二次","explicit.stat_3313255158":"若你近期消耗過一顆狂怒球，增加#%技能速度","explicit.stat_558910024":"玩家被元素要害詛咒","explicit.stat_3418580811|26":"以#個玷污的靈魂榮耀柯戈之名\n半徑範圍內的天賦受深淵族征服\n褻瀆此物品會使其變得不穩定","explicit.stat_1846980580":"範圍內核心天賦也會賦予 #層最大盛怒","explicit.stat_2422708892|56349":"範圍異靈之體內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2070837434":"可被元素地表強化的疾風技能可被多個元素地表強化","explicit.stat_3388405805":"每對敵人施加一種元素異常狀態，增加#%傷害","explicit.stat_3906866585":"增加#%怪物的護甲、閃避、和能量護盾","explicit.stat_2020463573":"使用生命藥劑所消耗充能的#%會充能你的護符","explicit.stat_2638381947":"任何藥劑效果期間增加#%已污染寶石技能的消耗效能","explicit.stat_300107724":"使用時會被貓頭鷹之魂附身，持續#秒","explicit.stat_1571268546":"增加#%已污染護符效果持續時間","explicit.stat_537850431":"#%更少精魂","explicit.stat_2422708892|28492":"範圍霸體內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_3093465148":"怪物傷害穿透#%閃電抗性","explicit.stat_242637938":"增加#%造成流血的機率","explicit.stat_3143208761":"增加#%能力值","explicit.stat_1633735772":"#%更少最大生命","explicit.stat_1800303440":"範圍內核心天賦也會賦予 有#%機率穿透一個敵人","explicit.stat_448592698|44":"全部龍捲射擊技能+#等級","explicit.stat_145598447":"永恆奉獻","explicit.stat_2149603090":"範圍內核心天賦也會賦予 增加#%冷卻時間恢復率","explicit.stat_2422708892|47759":"範圍滅世之語內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_325171970":"當擁有失去的符文保護時增加#%攻擊速度","explicit.stat_3171212276":"範圍內核心天賦也會賦予 增加#%魔力藥劑充能獲取","explicit.stat_264262054|11":"真銀之遺","explicit.stat_3510648768":"玩家擁有#%更多護甲、閃避、和能量護盾","explicit.stat_1138708335":"怪物傷害穿透#%冰冷抗性","explicit.stat_36954843":"你與處於你的存在範圍中的友方增加#%冷卻時間恢復率","explicit.stat_3045154261":"#%更少最大魔力","explicit.stat_1980802737":"擲彈技能發射額外一個投射物","explicit.stat_448592698|17":"全部骷髏牧師技能+#等級","explicit.stat_2942439603":"技能有#%的機率不會移除能量球，但依然會視為將其消耗","explicit.stat_448592698|9":"全部收割者的祈願技能+#等級","explicit.stat_2534359663":"範圍內核心天賦也會賦予 增加#%召喚物的範圍效果","explicit.stat_916833363":"若你近期消耗過一顆耐力球，增加#%點燃幅度","explicit.stat_1274947822":"#%更少傷害","explicit.stat_3658708511":"深淵耗損對目標所造成生命偷取的#%立即生效","explicit.stat_448592698|56":"全部爆破箭矢技能+#等級","explicit.stat_2816104578":"在你的地圖內，符文怪物具有複生體","explicit.stat_2422708892|41861":"範圍可信之情內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_144770454":"在你的地圖內，探險怪物生成時缺少一半的生命","explicit.stat_2422708892|39935":"範圍靈能魔符內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|51":"全部攻城炮台技能+#等級","explicit.stat_2839557359":"使用時會被貓之魂附身，持續#秒","explicit.stat_448592698|148":"全部藤蔓箭矢技能+#等級","explicit.stat_448592698|175":"全部永凍弩箭技能+#等級","explicit.stat_448592698|21":"全部先祖戰士圖騰技能+#等級","explicit.stat_264262054|3":"灰岩之遺","explicit.stat_448592698|27":"全部電磁齊射技能+#等級","explicit.stat_805298720":"全部詛咒技能等級#","explicit.stat_448592698|105":"全部劇痛獻祭技能+#等級","explicit.stat_3116298775":"可以從遊俠的起點配置天賦","explicit.stat_448592698|110":"全部電極箭矢技能+#等級","explicit.stat_264262054|7":"翠玉之遺","explicit.stat_1661347488":"每秒失去#%最大生命","explicit.stat_2422708892|57513":"範圍異能魔力內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|49":"全部大地震擊技能+#等級","explicit.stat_448592698|1":"全部暴擊時施放技能+#等級","explicit.stat_448592698|62":"全部夏烏拉之手技能+#等級","explicit.stat_3413635271":"盟友技能增加#%保留效用","explicit.stat_448592698|124":"全部鬼魂之舞技能+#等級","explicit.stat_448592698|127":"全部憤怒狂靈技能+#等級","explicit.stat_448592698|2":"全部閃避時施放技能+#等級","explicit.stat_264262054|4":"寶鑽之遺","explicit.stat_2839036860":"增加#%耐力球、狂怒球、以及暴擊球的持續時間","explicit.stat_448592698|159":"全部瘟疫技能+#等級","explicit.stat_448592698|73":"全部碎片清除者技能+#等級","explicit.stat_448592698|167":"全部摧命之掌技能+#等級","explicit.stat_554145967":"使用護符時恢復#點符文保護","explicit.stat_448592698|22":"全部靈魂獻祭技能+#等級","explicit.stat_255840549":"範圍內小型天賦也會賦予 增加#%危險的傷害","explicit.stat_448592698|95":"全部冰凍印記技能+#等級","explicit.stat_448592698|89":"全部毒氣箭矢技能+#等級","explicit.stat_448592698|67":"全部屏障祈願技能+#等級","explicit.stat_448592698|24":"全部圍城爆發技能+#等級","explicit.stat_448592698|87":"全部電流擲彈技能+#等級","explicit.stat_448592698|71":"全部緊急時刻技能+#等級","explicit.stat_448592698|23":"全部眾神之錘技能+#等級","explicit.stat_448592698|42":"全部電鍊箭矢技能+#等級","explicit.stat_448592698|173":"全部分裂彈藥技能+#等級","explicit.stat_414821772":"投射物速度增減也會套用於弓的傷害","explicit.stat_448592698|18":"全部凜冬之眼技能+#等級","explicit.stat_1007380041":"範圍內小型天賦也會賦予 增加#%招架傷害","explicit.stat_448592698|8":"全部煉金師恩惠技能+#等級","explicit.stat_448592698|152":"全部跳躍衝擊技能+#等級","explicit.stat_448592698|33":"全部裂地戰吼技能+#等級","explicit.stat_4266776872":"側身之擊","explicit.stat_3588388638":"怪物傷害穿透#%火焰抗性","explicit.stat_2421151933":"範圍內小型天賦也會賦予 如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","explicit.stat_2278777540":"深淵能通往絕望深淵","explicit.stat_448592698|10":"全部獻祭技能+#等級","explicit.stat_448592698|150":"全部高速彈藥技能+#等級","explicit.stat_448592698|78":"全部屍體爆破技能+#等級","explicit.stat_448592698|76":"全部戰鬥狂怒技能+#等級","explicit.stat_3407849389":"減少#%你身上的詛咒效果","explicit.stat_448592698|118":"全部凍結齊射技能+#等級","explicit.stat_448592698|144":"全部風暴之鐘技能+#等級","explicit.stat_448592698|143":"全部撼敵之掌技能+#等級","explicit.stat_448592698|100":"全部彈幕技能+#等級","explicit.stat_1570501432":"加快#%生命偷取速度","explicit.stat_2675129731":"範圍內核心天賦也會賦予 增加#%戰吼增益效果","explicit.stat_448592698|7":"全部充能調節技能+#等級","explicit.stat_448592698|41":"全部震爆彈藥技能+#等級","explicit.stat_448592698|158":"全部震地技能+#等級","explicit.stat_448592698|52":"全部炎火脈動技能+#等級","explicit.stat_448592698|6":"全部元素匯流技能+#等級","explicit.stat_2422708892|49547":"範圍創傷信仰內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|134":"全部衰弱技能+#等級","explicit.stat_264262054|13":"硫磺之遺","explicit.stat_3927679277":"拾取元素灌注時，有#%機率獲得額外一個同類型的元素灌注","explicit.stat_448592698|131":"全部戰爭之旗技能+#等級","explicit.stat_448592698|19":"全部導雷技能+#等級","explicit.stat_546201303":"深淵耗損對目標所造成魔力偷取的#%立即生效","explicit.stat_4273473110":"增加#%最大符文保護","explicit.stat_448592698|103":"全部霜星連擊技能+#等級","explicit.stat_448592698|85":"全部寒冰波技能+#等級","explicit.stat_3107707789":"衝刺時增加#%移動速度","explicit.stat_448592698|70":"全部反抗之旗技能+#等級","explicit.stat_299996":"當你的盟友位於你的存在範圍內時，增加#%攻擊速度","explicit.stat_448592698|43":"全部緊急裝填技能+#等級","explicit.stat_448592698|107":"全部骸骨風暴技能+#等級","explicit.stat_448592698|97":"全部殭屍復甦技能+#等級","explicit.stat_448592698|39":"全部踐踏技能+#等級","explicit.stat_448592698|115":"全部疾射技能+#等級","explicit.stat_3422093970":"你拾起痕跡時，有#%機率視為拾起額外一個痕跡","explicit.stat_448592698|29":"全部烈炎風暴技能+#等級","explicit.stat_448592698|11":"全部大法師技能+#等級","explicit.stat_448592698|3":"全部閃現技能+#等級","explicit.stat_448592698|94":"全部風暴浪湧技能+#等級","explicit.stat_448592698|88":"全部虹吸打擊技能+#等級","explicit.stat_448592698|4":"全部恐懼之旗技能+#等級","explicit.stat_448592698|5":"全部損耗技能+#等級","explicit.stat_448592698|102":"全部破風爆裂技能+#等級","explicit.stat_448592698|171":"全部毒爆箭矢技能+#等級","explicit.stat_448592698|55":"全部充能長杖技能+#等級","explicit.stat_448592698|63":"全部瀆神技能+#等級","explicit.stat_3076483222|4897":"獻祭最多20 個護甲片，以在完成試煉時獲得兩倍獎勵","explicit.stat_448592698|83":"全部脆弱技能+#等級","explicit.stat_448592698|58":"全部黑暗雕像技能+#等級","explicit.stat_1697191405":"捷光環技能增加#%保留效用","explicit.stat_448592698|53":"全部魔力暴風技能+#等級","explicit.stat_448592698|108":"全部毒素植栽技能+#等級","explicit.stat_1106321864":"效果期間內每秒回復#%最大符文保護","explicit.stat_448592698|86":"全部火砲砲塔技能+#等級","explicit.stat_448592698|157":"全部寒霜爆技能+#等級","explicit.stat_448592698|84":"全部碎地重擊技能+#等級","explicit.stat_448592698|74":"全部壓倒性的存在技能+#等級","explicit.stat_448592698|130":"全部拾荒者護板技能+#等級","explicit.stat_1045789614":"對帶有印記的敵人增加#%暴擊率","explicit.stat_2991045011":"當你消耗至少10連擊時，恢復#%最大魔力","explicit.stat_1823942939":"召喚砲塔圖騰最大數量#","explicit.stat_448592698|139":"全部靈魂吸取技能+#等級","explicit.stat_448592698|135":"全部護甲碎擊技能+#等級","explicit.stat_448592698|138":"全部風暴漩渦技能+#等級","explicit.stat_448592698|174":"全部穿甲彈藥技能+#等級","explicit.stat_2760344900":"你的十字弓有#%機率立即裝填","explicit.stat_448592698|151":"全部烈焰射擊技能+#等級","explicit.stat_448592698|120":"全部灰燼之捷技能+#等級","explicit.stat_448592698|69":"全部召喚物死亡時施放技能+#等級","explicit.stat_448592698|146":"全部風暴呼喚箭矢技能+#等級","explicit.stat_448592698|60":"全部毀滅神咒技能+#等級","explicit.stat_448592698|31":"全部骸骨奉獻技能+#等級","explicit.stat_448592698|162":"全部烈焰之牆技能+#等級","explicit.stat_448592698|20":"全部螺旋之弦技能+#等級","explicit.stat_2392260628":"增加#%符文保護回復率","explicit.stat_448592698|77":"全部躍擊技能+#等級","explicit.stat_288364275":"範圍內小型天賦也會賦予 如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","explicit.stat_448592698|28":"全部風暴凝聚技能+#等級","explicit.stat_2474424958":"法術技能#召喚圖騰的最大數量","explicit.stat_448592698|164":"全部翻騰重擊技能+#等級","explicit.stat_448592698|165":"全部逃脫之矢技能+#等級","explicit.stat_448592698|156":"全部閃電箭矢技能+#等級","explicit.stat_448592698|132":"全部凋零光環技能+#等級","explicit.stat_933355817":"當你創造一個奉獻時，有#%機率獲得亡靈統治者","explicit.stat_448592698|122":"全部閃電之捷技能+#等級","explicit.stat_448592698|30":"全部天雷之珠技能+#等級","explicit.stat_3069759106":"效果結束時獲得等同於當前符文保護的守護，持續#秒","explicit.stat_953593695":"增加#%召喚物所施加之傷害型異常狀態的幅度","explicit.stat_448592698|104":"全部毒氣擲彈技能+#等級","explicit.stat_448592698|12":"全部狂戰技能+#等級","explicit.stat_988575597":"增加#%能量護盾恢復率","explicit.stat_448592698|48":"全部箭雨技能+#等級","explicit.stat_4033618138":"當你消耗至少10連擊時，恢復#%最大生命","explicit.stat_448592698|57":"全部火球技能+#等級","explicit.stat_3359496001":"可以從女術者的起點配置天賦","explicit.stat_448592698|125":"全部魔力痕跡技能+#等級","explicit.stat_448592698|46":"全部絕望技能+#等級","explicit.stat_448592698|111":"全部迸裂技能+#等級","explicit.stat_448592698|54":"全部燃油擲彈技能+#等級","explicit.stat_448592698|163":"全部碎骨技能+#等級","explicit.stat_448592698|133":"全部重盾衝鋒技能+#等級","explicit.stat_448592698|172":"全部雷霆之杖技能+#等級","explicit.stat_448592698|166":"全部冰川之刺技能+#等級","explicit.stat_448592698|14":"全部時空鎖鏈技能+#等級","explicit.stat_448592698|113":"全部共鳴之盾技能+#等級","explicit.stat_3396435291":"若你近期有閃避翻滾，增加#%魔力消耗效用","explicit.stat_448592698|99":"全部燒毀技能+#等級","explicit.stat_448592698|16":"全部骷髏巨獸技能+#等級","explicit.stat_448592698|68":"全部殘留幻象技能+#等級","explicit.stat_2422708892|9085":"範圍緋紅攻擊內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2107791433":"對你以近戰攻擊暈眩的敵人造成你的荊棘傷害","explicit.stat_448592698|91":"全部盾牆技能+#等級","explicit.stat_448592698|114":"全部熔火爆破技能+#等級","explicit.stat_448592698|117":"全部電能碎片技能+#等級","explicit.stat_3076483222|32821":"獻祭最多20 顆磨刀石，以在完成試煉時獲得兩倍獎勵","explicit.stat_448592698|96":"全部電流印記技能+#等級","explicit.stat_448592698|59":"全部雷暴彈藥技能+#等級","explicit.stat_3076483222|19846":"獻祭最多20 顆工匠石，以在完成試煉時獲得兩倍獎勵","explicit.stat_448592698|79":"全部狙擊者印記技能+#等級","explicit.stat_448592698|128":"全部風魔舞者技能+#等級","explicit.stat_1688294122":"可以從聖堂武僧的起點配置天賦","explicit.stat_2422708892|61942":"範圍荒野領主內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|40":"全部冰雹彈藥技能+#等級","explicit.stat_1896726125":"#最大勇氣","explicit.stat_448592698|26":"全部集束擲彈技能+#等級","explicit.stat_448592698|170":"全部屍術矢技能+#等級","explicit.stat_1761741119":"鬥旗必定具有最大勇氣","explicit.stat_448592698|75":"全部瘟疫之捷技能+#等級","explicit.stat_448592698|15":"全部烈焰爆破技能+#等級","explicit.stat_264262054|12":"迷霧之遺","explicit.stat_448592698|50":"全部骷髏掠奪者技能+#等級","explicit.stat_448592698|34":"全部咒術枯萎技能+#等級","explicit.stat_2422708892|25520":"範圍共鳴內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|64601":"範圍空掌之術內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|129":"全部冷酷之宴技能+#等級","explicit.stat_448592698|147":"全部狙擊技能+#等級","explicit.stat_448592698|145":"全部骨牢技能+#等級","explicit.stat_448592698|25":"全部電漿強擊矢技能+#等級","explicit.stat_448592698|136":"全部震波圖騰技能+#等級","explicit.stat_2396719220":"區域含有1個額外魔法箱子","explicit.stat_448592698|116":"全部寒冰碎片技能+#等級","explicit.stat_1078309513":"祈願法術增加#%造成的傷害","explicit.stat_448592698|121":"全部冰霜之捷技能+#等級","explicit.stat_1797815732":"召喚物擁有#%機率發射一個額外投射物","explicit.stat_448592698|209":"全部毒素領域技能+#等級","explicit.stat_311641062":"當你使用藥劑時，有#%機率不消耗充能","explicit.stat_2261942307":"增加#%找到物品的稀有度\n使你其他的物品稀有度詞綴無效","explicit.stat_448592698|155":"全部崩雷鳴技能+#等級","explicit.stat_2723294374":"攻擊具有等同於#%最大生命的附加物理傷害","explicit.stat_3526763442":"你在過去15秒內每個使用的不同號令技能都會增加#%召喚物傷害","explicit.stat_448592698|169":"全部寒冰軌跡技能+#等級","explicit.stat_448592698|168":"全部爆炸擲彈技能+#等級","explicit.stat_3507701584":"#脆弱技能等級","explicit.stat_448592698|72":"全部元素祈願技能+#等級","explicit.stat_448592698|119":"全部極地裝甲技能+#等級","explicit.stat_448592698|90":"全部瀆神祭祀技能+#等級","explicit.stat_448592698|202":"全部恢復期技能+#等級","explicit.stat_448592698|123":"全部病疫之難技能+#等級","explicit.stat_448592698|36":"全部超載重擊技能+#等級","explicit.stat_448592698|205":"全部鋼鐵守護技能+#等級","explicit.stat_541021467":"若插槽中的鑲嵌碧綠翠雲和藍寶石，擊中時虛弱敵人","explicit.stat_448592698|149":"全部餘燼齊射技能+#等級","explicit.stat_448592698|140":"全部寒冰彈技能+#等級","explicit.stat_448592698|38":"全部粉碎之掌技能+#等級","explicit.stat_448592698|92":"全部爆炸箭矢技能+#等級","explicit.stat_3742268652":"賦予夢境漆黑神殿的效果","explicit.stat_448592698|231":"全部山嶺之怒技能+#等級","explicit.stat_589361270":"當你損失符文保護時，獲得#%傷害的額外火焰傷害","explicit.stat_448592698|106":"全部暴風亂舞技能+#等級","explicit.stat_448592698|98":"全部電弧技能+#等級","explicit.stat_448592698|126":"全部熔岩屏障技能+#等級","explicit.stat_909236563":"增加#%被包圍的範圍效果","explicit.stat_448592698|188":"全部原始打擊技能+#等級","explicit.stat_448592698|80":"全部易燃技能+#等級","explicit.stat_448592698|35":"全部迴旋擊技能+#等級","explicit.stat_656291658":"滿血時增加#%施法速度","explicit.stat_448592698|153":"全部冰霜新星技能+#等級","explicit.stat_2422708892|11230":"範圍祭祀終章內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_264262054|1":"紫晶之遺","explicit.stat_264262054|14":"黃玉之遺","explicit.stat_448592698|224":"全部狂暴重擊技能+#等級","explicit.stat_2381897042":"每裝備一件帶有火焰抗性詞綴的物品，#%冰冷與閃電抗性","explicit.stat_448592698|244":"全部活體炸彈技能+#等級","explicit.stat_704409219":"增加#%鑲嵌的符文效果","explicit.stat_448592698|213":"全部幻影射手技能+#等級","explicit.stat_448592698|212":"全部迫擊砲技能+#等級","explicit.stat_264262054|2":"堅岩之遺","explicit.stat_448592698|141":"全部骷髏縱火者技能+#等級","explicit.stat_448592698|223":"全部閃電風暴技能+#等級","explicit.stat_504210122":"當你獲得充能時，有#%機率獲得額外一顆隨機能量球","explicit.stat_448592698|203":"全部撲殺弱者技能+#等級","explicit.stat_3481083201":"增加#%中毒機率","explicit.stat_448592698|32":"全部骷髏風暴法師技能+#等級","explicit.stat_1586136369":"衝刺期間增加#%閃避值","explicit.stat_2749595652":"技能有#%機率在使用後保持40%的榮耀","explicit.stat_3831171903|15":"Eternal Youth","explicit.stat_2544540062":"創造裂縫的技能有#%機率創造額外一道裂縫","explicit.stat_448592698|240":"全部殘猛狂怒技能+#等級","explicit.stat_2083058281":"增加#%被你施加印記的敵人受到的傷害","explicit.stat_448592698|239":"全部無盡怒火技能+#等級","explicit.stat_2951965588":"若插槽中的鑲嵌紅寶石和綠寶石，擊中時施加元素曝曬","explicit.stat_448592698|243":"全部野性祈求技能+#等級","explicit.stat_262946222":"處於你存在範圍中的友方造成#至#附加攻擊混沌傷害","explicit.stat_448592698|61":"全部冰霜射擊技能+#等級","explicit.stat_448592698|13":"全部閃現打擊技能+#等級","explicit.stat_448592698|65":"全部冰凍時施放技能+#等級","explicit.stat_448592698|195":"全部風暴之槍技能+#等級","explicit.stat_448592698|187":"全部旋風之槍技能+#等級","explicit.stat_448592698|197":"全部三相技能+#等級","explicit.stat_448592698|137":"全部煉獄戰吼技能+#等級","explicit.stat_448592698|93":"全部冰川弩箭技能+#等級","explicit.stat_448592698|179":"全部迴旋斬技能+#等級","explicit.stat_448592698|185":"全部雷霆跳躍技能+#等級","explicit.stat_3711973554":"祈願法術有#%機率消耗一半的能量","explicit.stat_318092306":"範圍內小型天賦也會賦予 攻擊擊中時會施加切割","explicit.stat_448592698|235":"全部藤蔓痛打技能+#等級","explicit.stat_448592698|191":"全部陰爪技能+#等級","explicit.stat_448592698|109":"全部日耀球技能+#等級","explicit.stat_448592698|142":"全部閃光擲彈技能+#等級","explicit.stat_448592698|47":"全部閃電傳送技能+#等級","explicit.stat_448592698|176":"全部極速進攻技能+#等級","explicit.stat_448592698|112":"全部完美打擊技能+#等級","explicit.stat_501873429":"當你使用護符時，有#%機率不消耗充能","explicit.stat_54812069":"被擊中時，生命值所受的#%傷害由你的幽魂扣除","explicit.stat_448592698|236":"全部月光賜福技能+#等級","explicit.stat_1168851547":"區域中自然生成的稀有怪物擁有#個額外深淵詞綴","explicit.stat_1285684287":"處於你存在範圍中的敵人視為處於貧血狀態","explicit.stat_636464211":"多餘生命恢復會附加為守護，持續#秒","explicit.stat_2422708892|42680":"範圍黯炎盟約內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_2422708892|49363":"範圍荒野湧浪咒內的天賦可以在沒有連結你的天賦樹下被配置","explicit.stat_448592698|207":"全部鍛造之錘技能+#等級","explicit.stat_330530785":"增加#%禁錮累積","explicit.stat_2408625104":"每10秒玩家和其召喚物有3秒無法造成傷害","explicit.stat_1119086588":"被征服的能力值天賦技能也會賦予#貢禮","explicit.stat_1261076060":"在任何生命藥劑效果期間，增加#%生命回復率","explicit.stat_3561837752":"#%偷取為立即","explicit.stat_3399401168":"火焰法術暴擊機率#%","explicit.stat_448592698|238":"全部荊棘叢技能+#等級","explicit.stat_448592698|101":"全部骷髏霜寒法師技能+#等級","explicit.stat_448592698|210":"全部冰鏃箭矢技能+#等級","explicit.stat_264262054|9":"紅玉之遺","explicit.stat_448592698|214":"全部虹吸元素技能+#等級","explicit.stat_448592698|215":"全部元素異常狀態時施放技能+#等級","explicit.stat_2590797182":"增加#%在移動時使用技能的移動速度懲罰","explicit.stat_448592698|225":"全部兇猛怒吼技能+#等級","explicit.stat_1265767008":"若你的召喚物近期被復甦，則為極大狀態","explicit.stat_326412910":"此物品僅能鑲嵌符文","explicit.stat_448592698|181":"全部閃電長矛技能+#等級","explicit.stat_448592698|232":"全部縱橫劈斬技能+#等級","explicit.stat_448592698|217":"全部熔岩翻騰技能+#等級","explicit.stat_1992191903":"#所有印記技能等級","explicit.stat_448592698|219":"全部火山技能+#等級","explicit.stat_2543331226":"當你有一個圖騰，增加#%傷害","explicit.stat_448592698|199":"全部鮮血之捷技能+#等級","explicit.stat_3593401321":"擊中有#%的機率將敵方怪物的元素抗性數值視為顛倒","explicit.stat_1286199571":"法術暴擊時，破壞等同於#%造成的物理傷害的護甲","explicit.stat_448592698|194":"全部日耀長矛技能+#等級","explicit.stat_4274247770":"玩家近期每使用一個技能便有#%更多移動與技能速度","explicit.stat_448592698|178":"全部鮮血狩獵技能+#等級","explicit.stat_448592698|64":"全部感電時施放技能+#等級","explicit.stat_825116955":"法術獲得等同於傷害#%的額外冰冷傷害","explicit.stat_448592698|237":"全部極地狂嚎技能+#等級","explicit.stat_448592698|192":"全部鮮血獵犬印記技能+#等級","explicit.stat_1103616075":"破壞的護甲值等同於造成的#%物理傷害","explicit.stat_448592698|81":"全部急凍技能+#等級","explicit.stat_3831171903|29":"Ritual Cadence","explicit.stat_448592698|228":"全部黏油轟擊技能+#等級","explicit.stat_448592698|198":"全部蒺藜之徑技能+#等級","explicit.stat_2258007247":"擊中時獲得#層盛怒","explicit.stat_2897413282":"#點全部能力值","explicit.stat_448592698|190":"全部勁風蝮蛇之怒技能+#等級","explicit.stat_448592698|220":"全部召喚惡狼技能+#等級","explicit.stat_264262054|10":"藍玉之遺","explicit.stat_448592698|66":"全部點燃時施放技能+#等級","explicit.stat_448592698|189":"全部刺骨寒冰技能+#等級","explicit.stat_2783157569":"範圍內核心天賦也會賦予 增加#%全域護甲、閃避、和能量護盾","explicit.stat_448592698|233":"全部月光突襲技能+#等級","explicit.stat_436406826":"擊殺1隻稀有或傳奇怪物後\n玩家受到死亡印記，持續#秒","explicit.stat_448592698|242":"全部木質外膚技能+#等級","explicit.stat_448592698|161":"全部骷髏狙擊手技能+#等級","explicit.stat_2853314994":"每秒回復#盛怒","explicit.stat_4163076972":"盛怒不會固定流失","explicit.stat_3587953142":"若插槽中的鑲嵌紅寶石和藍寶石，擊中時致盲敵人","explicit.stat_3831171903|3":"Unwavering Stance","explicit.stat_3679418014":"承受的#%冰冷傷害補償為生命","explicit.stat_448592698|196":"全部元素崩裂技能+#等級","explicit.stat_448592698|208":"全部先祖戰吼技能+#等級","explicit.stat_448592698|45":"全部冰牆技能+#等級","explicit.stat_3831171903|17":"Dance With Death","explicit.stat_2189073790":"如果你在過去8秒內以近戰擊中，則投射物有#%機率分裂","explicit.stat_1321054058":"法術獲得等同於傷害#%的額外火焰傷害","explicit.stat_3359797958":"增加#%法術技能的投射物速度","explicit.stat_448592698|221":"全部猛撲技能+#等級","explicit.stat_448592698|227":"全部翅翼猛襲技能+#等級","explicit.stat_3831171903|5":"Blood Magic","explicit.stat_2116424886":"移動時增加#%的生命回復率","explicit.stat_1434716233":"戰吼強化額外1次攻擊","explicit.stat_448592698|234":"全部吞噬技能+#等級","explicit.stat_448592698|226":"全部法術圖騰技能+#等級","explicit.stat_448592698|184":"全部爆炸長矛技能+#等級","explicit.stat_448592698|182":"全部冰川之槍技能+#等級","explicit.stat_3831171903|6":"Resolute Technique","explicit.stat_3831171903|16":"Primal Hunger","explicit.stat_448592698|37":"全部彗星技能+#等級","explicit.stat_3831171903|23":"Elemental Equilibrium","explicit.stat_448592698|222":"全部暴怒技能+#等級","explicit.stat_448592698|241":"全部行走災厄技能+#等級","explicit.stat_3831171903|27":"Hollow Palm Technique","explicit.stat_448592698|218":"全部龍捲風技能+#等級","explicit.stat_264262054|6":"石化之遺","explicit.stat_1742651309":"承受的#%火焰傷害補償為生命","explicit.stat_2013356568":"近戰攻擊技能#召喚圖騰的最大數量","explicit.stat_3831171903|12":"Necromantic Talisman","explicit.stat_2558253923":"針對流血的敵人時，此武器的擊中具有撲殺","explicit.stat_448592698|82":"全部導電技能+#等級","explicit.stat_323800555":"法術獲得等同於傷害#%的額外閃電傷害","explicit.stat_363924732":"增加#%變動速度詞綴的大小","explicit.stat_3831171903|31":"Lord of the Wilds","explicit.stat_1345486764":"每#最大生命，+1最大精魂","explicit.stat_448592698|229":"全部火焰吐息技能+#等級","explicit.stat_1028592286":"有#%機率額外連鎖一次","explicit.stat_1495814176":"範圍內核心天賦也會賦予 招架期間增加#%暈眩門檻","explicit.stat_1316656343":"範圍內小型天賦也會賦予 #最大生命","explicit.stat_4147510958":"被封印技能擁有#最大封印","explicit.stat_3831171903|28":"Blackflame Covenant","explicit.stat_448592698|200":"全部召喚幽魂技能+#等級","explicit.stat_3076483222|19854":"獻祭最多3 顆無效石，以在完成試煉時獲得兩倍獎勵","explicit.stat_448592698|206":"全部堅韌之吼技能+#等級","explicit.stat_555706343":"法術獲得等同於傷害#%的額外混沌傷害","explicit.stat_1199718219":"來自法術的投射物分裂","explicit.stat_3831171903|2":"Giant's Blood","explicit.stat_1180552088":"增加#%你的統治者增益效果","explicit.stat_1517628125":"來自法術的投射物額外+#連鎖","explicit.stat_3602667353":"擊中時有#%機率造成閃電曝曬","explicit.stat_2552484522":"被征服的能力值天賦也會賦予#全部能力值","explicit.stat_195270549":"召喚物破壞的護甲值等同於所造成物理傷害的#%","explicit.stat_1294464552":"範圍內小型天賦也會賦予 #最大魔力","explicit.stat_3831171903|33":"Zealot's Oath","explicit.stat_1568848828":"你格擋時恢復#點符文保護","explicit.stat_3831171903|11":"Whispers of Doom","explicit.stat_3076483222|45026":"獻祭最多3 顆機會石，以在完成試煉時獲得兩倍獎勵","explicit.stat_3470876581":"貧血狀態時，#閃避值","explicit.stat_4136346606":"使用近戰武器時，增加#%法術傷害","explicit.stat_3076483222|53954":"獻祭最多10 個寶石匠的稜鏡，以在完成試煉時獲得兩倍獎勵","explicit.stat_448592698|180":"全部長矛之錐技能+#等級","explicit.stat_3537994888":"當你獲得一顆暴擊球時，有#%機率獲得一顆額外的暴擊球","explicit.stat_448592698|204":"全部貪婪蟲群技能+#等級","explicit.stat_3831171903|8":"Chaos Inoculation","explicit.stat_287294012":"每100點最大生命，附加#至#點火焰荊棘傷害","explicit.stat_3831171903|4":"Avatar of Fire","explicit.stat_3076483222|38303":"獻祭最多20 個奧術師刻具，以在完成試煉時獲得兩倍獎勵","explicit.stat_212649958":"增加#%你施加阻礙的敵人承受的元素傷害","explicit.stat_3753008264":"每裝備一件帶有冰冷抗性詞綴的物品，#%火焰與閃電抗性","explicit.stat_3831171903|1":"Ancestral Bond","explicit.stat_3831171903|19":"Oasis","explicit.stat_3831171903|9":"Eldritch Battery","explicit.stat_1914226331":"滿魔力時，增加#%施法速度","explicit.stat_3831171903|30":"Scarred Faith","explicit.stat_4129825612":"承受#%的擊中物理傷害視為混沌傷害","explicit.stat_2218479786":"可以從暗影刺客的起點配置天賦","explicit.stat_3143918757":"增加#%生成的榮耀","explicit.stat_448592698|154":"全部電球技能+#等級","explicit.stat_1514844108":"範圍內核心天賦也會賦予 增加#%受招架減益效果持續時間","explicit.stat_3831171903|32":"Wildsurge Incantation","explicit.stat_3831171903|22":"Glancing Blows","explicit.stat_3831171903|13":"Conduit","explicit.stat_971590056":"擊中時施加缺血\n缺血允許敵人被施加#層腐化之血減益","explicit.stat_4240116297":"被征服的小型天賦也會賦予增加#%元素傷害","explicit.stat_73032170":"增加#%召喚物的號令技能速度","explicit.stat_23669307":"若你近期有消耗一顆暴擊球，增加#%暴擊傷害加成","explicit.stat_731781020":"藥劑每秒獲得#充能","explicit.stat_3831171903|21":"Iron Reflexes","explicit.stat_3871530702":"被征服的能力值天賦也會賦予#力量","explicit.stat_3063814459":"將可釘身的敵人釘身","explicit.stat_3831171903|26":"Crimson Assault","explicit.stat_2970621759":"所承受閃電傷害的#%補償為生命","explicit.stat_3116427713":"被征服的能力值天賦也會賦予#智慧","explicit.stat_2589572664":"範圍內核心天賦也會賦予 增加#%最大魔力","explicit.stat_3076483222|61382":"獻祭最多2 顆神聖石，以在完成試煉時獲得兩倍獎勵","explicit.stat_3024873336":"技能有#%機率不會移除元素灌注，但仍視為將其消耗","explicit.stat_448592698|211":"全部寒霜之鏢技能+#等級","explicit.stat_1518586897":"你近期每施放一個不同的非瞬發法術，增加#%施法速度","explicit.stat_2399592398":"深淵能通往一名深淵頭目","explicit.stat_3831171903|20":"Vaal Pact","explicit.stat_8816597":"被征服的小型天賦也會賦予增加#%攻擊傷害","explicit.stat_3831171903|14":"Resonance","explicit.stat_3191479793":"增加#%奉獻效果","explicit.stat_3831171903|7":"Pain Attunement","explicit.stat_448592698|160":"全部骷髏狙擊手技能+#等級","explicit.stat_1864159246":"對未中毒目標增加#%你施加中毒的幅度","explicit.stat_2646093132":"擊中時造成深淵耗損","explicit.stat_448592698|177":"全部脫離戰鬥技能+#等級","explicit.stat_2221570601":"擊中時有#%全域機率致盲敵人","explicit.stat_3831171903|25":"Trusted Kinship","explicit.stat_3518449420":"當你的植物過度生長時有#%機率獲得自然統治者","explicit.stat_1266185101":"區域中自然生成的稀有怪物會對他們存在範圍中遭擊殺的怪物進行噬魂","explicit.stat_999511066":"增加#%召喚物持續時間","explicit.stat_3831171903|18":"Heartstopper","explicit.stat_3950000557":"你自身使用的錘重擊技能有#%機率造成額外一次餘震","explicit.stat_4032948616":"每裝備一件帶有閃電抗性詞綴的物品，#%火焰與冰冷抗性","explicit.stat_4257790560":"範圍內核心天賦也會賦予 增加#%魔力消耗效用","explicit.stat_3929993388":"配置#個不祥珠寶插槽","explicit.stat_3831171903|10":"Mind Over Matter","explicit.stat_1365079333":"玩家在區域中擊殺稀有怪物時會偷取其噬魂者","explicit.stat_1689748350":"盾牌技能會於沉重暈眩目標時完全破壞其護甲","explicit.stat_1746561819":"被你阻礙的敵人增加承受#%混沌傷害","explicit.stat_3038857426":"被征服的小型天賦也會賦予增加#%法術傷害","explicit.stat_3749502527":"擊殺時有#%機率獲得易爆","explicit.stat_2710292678":"擊中時有#%機率不會獲得盛怒，而是獲得最大盛怒","explicit.stat_3872306017":"增加#%暴擊球持續時間","explicit.stat_346374719":"你消耗暴擊球時，恢復#%的最大魔力","explicit.stat_3839676903":"若你近期使用過護符，減少#%你身上的減益效果緩速程度","explicit.stat_2780670304":"被征服的小型天賦也會賦予增加#%能量護盾","explicit.stat_1751584857":"怪物擊中時造成#層緩速藤蔓","explicit.stat_1099200124":"若你近期沒有失去暴擊球，每秒獲得1個暴擊球","explicit.stat_3076483222|136":"獻祭最多20 顆玻璃彈珠，以在完成試煉時獲得兩倍獎勵","explicit.stat_3621874554":"增加#%你以法術施加的元素異常狀態幅度","explicit.stat_548070846":"增加#%你身上的異常狀態持續時間","explicit.stat_3343033032":"被征服的小型天賦也會賦予召喚物增加#%造成的傷害","explicit.stat_448592698|216":"全部元素要害技能+#等級","explicit.stat_359357545":"增加#%你施加阻礙的敵人承受的物理傷害","explicit.stat_1002535626":"若你在過去8秒內拾起了冰冷灌注，增加#%冰冷傷害","explicit.stat_173471035":"魔力全滿時，主要技能增加#%能量","explicit.stat_448592698|230":"全部纏繞技能+#等級","explicit.stat_3302775221":"過去20秒內若你使用了需求榮耀的技能，+#最大盛怒","explicit.stat_1818915622":"被征服的小型天賦也會賦予增加#%魔力回復率","explicit.stat_2663359259":"增加#%戰吼計算的總強度","explicit.stat_67169579":"全部混沌技能等級#","explicit.stat_1040141381":"當你使用戰吼時恢復#%生命","explicit.stat_1829333149":"被征服的小型天賦也會賦予增加#%物理傷害","explicit.stat_3423006863":"箭矢會穿透額外1名目標","explicit.stat_1132041585":"美德的","explicit.stat_2856328513":"若你近期未造成暴擊，增加#%暴擊率","explicit.stat_448592698|183":"全部旋風技能+#等級","explicit.stat_85367160":"範圍內核心天賦也會賦予 承受的#%傷害補償為魔力","explicit.stat_2150661403":"若你在過去6秒內失去過統治者增益效果，技能有#%機率不移除元素灌注但仍視為消耗了元素灌注","explicit.stat_448592698|201":"全部馴服的盟友技能+#等級","explicit.stat_3190283174":"區域中有多個魔力吸收地面","explicit.stat_2954116742|56453":"配置殺手本能","explicit.stat_3128077011":"增加#%含有已汙染稀有珠寶的\n珠寶插槽天賦效果","explicit.stat_797289402":"若你在過去8秒內拾起了閃電灌注，增加#%閃電傷害","explicit.stat_1938221597":"被征服的能力值天賦也會賦予#敏捷","explicit.stat_1879206848":"增加#%完全破甲的效果","explicit.stat_3831171903|24":"Bulwark","explicit.stat_3939216292":"範圍內核心天賦也會賦予 魔力藥劑每秒獲得#充能","explicit.stat_321970274":"當你舉起盾牌時，你承受的#%物理傷害視為閃電傷害","explicit.stat_2954116742|5335":"配置閃亮幻象","explicit.stat_1713927892":"元素技能的上限#","explicit.stat_3910614548":"若你近期召喚過圖騰，增加#%攻擊和施法速度","explicit.stat_231689132":"增加#%變動元素傷害詞綴的大小","explicit.stat_1034611536":"範圍內核心天賦也會賦予 護符每秒獲得#充能","explicit.stat_3481736410":"若你近期有擊殺，增加#%範圍效果","explicit.stat_3694078435":"你僅承受舉起盾牌格檔的#%擊中傷害。","explicit.stat_160888068":"範圍內核心天賦也會賦予 增加#%最大生命","explicit.stat_3858572996":"若你在過去8秒內拾起了火焰灌注，增加#%火焰傷害","explicit.stat_1148433552":"範圍內核心天賦也會賦予 生命藥劑每秒獲得#充能","explicit.stat_1245896889":"來自藥劑的生命回復可以使最大生命溢出","explicit.stat_2416650879":"增加#%盛怒消耗效用","explicit.stat_2879725899":"被包圍時，增加#%攻擊傷害","explicit.stat_3190121041":"承受的#%易爆物理傷害視為冰冷傷害","explicit.stat_2639983772":"你身上每有一個詛咒，增加#%圖騰傷害","explicit.stat_569299859":"#%最大全部抗性","explicit.stat_2393315299":"增加#%變動暴擊詞綴的大小","explicit.stat_1394184789":"當你使用生命藥劑時移除流血","explicit.stat_3384867265":"增加#%被封印的技能獲取封印的頻率","explicit.stat_3076483222|30874":"獻祭最多10 顆高階富豪石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2954116742|24491":"配置祈願迴響","explicit.stat_2954116742|712":"配置猿猴之羈絆","explicit.stat_2954116742|56112":"配置熄滅吐息","explicit.stat_2954116742|64543":"配置無縛之力","explicit.stat_2954116742|11376":"配置亡者之觸","explicit.stat_350598685":"#武器距離","explicit.stat_2954116742|17762":"配置復仇","explicit.stat_2601021356":"被征服的小型天賦也會賦予增加#%混沌傷害","explicit.stat_2408276841":"每4力量增加#%能量護盾充能率","explicit.stat_2954116742|48240":"配置快速回復","explicit.stat_2954116742|12822":"配置可適應攻擊","explicit.stat_2475870935":"被征服的小型天賦也會賦予增加#%暈眩門檻","explicit.stat_3566150527":"範圍內核心天賦也會賦予 每秒回復#%生命","explicit.stat_2954116742|60464":"配置搧風點火","explicit.stat_468694293":"被征服的小型天賦也會賦予增加#%閃避值","explicit.stat_2954116742|65243":"配置無微不至","explicit.stat_2954116742|44952":"配置經久耐用","explicit.stat_4224832423":"法術技能有#%機率以環型發射額外8個投射物","explicit.stat_2954116742|42032":"配置升溫混亂","explicit.stat_2954116742|56776":"配置熟透","explicit.stat_2954116742|9323":"配置渴望屠殺","explicit.stat_2954116742|57617":"配置變形打擊","explicit.stat_2931872063":"暴擊時獲得易爆","explicit.stat_2954116742|38459":"配置混亂攻擊","explicit.stat_2954116742|16618":"配置萬事通","explicit.stat_2954116742|20511":"配置火化嚎叫","explicit.stat_2954116742|5663":"配置耐力","explicit.stat_2954116742|5191":"配置狼之羈絆","explicit.stat_2954116742|6229":"配置乘勝追擊","explicit.stat_853326030":"你只能鑲嵌#顆紅寶石至此物品","explicit.stat_2357996603":"增加#%圖騰持續時間","explicit.stat_3076483222|56025":"獻祭最多3 顆完美混沌石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2954116742|3215":"配置融合","explicit.stat_1617268696":"你擊殺的燃燒敵人有#%機率爆炸，造成等同於其最大生命十分之一的火焰傷害","explicit.stat_2954116742|42760":"配置穩定脈輪","explicit.stat_2954116742|53150":"配置銳利目光","explicit.stat_2954116742|51867":"配置終結","explicit.stat_2954116742|28975":"配置純粹電能","explicit.stat_2954116742|26926":"配置亡靈統治者","explicit.stat_2954116742|58397":"配置熟能生巧","explicit.stat_2122183138":"你格擋時獲得#魔力","explicit.stat_2954116742|35966":"配置心臟疾病","explicit.stat_2954116742|24764":"配置灌注力量","explicit.stat_2954116742|58714":"配置擲彈手","explicit.stat_2954116742|29514":"配置團簇炸彈","explicit.stat_886088880":"你的沉重暈眩累積消退速度加快#%","explicit.stat_2954116742|45013":"配置終結之擊","explicit.stat_2954116742|1546":"配置陷入憂鬱","explicit.stat_2954116742|2397":"配置最後一博","explicit.stat_2954116742|63579":"配置氣勢","explicit.stat_2954116742|9535":"配置海盜兇殘","explicit.stat_2954116742|20414":"配置反擊","explicit.stat_2954116742|8531":"配置跳躍伏擊","explicit.stat_2954116742|6178":"配置強擊矢","explicit.stat_2954116742|12412":"配置時間專精","explicit.stat_2954116742|51707":"配置強化反應","explicit.stat_2954116742|42036":"配置側身擊中","explicit.stat_3121133045":"擊中造成的閃電傷害也會貢獻至易燃和點燃幅度","explicit.stat_2954116742|57785":"配置受訓哨戒塔","explicit.stat_2954116742|39369":"配置擊穿防禦","explicit.stat_2954116742|18505":"配置毀滅裁決","explicit.stat_1174076861":"若你近期造成暴擊，增加#%施法速度","explicit.stat_2954116742|30392":"配置救援","explicit.stat_2954116742|43711":"配置荊棘之皮","explicit.stat_2954116742|19722":"配置如履薄冰","explicit.stat_2954116742|48014":"配置毫無榮譽","explicit.stat_3200877707":"技能有#%機率不消耗榮耀","explicit.stat_2954116742|26339":"配置先祖詭計","explicit.stat_3196512240":"增加#%變動混沌詞綴的大小","explicit.stat_2954116742|60692":"配置迴盪餘焰","explicit.stat_2954116742|32951":"配置保存實力","explicit.stat_2954116742|28329":"配置壓力點","explicit.stat_1615901249":"增加#%祈願技能的最大能量","explicit.stat_3076483222|42106":"獻祭最多5 顆高階混沌石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2954116742|62185":"配置驚慌失措","explicit.stat_2954116742|40073":"配置濕透","explicit.stat_4264952559":"被征服的小型天賦也會賦予增加#%生命回復率","explicit.stat_3076483222|51981":"獻祭最多3 顆完美富豪石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2954116742|17330":"配置穿孔","explicit.stat_2954116742|37514":"配置迴旋擊","explicit.stat_2954116742|52618":"配置野獸之賜","explicit.stat_2954116742|35324":"配置燃盡","explicit.stat_2954116742|61444":"配置懸念","explicit.stat_2954116742|5802":"配置攔路搶劫","explicit.stat_3076483222|6774":"獻祭最多3 顆完美崇高石，以在完成試煉時獲得兩倍獎勵","explicit.stat_3005701891":"擊中時造成冰冷曝曬","explicit.stat_2954116742|36507":"配置惡毒療癒","explicit.stat_2954116742|61338":"配置閃電之息","explicit.stat_2954116742|4716":"配置殘像","explicit.stat_2954116742|2335":"配置時光前推","explicit.stat_448592698|193":"全部馴服的盟友技能+#等級","explicit.stat_2954116742|10681":"配置防禦姿態","explicit.stat_2954116742|17854":"配置逃逸速度","explicit.stat_2954116742|2863":"配置永恆冰凍","explicit.stat_2954116742|8957":"配置暗黑右手","explicit.stat_2954116742|55149":"配置全然混沌","explicit.stat_2954116742|14211":"配置粉碎裝置","explicit.stat_2954116742|30562":"配置內在信仰","explicit.stat_248192092":"範圍內核心天賦也會賦予 #%混沌抗性","explicit.stat_2954116742|20388":"配置再生血肉","explicit.stat_2954116742|24483":"配置直球進攻","explicit.stat_2954116742|2645":"配置碎顱者","explicit.stat_2954116742|42177":"配置無影行蹤","explicit.stat_2954116742|59303":"配置幸運兔腳","explicit.stat_2954116742|43854":"配置萬眾歸一","explicit.stat_2954116742|40687":"配置以身作則","explicit.stat_2954116742|16150":"配置鼓舞人心的盟友","explicit.stat_3076483222|8084":"獻祭最多10 顆高階崇高石，以在完成試煉時獲得兩倍獎勵","explicit.stat_2954116742|22864":"配置汙染打擊","explicit.stat_2954116742|50485":"配置區域控制","explicit.stat_2954116742|2999":"配置終極彈幕","explicit.stat_2954116742|31175":"配置惡靈之握","explicit.stat_2954116742|64240":"配置戰鬥狂熱","explicit.stat_2954116742|55193":"配置欺詐面具","explicit.stat_2954116742|53131":"配置圖克哈瑪之酒","explicit.stat_2954116742|41905":"配置掘墓者","explicit.stat_1283490138":"被征服的小型天賦也會賦予增加#%元素異常狀態門檻","explicit.stat_2954116742|19442":"配置持久攻擊","explicit.stat_2954116742|56063":"配置殘留恐懼","explicit.stat_2954116742|43139":"配置風暴破壞者","explicit.stat_2954116742|2511":"配置崩裂","explicit.stat_2954116742|39083":"配置鮮血狂襲","explicit.stat_2954116742|50673":"配置避免偏斜","explicit.stat_2954116742|32799":"配置迷人陪伴","explicit.stat_2954116742|11578":"配置擴散感電","explicit.stat_2954116742|65468":"配置連續爆炸","explicit.stat_2954116742|5257":"配置迴盪寒霜","explicit.stat_2954116742|27513":"配置物質固化","explicit.stat_2954116742|44566":"配置雷霆之杖","explicit.stat_2954116742|39347":"配置粉碎之擊","explicit.stat_2954116742|40990":"配置暴露於風暴","explicit.stat_2954116742|3921":"配置命運探尋","explicit.stat_2954116742|57388":"配置鎮壓打擊","explicit.stat_2954116742|47420":"配置消耗軍團","explicit.stat_2954116742|12611":"配置駕馭元素","explicit.stat_1314787770":"地圖頭目有+有#%機率掉落一個同等或更高階級的換界石","explicit.stat_2954116742|16816":"配置精確射擊","explicit.stat_2954116742|14934":"配置狂熱漩渦","explicit.stat_2954116742|11392":"配置熔火生命體","explicit.stat_2954116742|29762":"配置喉鳴咆哮","explicit.stat_2954116742|40270":"配置狂熱","explicit.stat_1079292660":"若你近期格擋過，增加#%能量護盾充能率","explicit.stat_2954116742|36085":"配置鋸齒刀鋒","explicit.stat_2954116742|51213":"配置虛耗","explicit.stat_2954116742|12998":"配置暖心","explicit.stat_2954116742|5594":"配置衰老詛咒","explicit.stat_2954116742|13542":"配置鬆散肌肉","explicit.stat_2954116742|31925":"配置守護神器","explicit.stat_2954116742|37244":"配置盾牌專精","explicit.stat_2954116742|47635":"配置過載","explicit.stat_2954116742|8660":"配置回響","explicit.stat_2954116742|8881":"配置嚴苛","explicit.stat_2954116742|63400":"配置元素脈輪","explicit.stat_2954116742|38537":"配置心寒","explicit.stat_2954116742|29527":"配置初次嘗試","explicit.stat_2954116742|23738":"配置滲骨瘋狂","explicit.stat_2954116742|10295":"配置過度狂熱","explicit.stat_2954116742|45244":"配置補滿","explicit.stat_2954116742|50253":"配置餘震","explicit.stat_2954116742|7338":"配置貶抑","explicit.stat_2625554454":"每10秒，獲得1種隨機非傷害型神殿增益效果，持續20秒","explicit.stat_2954116742|62887":"配置行屍走肉","explicit.stat_2954116742|28441":"配置狂亂揮擊","explicit.stat_2954116742|23939":"配置琉璃血肉","explicit.stat_2954116742|52199":"配置過度曝曬","explicit.stat_2954116742|15374":"配置心心向榮","explicit.stat_2954116742|8397":"配置賦能遺軍","explicit.stat_970480050":"被征服的小型天賦也會賦予增加#%護甲值","explicit.stat_2954116742|33099":"配置狩獵者巫符","explicit.stat_2954116742|46365":"配置巨大追隨者","explicit.stat_2954116742|4810":"配置腥紅堅毅","explicit.stat_2954116742|40325":"配置決意","explicit.stat_2954116742|7302":"配置迴盪脈衝","explicit.stat_2954116742|22811":"配置野貓","explicit.stat_2954116742|31773":"配置復行統治者","explicit.stat_2954116742|19955":"配置無盡暴雪","explicit.stat_2954116742|65016":"配置熊熊烈火","explicit.stat_2954116742|36931":"配置連續攻擊","explicit.stat_2954116742|14945":"配置人海戰術","explicit.stat_2954116742|37266":"配置滋養的盟友","explicit.stat_2954116742|42245":"配置高效銘文","explicit.stat_2954116742|5284":"配置粉碎之力","explicit.stat_2954116742|34531":"配置聖潔","explicit.stat_2954116742|56806":"配置快速阻斷","explicit.stat_2954116742|63031":"配置榮耀期盼","explicit.stat_2954116742|54031":"配置大野豬","explicit.stat_1157523820":"重擊技能有#%機率造成額外一次餘震","explicit.stat_2954116742|41033":"配置至高奉獻","explicit.stat_2954116742|48617":"配置獵手","explicit.stat_2954116742|1169":"配置緊急呼喚","explicit.stat_2954116742|8904":"配置遠迎死劫","explicit.stat_2954116742|54814":"配置草根指揮官","explicit.stat_2954116742|42813":"配置變革浪潮","explicit.stat_2954116742|44753":"配置和火合一","explicit.stat_2954116742|38342":"配置麻木","explicit.stat_2954116742|4627":"配置氣候變遷","explicit.stat_2954116742|50687":"配置奔流能量","explicit.stat_2954116742|5703":"配置迴盪雷電","explicit.stat_2954116742|8791":"配置強健的盟友","explicit.stat_2954116742|28267":"配置暴擊傷害核心","explicit.stat_2954116742|5410":"配置引導傳承","explicit.stat_2954116742|52191":"配置事件視界","explicit.stat_2954116742|58939":"配置抹殺敵人","explicit.stat_2954116742|22967":"配置警覺","explicit.stat_2954116742|3894":"配置異能之志","explicit.stat_2954116742|11774":"配置春兔","explicit.stat_2954116742|19337":"配置精準齊射","explicit.stat_2954116742|7847":"配置傳說公鹿","explicit.stat_2954116742|20251":"配置分裂地面","explicit.stat_2954116742|46499":"配置膽量","explicit.stat_2954116742|27626":"配置秘能之觸","explicit.stat_2954116742|14777":"配置雙刃之力","explicit.stat_2954116742|51394":"配置暢通無阻","explicit.stat_2954116742|8831":"配置冶鍊之意","explicit.stat_2954116742|24087":"配置永恆灌注","explicit.stat_2954116742|15083":"配置能量傳導","explicit.stat_2954116742|29372":"配置突發暴怒","explicit.stat_2954116742|15986":"配置蓄積毒素","explicit.stat_2954116742|20416":"配置毅力","explicit.stat_2954116742|51891":"配置夢醒","explicit.stat_2954116742|5332":"配置水晶化免疫","explicit.stat_2954116742|30341":"配置箭矢大師","explicit.stat_2954116742|24062":"配置不朽惡名","explicit.stat_2954116742|45612":"配置防禦反應","explicit.stat_1217651243":"裂痕擴展半徑至少為#公尺\n只要仍有存活的裂痕怪物，裂痕就會保持開啟的狀態","explicit.stat_2954116742|27950":"配置拋光之鋼","explicit.stat_2954116742|63451":"配置顱骨衝擊","explicit.stat_2954116742|51606":"配置解放行動","explicit.stat_2954116742|32976":"配置寶石愛好者","explicit.stat_2954116742|53823":"配置高聳之盾","explicit.stat_2954116742|46060":"配置貪婪","explicit.stat_3471443885":"承受來自偏斜擊中的傷害時，受到傷害的#%補償為生命","explicit.stat_2954116742|21453":"配置破裂","explicit.stat_2954116742|46024":"配置雷電符印","explicit.stat_2954116742|7341":"配置無視疼痛","explicit.stat_2954116742|27108":"配置群體癲狂","explicit.stat_2954116742|9736":"配置絕緣步伐","explicit.stat_2954116742|42302":"配置分裂射擊","explicit.stat_2954116742|35564":"配置時光倒流","explicit.stat_2954116742|45599":"配置圍城","explicit.stat_2954116742|10772":"配置嗜血的","explicit.stat_2954116742|10499":"配置靈能保護","explicit.stat_2954116742|40480":"配置和諧發電","explicit.stat_2954116742|56488":"配置斜擦偏斜","explicit.stat_2954116742|9290":"配置生鏽鐵釘","explicit.stat_2954116742|55":"配置速效毒素","explicit.stat_2954116742|26107":"配置風箏高手","explicit.stat_2954116742|64119":"配置疾速裝填","explicit.stat_2954116742|31129":"配置一生之友","explicit.stat_2954116742|52971":"配置靈魂經脈","explicit.stat_2462683918":"處於貧魔狀態時，增加#%攻擊傷害","explicit.stat_2954116742|51868":"配置熔岩魔甲","explicit.stat_2954116742|4238":"配置萬能雙手","explicit.stat_2954116742|7651":"配置一箭穿心","explicit.stat_2954116742|14383":"配置瀰漫的","explicit.stat_3987691524":"盛怒的固有損失延後1秒開始","explicit.stat_2954116742|55708":"配置閃電增幅","explicit.stat_2954116742|60764":"配置羽毛箭羽","explicit.stat_2954116742|4959":"配置厚重冰霜","explicit.stat_2954116742|20677":"配置直擊要害","explicit.stat_2954116742|40292":"配置敏捷之力","explicit.stat_2954116742|23244":"配置賞金獵人","explicit.stat_2954116742|25619":"配置飛沙入眼","explicit.stat_1559935218":"造成等同於#%傷害量的目眩累積","explicit.stat_2954116742|39881":"配置撼敵之掌","explicit.stat_2954116742|23362":"配置滑冰","explicit.stat_2954116742|48103":"配置力量震波","explicit.stat_2954116742|10612":"配置寒霜化身","explicit.stat_2954116742|24240":"配置時間操縱","explicit.stat_2954116742|21206":"配置暴烈衝擊","explicit.stat_2954116742|40213":"配置血味","explicit.stat_2954116742|42103":"配置恆久偏斜","explicit.stat_2954116742|21537":"配置激情","explicit.stat_2954116742|46197":"配置謹慎的刺客","explicit.stat_2954116742|51169":"配置靈魂綻放","explicit.stat_2954116742|4534":"配置穿射箭矢","explicit.stat_2954116742|13708":"配置彎曲武器","explicit.stat_2954116742|8273":"配置無限循環","explicit.stat_2954116742|10998":"配置強力下顎","explicit.stat_2954116742|64659":"配置持續恩惠","explicit.stat_2954116742|61112":"配置翻滾突擊","explicit.stat_2954116742|38535":"配置雷霆充能","explicit.stat_2954116742|20008":"配置釋放火焰","explicit.stat_1770833858":"受影響的地圖內包含的譫妄有#%機率生成額外獎勵","explicit.stat_2954116742|10500":"配置目眩格擋","explicit.stat_2954116742|53921":"配置堅不可摧","explicit.stat_2954116742|34473":"配置麵條化","explicit.stat_2954116742|57047":"配置博學的","explicit.stat_2954116742|65204":"配置力量滿溢","explicit.stat_2954116742|63541":"配置輕易擺脫","explicit.stat_2954116742|13457":"配置影之舞","explicit.stat_2954116742|52245":"配置遙遠幻夢者","explicit.stat_2954116742|39567":"配置獨創","explicit.stat_2954116742|35560":"配置任你指揮","explicit.stat_2954116742|4709":"配置近距離射手","explicit.stat_2954116742|34543":"配置狂暴熊","explicit.stat_2954116742|47514":"配置暈眩之擊","explicit.stat_2954116742|52392":"配置目標明確","explicit.stat_2954116742|35739":"配置粉碎審判","explicit.stat_2954116742|30132":"配置纏繞箭袋","explicit.stat_2954116742|9472":"配置投石車","explicit.stat_2954116742|60404":"配置絕佳機會","explicit.stat_2954116742|44299":"配置強化屏障","explicit.stat_2954116742|14343":"配置惡化","explicit.stat_2954116742|53566":"配置打帶跑","explicit.stat_2954116742|56265":"配置割喉者","explicit.stat_2954116742|56997":"配置激烈碰撞","explicit.stat_2954116742|6304":"配置穩住陣腳","explicit.stat_3624940721":"增加#%變動閃電詞綴的大小","explicit.stat_2954116742|50912":"配置吸收之力","explicit.stat_3984146263":"風暴之鐘會於#次額外擊中後被破壞","explicit.stat_2954116742|32655":"配置狩獵盟友","explicit.stat_2954116742|47782":"配置穩固立足","explicit.stat_3428124128":"增加#%地圖內的譫妄怪物擊殺時的獎勵進度量","explicit.stat_2954116742|53935":"配置鹹水甲殼","explicit.stat_2954116742|35809":"配置重新振作","explicit.stat_2954116742|28963":"配置韻律脈輪","explicit.stat_2135541924":"範圍內核心天賦也會賦予 對你的擊中增加#%暴擊率","explicit.stat_2954116742|261":"配置劇毒泥漿","explicit.stat_2954116742|4031":"配置破冰者","explicit.stat_2954116742|4447":"配置鎖定動機","explicit.stat_2954116742|8607":"配置拉維安加之酒","explicit.stat_2954116742|20916":"配置致盲打擊","explicit.stat_1335369947":"增加#%變動物理詞綴的大小","explicit.stat_2954116742|11366":"配置火山皮膚","explicit.stat_2954116742|48649":"配置絕緣獸皮","explicit.stat_4225700219":"範圍內核心天賦也會賦予 擊殺時有#%機率獲得易爆","explicit.stat_2306522833":"增加#%怪物移動速度","explicit.stat_1174954559":"地圖內的譫妄迷霧在消散前會額外持續#秒","explicit.stat_3841138199":"當你近期有消耗狂怒球，你造成的中毒增加#%持續時間","explicit.stat_2954116742|62609":"配置先祖同心","explicit.stat_2954116742|7668":"配置內出血","explicit.stat_2954116742|58215":"配置血咒儀式","explicit.stat_2388936716":"區域有#%機率含有1個保險箱","explicit.stat_233359425":"過去6秒內你每使用一次需求榮耀的技能，+#最大盛怒，最多5次","explicit.stat_1370804479":"除了冰凍以外，你所造成的其他元素異常狀態會反射回你身上","explicit.stat_448592698|186":"全部鮮血之捷技能+#等級","explicit.stat_2954116742|27491":"配置重裝緩衝","explicit.stat_2954116742|62963":"配置火焰行者","explicit.stat_2954116742|53853":"配置備案","explicit.stat_2954116742|33542":"配置迅捷手指","explicit.stat_2954116742|46182":"配置劇烈劑量","explicit.stat_2954116742|52257":"配置擁抱導電","explicit.stat_2535713562":"每個你擊殺的中毒敵人，恢復#%生命","explicit.stat_2954116742|58016":"配置純然天性","explicit.stat_1913583994":"增加#%怪物攻擊速度","explicit.stat_2954116742|38895":"配置水晶靈藥","explicit.stat_4098286334":"區域有#%機率含有1個精髓","explicit.stat_2954116742|19044":"配置秘能強化","explicit.stat_2954116742|41580":"配置癱瘓打擊","explicit.stat_120969026":"當你中毒時，增加#%你施加的中毒幅度","explicit.stat_2954116742|46224":"配置秘能鍊金術","explicit.stat_2488361432":"增加#%怪物施法速度","explicit.stat_2954116742|56616":"配置絕望時刻","explicit.stat_2954116742|41811":"配置粉碎之掌","explicit.stat_2954116742|25362":"配置衝擊脈輪","explicit.stat_1176947534":"減少#%不死召喚物的保留","explicit.stat_1949833742":"增加#%目眩累積","explicit.stat_2670212285":"範圍內核心天賦也會賦予 #%火焰抗性","explicit.stat_1414945937":"幻化狂舞德爾維希在暴怒結束時死亡","explicit.stat_2889807051":"近戰擊中視為暴怒擊殺\n暴怒","explicit.stat_398335579":"幻化時無法使用","explicit.stat_4007938693":"暴怒時觸發等級#的幻化狂舞德爾維希","explicit.stat_2571125745":"區域有#%機率含有1個神殿","explicit.stat_1416292992":"有#個護符欄位","explicit.stat_3574578302":"增加#%變動火焰詞綴的大小","explicit.stat_2241560081":"每25點敏捷，增加#%攻擊速度","explicit.stat_2508044078":"增加#%怪物造成的易燃幅度","explicit.stat_3998863698":"增加#%怪物的冰凍累積","explicit.stat_1984618452":"增加#%怪物的感電機率","explicit.stat_2954116742|53030":"配置焚化","explicit.stat_2224050171":"地圖內的裂痕含有#個額外的抑制之手","implicit.stat_4041853756":"在地圖內加入照耀區域\n剩餘#次使用","implicit.stat_3917489142":"增加#%找到的物品稀有度","implicit.stat_275498888":"最大品質為#%","implicit.stat_2219129443":"在地圖內加入一個裂痕\n剩餘#次使用次數","implicit.stat_3981240776":"#精魂","implicit.stat_2923486259":"#%混沌抗性","implicit.stat_3879011313":"在地圖內加入一個譫妄之鏡\n剩餘#次使用次數","implicit.stat_4220027924":"#%冰冷抗性","implicit.stat_789117908":"增加#%魔力回復率","implicit.stat_2901986750":"#%全元素抗性","implicit.stat_1671376347":"#%閃電抗性","implicit.stat_1379411836":"#點全部能力值","implicit.stat_3372524247":"#%火焰抗性","implicit.stat_328541901":"#點智慧","implicit.stat_3489782002":"#最大能量護盾","implicit.stat_4080418644":"#點力量","implicit.stat_3299347043":"#最大生命","implicit.stat_3261801346":"#點敏捷","implicit.stat_1416292992":"有#個護符欄位","implicit.stat_2891184298":"增加#%施法速度","implicit.stat_3032590688":"攻擊附加#至#物理傷害","implicit.stat_3376302538":"強化帶有頭目的地圖剩餘#次使用","implicit.stat_3325883026":"#每秒生命回復","implicit.stat_1050105434":"#最大魔力","implicit.stat_958696139":"賦予1個額外技能槽","implicit.stat_803737631":"#命中值","implicit.stat_680068163":"增加#%暈眩門檻","implicit.stat_3166002380":"在地圖內加入祭祀神壇\n剩餘#次使用","implicit.stat_548198834":"此武器增加#%近戰打擊範圍","implicit.stat_2463230181":"#%滿溢機率發射額外一枚箭矢","implicit.stat_821241191":"增加#%藥劑的生命恢復","implicit.stat_462041840":"#%的藥劑回復立即生效","implicit.stat_731781020":"藥劑每秒獲得#充能","implicit.stat_1836676211":"增加#%藥劑充能獲取","implicit.stat_809229260":"#護甲值","implicit.stat_644456512":"減少#%藥劑充能使用","implicit.stat_2222186378":"增加#%藥劑的魔力恢復","implicit.stat_2194114101":"增加#%攻擊暴擊率","implicit.stat_2369421690":"在地圖內加入一個深淵\n剩餘#次使用次數","implicit.stat_1570770415":"減少#%護符充能使用","implicit.stat_2250533757":"增加#%移動速度","implicit.stat_681332047":"增加#%攻擊速度","implicit.stat_1389754388":"增加#%護符效果持續時間","implicit.stat_3585532255":"增加#%護符充能獲取","implicit.stat_1702195217":"#%至格擋率","implicit.stat_3182714256":"允許前綴#","implicit.stat_3035440454":"在地圖內加入瓦爾烽塔\n剩餘#次使用次數","implicit.stat_718638445":"允許後綴#","implicit.stat_1573130764":"攻擊附加#至#火焰傷害","implicit.stat_1980802737":"擲彈技能發射額外一個投射物","implicit.stat_924253255":"增加#%你身上的減益效果緩速程度","implicit.stat_1782086450":"能量護盾開始充能速度加快#%","implicit.stat_1803308202":"增加#%弩箭速度","implicit.stat_2994271459":"當你被冰冷傷害擊中時使用","implicit.stat_3544800472":"增加#%元素異常狀態門檻","implicit.stat_2321178454":"有#%機率穿透一個敵人","implicit.stat_3854901951":"當你被火焰傷害擊中時使用","implicit.stat_2016937536":"當你被閃電傷害擊中時使用","implicit.stat_4010341289":"當你擊殺稀有或傳奇敵人時使用","implicit.stat_1967051901":"裝填額外1發弩箭","implicit.stat_1714888636":"在地圖內加入一個卡爾葛墓地\n剩餘#次使用次數","implicit.stat_1541903247":"透過暴擊擊殺敵人時使其爆炸，造成等同於其#%生命的物理傷害","implicit.stat_1810482573":"當你被暈眩時使用","implicit.stat_2646093132":"擊中時造成深淵耗損","implicit.stat_1691862754":"當你被冰凍時使用","implicit.stat_836936635":"每秒回復#%生命","implicit.stat_1412682799":"當你被中毒時使用","implicit.stat_1207554355":"增加#%箭矢速度","implicit.stat_1978899297":"#%最大全元素抗性","implicit.stat_3676540188":"當你開始流血時使用","implicit.stat_2778646494":"當你受到緩速效果影響時使用","implicit.stat_791928121":"增加#%暈眩累積","implicit.stat_585126960":"當你被點燃時使用","implicit.stat_2933846633":"擊中時造成目眩","implicit.stat_3699444296":"當你被感電時使用","implicit.stat_3675300253":"打擊造成擴散傷害","implicit.stat_1028592286":"有#%機率額外連鎖一次","implicit.stat_3398402065":"增加#%投射物範圍","implicit.stat_3310778564":"當你被混沌傷害擊中時使用","implicit.stat_3954735777":"攻擊有#%機率在擊中時造成中毒","implicit.stat_2797971005":"攻擊每擊中一名敵人，獲得#生命","implicit.stat_624954515":"增加#%命中值","implicit.stat_2055966527":"攻擊有#%機率造成流血","implicit.stat_239367161":"增加#%暈眩累積","implicit.stat_4219583418":"增加#%地圖內的探險事件怪物所掉落的文物數量","implicit.stat_1915989164":"區域增加#%怪物標記的數量","implicit.stat_1539368271":"增加#%地圖內的探險事件放置炸藥的距離","implicit.stat_1181501418":"#層最大盛怒","implicit.stat_535217483":"增加#%此武器的投射物速度","implicit.stat_2527686725":"增加#%你所施加之感電的幅度","implicit.stat_3663551379":"無法裝填或發射彈藥","implicit.stat_2694482655":"#%的暴擊傷害加成","implicit.stat_2251279027":"#全部腐化技能寶石","implicit.stat_1589917703":"增加#%召喚物造成的傷害","implicit.stat_4160330571":"區域含有#個額外保險箱標記","implicit.stat_1640965354":"增加#%地圖內含有的符文怪物印記的數量","implicit.stat_3289828378":"增加#%地圖內的探險事件爆炸的範圍","implicit.stat_1871805225":"遺跡有#%機率有1個額外後綴","implicit.stat_3828375170":"你造成的流血傷害加速#%","implicit.stat_3051490307":"增加#%探險爆破物的數量","implicit.stat_2991413918":"區域增加#%遺跡數量","implicit.stat_2339757871":"增加#%能量護盾充能率","implicit.stat_3362812763":"#%的護甲值也會套用至元素傷害","implicit.stat_3336230913":"#最大符文保護","implicit.stat_2763429652":"擊中時有#%機率造成癱瘓","implicit.stat_2968503605":"增加#%易燃幅度","implicit.stat_2039822488":"#%最大品質","implicit.stat_1503146834":"擊中時壓碎敵人","implicit.stat_458438597":"生命值所受的#%傷害由魔力扣除","implicit.stat_1745952865":"減少#%身上元素異常狀態時間","implicit.stat_3552135623":"抵禦偏斜擊中的#%傷害","implicit.stat_1444556985":"承受的#%傷害補償為生命","implicit.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","implicit.stat_4077843608":"有1個插槽","implicit.stat_1434716233":"戰吼強化額外1次攻擊","implicit.stat_3239978999":"發掘的保險箱有#%機率含有2倍的物品","implicit.stat_2748665614":"增加#%最大魔力","implicit.stat_3441501978":"#%火焰與閃電抗性","implicit.stat_4277795662":"#%冰冷與閃電抗性","implicit.stat_2915988346":"#%火焰與冰冷抗性","implicit.stat_4126210832":"必定擊中","implicit.stat_2590797182":"增加#%在移動時使用技能的移動速度懲罰","implicit.stat_1458343515":"此物品會被視為頭盔，自插槽中的物品獲得加成","implicit.stat_774059442":"#最大符文保護","implicit.stat_3003542304":"投射物分裂時有#%機率發射1個額外投射物","implicit.stat_4273473110":"增加#%最大符文保護","implicit.stat_3676141501":"#%最大冰冷抗性","implicit.stat_569299859":"#%最大全部抗性","implicit.stat_983749596":"增加#%最大生命","implicit.stat_2392260628":"增加#%符文保護回復率","implicit.stat_1754445556":"攻擊附加#至#閃電傷害","implicit.stat_2733960806":"此物品會被視為長靴，自插槽中的物品獲得加成","implicit.stat_1856590738":"此物品會被視為手套，自插槽中的物品獲得加成","implicit.stat_1078455967":"全部冰冷技能等級#","implicit.stat_1568848828":"你格擋時恢復#點符文保護","implicit.stat_254952842":"催化劑可使用於此物品","implicit.stat_129891052":"可骰出戒指詞綴","implicit.stat_3326854490":"每秒獲得一個維里西姆灌注","implicit.stat_3112931530":"閃電技能有#%機率額外連鎖一次","implicit.stat_2544540062":"創造裂縫的技能有#%機率創造額外一道裂縫","implicit.stat_2153364323":"#點智慧需求","implicit.stat_2103650854":"增加#%你身上的秘能波動效果","implicit.stat_3166958180":"增加#%你所施加之流血的幅度","implicit.stat_4169430079":"每一個已裝備的已汙染物品，增加#%最大生命","implicit.stat_2231156303":"增加#%閃電傷害","implicit.stat_3791899485":"增加#%點燃幅度","implicit.stat_3100523498":"每一個已裝備的已汙染物品，#%所有抗性增加","implicit.stat_3627052716":"將#%的閃電傷害轉換為冰冷傷害","implicit.stat_2920970371":"增加#%你身上的詛咒持續時間","implicit.stat_2443492284":"加快#%你造成的點燃造成傷害的速度","implicit.stat_2728425538":"技能每有50符文保護消耗，即獲得等同於#%傷害的額外閃電傷害","implicit.stat_1840985759":"攻擊增加#%範圍效果","implicit.stat_473429811":"增加#%冰凍累積","implicit.stat_2264295449":"近戰打擊範圍#公尺","implicit.stat_2910761524":"法術技能有#%機率發射額外2個投射物","implicit.stat_4004011170":"每一個已裝備的已汙染物品，增加#%混沌傷害","implicit.stat_3408607858":"符文保護恢復可以溢出最大符文保護","implicit.stat_1879206848":"增加#%完全破甲的效果","implicit.stat_2650263616":"來自藥劑的#%生命回復會套用至符文保護","implicit.stat_1459321413":"增加#%流血持續時間","implicit.stat_736967255":"增加#%混沌傷害","implicit.stat_1443060084":"減少#%敵人暈眩門檻","implicit.stat_3885405204":"弓的攻擊額外發射#支箭矢","implicit.stat_1559935218":"造成等同於#%傷害量的目眩累積","fractured.stat_3981240776":"#精魂","fractured.stat_518292764":"#%暴擊率","fractured.stat_3917489142":"增加#%找到的物品稀有度","fractured.stat_210067635":"增加#%攻擊速度 (部分)","fractured.stat_1050105434":"#最大魔力","fractured.stat_3299347043":"#最大生命","fractured.stat_1202301673":"全部投射物技能等級#","fractured.stat_1509134228":"增加#%物理傷害","fractured.stat_9187492":"全部近戰技能的等級#","fractured.stat_3336890334":"附加#至#閃電傷害","fractured.stat_4220027924":"#%冰冷抗性","fractured.stat_1671376347":"#%閃電抗性","fractured.stat_3372524247":"#%火焰抗性","fractured.stat_1940865751":"附加#至#物理傷害","fractured.stat_4015621042":"增加#%能量護盾","fractured.stat_3489782002":"#最大能量護盾","fractured.stat_328541901":"#點智慧","fractured.stat_3261801346":"#點敏捷","fractured.stat_2162097452":"全部召喚物技能等級#","fractured.stat_124131830":"全部法術技能等級#","fractured.stat_691932474":"#命中值 (部分)","fractured.stat_2891184298":"增加#%施法速度","fractured.stat_387439868":"增加#%攻擊元素傷害","fractured.stat_709508406":"附加#至#火焰傷害","fractured.stat_3032590688":"攻擊附加#至#物理傷害","fractured.stat_3325883026":"#每秒生命回復","fractured.stat_4080418644":"#點力量","fractured.stat_1754445556":"攻擊附加#至#閃電傷害","fractured.stat_2974417149":"增加#%法術傷害","fractured.stat_4052037485":"#最大能量護盾 (部分)","fractured.stat_2482852589":"增加#%最大能量護盾","fractured.stat_789117908":"增加#%魔力回復率","fractured.stat_1037193709":"附加#至#冰冷傷害","fractured.stat_2250533757":"增加#%移動速度","fractured.stat_3556824919":"增加#%暴擊傷害加成","fractured.stat_2866361420":"增加#%護甲值","fractured.stat_3033371881":"獲得等同#%閃避值的偏斜值","fractured.stat_2106365538":"增加#%閃避值","fractured.stat_587431675":"增加#%暴擊率","fractured.stat_1573130764":"攻擊附加#至#火焰傷害","fractured.stat_803737631":"#命中值","fractured.stat_2901986750":"#%全元素抗性","fractured.stat_4067062424":"攻擊附加#至#冰冷傷害","fractured.stat_1368271171":"每個被擊殺的敵人，獲得#魔力","fractured.stat_53045048":"#閃避值 (部分)","fractured.stat_1999113824":"增加#%閃避和能量護盾","fractured.stat_124859000":"增加#%閃避值 (部分)","fractured.stat_3695891184":"每個被擊殺的敵人，獲得#生命","fractured.stat_681332047":"增加#%攻擊速度","fractured.stat_1589917703":"增加#%召喚物造成的傷害","fractured.stat_1379411836":"#點全部能力值","fractured.stat_1839076647":"增加#%投射物傷害","fractured.stat_2923486259":"#%混沌抗性","fractured.stat_737908626":"增加#%法術暴擊率","fractured.stat_2653231923":"增加#%法術的魔力消耗效用","fractured.stat_1545858329":"全部閃電法術技能等級#","fractured.stat_3639275092":"增加#%能力值需求","fractured.stat_2694482655":"#%的暴擊傷害加成","fractured.stat_274716455":"增加#%法術暴擊傷害加成","fractured.stat_3759663284":"增加#%投射物速度","fractured.stat_2254480358":"全部冰冷法術技能等級#","fractured.stat_669069897":"以#%物理傷害偷取魔力","fractured.stat_1444556985":"承受的#%傷害補償為生命","fractured.stat_2194114101":"增加#%攻擊暴擊率","fractured.stat_3891355829|2":"升級範圍至大","fractured.stat_3291658075":"增加#%冰冷傷害","fractured.stat_3714003708":"增加#%攻擊傷害的暴擊傷害加成","fractured.stat_2954360902":"範圍內小型天賦也會賦予 增加#%召喚物造成的傷害","fractured.stat_915769802":"暈眩門檻#","fractured.stat_1352561456":"範圍內核心天賦也會賦予 增加#%攻擊傷害的暴擊傷害加成","fractured.stat_1854213750":"召喚物增加#%暴擊傷害加成","fractured.stat_791928121":"增加#%暈眩累積","fractured.stat_491450213":"增加#%召喚物的暴擊率","fractured.stat_472520716":"承受的#%傷害補償為魔力","fractured.stat_3141070085":"增加#%元素傷害","fractured.stat_2557965901":"以#%物理攻擊傷害偷取生命","fractured.stat_4234573345":"增加#%範圍內核心天賦的效果","fractured.stat_1347539079":"#%滿溢機率發射一發額外投射物","fractured.stat_3891355829|1":"升級範圍至中","fractured.stat_3091578504":"召喚物增加#%攻擊和施法速度","fractured.stat_2748665614":"增加#%最大魔力","fractured.stat_1263695895":"增加#%照亮範圍","fractured.stat_55876295":"以#%物理傷害偷取生命","fractured.stat_1782086450":"能量護盾開始充能速度加快#%","fractured.stat_3003542304":"投射物分裂時有#%機率發射1個額外投射物","fractured.stat_1137305356":"範圍內小型天賦也會賦予 增加#%法術傷害","fractured.stat_736967255":"增加#%混沌傷害","fractured.stat_821021828":"每擊中一名敵人，獲得#生命","fractured.stat_2231156303":"增加#%閃電傷害","fractured.stat_707457662":"以#%物理攻擊傷害偷取魔力","fractured.stat_2505884597":"獲得等同於傷害#%的額外冰冷傷害","fractured.stat_983749596":"增加#%最大生命","fractured.stat_2451402625":"增加#%護甲值和閃避","fractured.stat_748522257":"增加#%暈眩持續時間","fractured.stat_712554801":"增加#%你的印記技能效果","fractured.stat_2442527254":"範圍內小型天賦也會賦予 增加#%冰冷傷害","fractured.stat_3321629045":"增加#%護甲值和能量護盾","fractured.stat_624954515":"增加#%命中值","fractured.stat_3035140377":"全部攻擊技能等級#","fractured.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","fractured.stat_2466785537":"範圍內核心天賦也會賦予 增加#%法術暴擊傷害加成","fractured.stat_2353576063":"增加#%詛咒幅度","fractured.stat_2359002191":"範圍內核心天賦也會賦予 增加#%暴擊傷害加成","fractured.stat_4081947835":"投射物有#%機率從地形額外連鎖一次","fractured.stat_3278136794":"獲得等同於傷害#%的額外閃電傷害","fractured.stat_1303248024":"增加#%你所施加之異常狀態的幅度","fractured.stat_770672621":"召喚物增加#%最大生命","fractured.stat_3484657501":"#護甲值 (部分)","fractured.stat_2339757871":"增加#%能量護盾充能率","fractured.stat_99927264":"減少#%你身上的感電持續時間","fractured.stat_2843214518":"增加#%攻擊傷害","fractured.stat_3962278098":"增加#%火焰傷害","fractured.stat_2487305362":"增加#%你所施加之中毒的幅度","fractured.stat_2103650854":"增加#%你身上的秘能波動效果","fractured.stat_1022759479":"範圍內核心天賦也會賦予 增加#%施法速度","fractured.stat_416040624":"獲得等同於最大能量護盾#%的額外暈眩門檻","fractured.stat_1494950893":"範圍內小型天賦也會賦予 增加#%盟友造成的傷害","fractured.stat_3106718406":"範圍內核心天賦也會賦予 召喚物增加#%攻擊和施法速度","fractured.stat_3015669065":"獲得等同於傷害#%的額外火焰傷害","fractured.stat_3759735052":"弓增加#%攻擊速度","fractured.stat_3377888098":"增加#%技能效果持續時間","fractured.stat_1896066427":"範圍內小型天賦也會賦予 傷害穿透#%冰冷抗性","fractured.stat_1166140625":"範圍內核心天賦也會賦予 增加#%你所施加之感電的幅度","fractured.stat_3885405204":"弓的攻擊額外發射#支箭矢","fractured.stat_3865605585":"範圍內核心天賦也會賦予 增加#%攻擊暴擊率","fractured.stat_924253255":"增加#%你身上的減益效果緩速程度","fractured.stat_1177404658":"增加#%全域護甲、閃避、和能量護盾","fractured.stat_2077117738":"範圍內核心天賦也會賦予 增加#%暴擊率","fractured.stat_4188894176":"持弓類武器時增加#%傷害","fractured.stat_3222402650":"範圍內小型天賦也會賦予 增加#%元素傷害","fractured.stat_1423639565":"召喚物#%全部元素抗性","fractured.stat_2039822488":"#%最大品質","fractured.stat_3417711605":"傷害穿透#%冰冷抗性","fractured.stat_3362812763":"#%的護甲值也會套用至元素傷害","fractured.stat_3984865854":"增加#%精魂","fractured.stat_1062208444":"增加#%護甲值 (部分)","fractured.stat_335885735":"帶有深淵領主印記","fractured.stat_1241625305":"增加#%弓技能的傷害","fractured.stat_1266413530":"範圍內核心天賦也會賦予 增加#%長矛攻擊速度","fractured.stat_2107703111":"範圍內小型天賦也會賦予 奉獻增加#%最大生命","fractured.stat_4236566306":"增加#%主要技能獲得能量","fractured.stat_455816363":"範圍內小型天賦也會賦予 增加#%投射物傷害","fractured.stat_2704905000":"範圍內核心天賦也會賦予 增加#%法術暴擊率","fractured.stat_3665922113":"範圍內小型天賦也會賦予 增加#%最大能量護盾","fractured.stat_2456523742":"增加#%使用長矛時暴擊傷害加成","fractured.stat_1994296038":"範圍內小型天賦也會賦予 增加#%閃避值","fractured.stat_3419203492":"範圍內核心天賦也會賦予 增加#%來自已裝備法器的能量護盾","fractured.stat_1238227257":"你身上的減益效果加快#%失效","fractured.stat_101878827":"增加#%存在範圍的範圍效果","fractured.stat_2463230181":"#%滿溢機率發射額外一枚箭矢","fractured.stat_591105508":"全部火焰法術技能等級#","fractured.stat_234296660":"增加#%盟友造成的傷害","fractured.stat_818778753":"傷害穿透#%閃電抗性","fractured.stat_3641543553":"範圍內核心天賦也會賦予 弓增加#%攻擊速度","fractured.stat_2518900926":"植物技能增加#%傷害","fractured.stat_715957346":"範圍內核心天賦也會賦予 增加#%十字弓攻擊速度","fractured.stat_1805182458":"增加#%盟友的最大生命","fractured.stat_4045894391":"增加#%細杖傷害","fractured.stat_3028809864":"如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","fractured.stat_1416406066":"增加#%精魂","fractured.stat_3669820740":"範圍內核心天賦也會賦予 承受的#%傷害補償為生命","fractured.stat_1158842087":"獲得等同於#%元素傷害的額外冰冷傷害","fractured.stat_4092130601":"範圍內核心天賦也會賦予 增加#%你以暴擊施加之傷害型異常狀態的幅度","fractured.stat_2768899959":"範圍內小型天賦也會賦予 增加#%閃電傷害","fractured.stat_517664839":"範圍內小型天賦也會賦予 增加#%十字弓傷害","fractured.stat_1714971114":"增加#%印記技能的施法速度","fractured.stat_1007380041":"範圍內小型天賦也會賦予 增加#%招架傷害","fractured.stat_2594634307":"印記技能增加#%技能效果持續時間","fractured.stat_266564538":"範圍內小型天賦也會賦予 變形期間增加#%傷害","fractured.stat_4032352472":"範圍內核心天賦也會賦予 增加#%存在範圍的範圍效果","fractured.stat_3067892458":"觸發法術增加#%造成的法術傷害","fractured.stat_2822644689":"範圍內核心天賦也會賦予 增加#%攻擊速度","fractured.stat_2144192055":"#閃避值","fractured.stat_1874553720":"減少#%你身上的冰緩持續時間","fractured.stat_3409275777":"範圍內小型天賦也會賦予 增加#%元素異常狀態門檻","fractured.stat_440490623":"增加#%你以暴擊施加之傷害型異常狀態的幅度","fractured.stat_1039268420":"範圍內小型天賦也會賦予 增加#%感電機率","fractured.stat_3192728503":"增加#%十字弓裝填速度","fractured.stat_3668351662":"增加#%感電持續時間","fractured.stat_1165163804":"增加#%長矛攻擊速度","fractured.stat_849987426":"處於你存在範圍中的友方造成#至#額外攻擊火焰傷害","fractured.stat_1004011302":"增加#%冷卻時間恢復率","fractured.stat_525523040":"範圍內核心天賦也會賦予 擊殺時恢復#%魔力","fractured.stat_2321178454":"有#%機率穿透一個敵人","fractured.stat_4180952808":"範圍內核心天賦也會賦予 增加#%從已裝備箭袋獲得的加成","fractured.stat_1574590649":"處於你存在範圍中的友方造成#至#額外攻擊物理傷害","fractured.stat_1321104829":"範圍內核心天賦也會賦予 增加#%你所施加之異常狀態的幅度","fractured.stat_2081918629":"增加#%鑲嵌的物品效果","fractured.stat_1604736568":"擊殺時恢復#%魔力（珠寶）","fractured.stat_4010677958":"處於你存在範圍中的友方每秒回復#生命","fractured.stat_1285594161":"範圍內小型天賦也會賦予 使用弓類武器時增加#%命中值","fractured.stat_1060572482":"增加#%範圍內小型天賦的效果","fractured.stat_293638271":"增加#%感電機率","fractured.stat_2942439603":"技能有#%的機率不會移除能量球，但依然會視為將其消耗","fractured.stat_427684353":"增加#%十字弓傷害","fractured.stat_1389754388":"增加#%護符效果持續時間","fractured.stat_986397080":"減少#%你身上的點燃持續時間","fractured.stat_945774314":"範圍內小型天賦也會賦予 持弓類武器時增加#%傷害","fractured.stat_1104825894":"詛咒啟動速度加快#%","fractured.stat_1773308808":"範圍內小型天賦也會賦予 增加#%藥劑效果持續時間","fractured.stat_3824372849":"增加#%詛咒持續時間","fractured.stat_795138349":"擊中時有#%機率造成中毒","fractured.stat_473917671":"範圍內小型天賦也會賦予 觸發法術增加#%造成的法術傷害","fractured.stat_169946467":"使用弓類武器時增加#%命中值","fractured.stat_1310194496":"增加#%全域物理傷害","fractured.stat_2638756573":"範圍內小型天賦也會賦予 增加#%盟友的最大生命","fractured.stat_1829102168":"增加#%敵人身上的傷害型異常狀態持續時間","fractured.stat_1594812856":"增加#%戰吼傷害","fractured.stat_3859848445":"範圍內核心天賦也會賦予 增加#%詛咒範圍效果","fractured.stat_3065378291":"範圍內小型天賦也會賦予 增加#%捷光環技能造成的傷害","fractured.stat_1250712710":"處於你存在範圍中的友方增加#%暴擊率","fractured.stat_3174700878":"增加#%來自已裝備法器的能量護盾","fractured.stat_3791899485":"增加#%點燃幅度","fractured.stat_2023107756":"擊殺時恢復#%生命","fractured.stat_2696027455":"增加#%長矛傷害","fractured.stat_394473632":"範圍內小型天賦也會賦予 增加#%易燃幅度","fractured.stat_2440073079":"變形期間增加#%傷害","fractured.stat_3391917254":"範圍內核心天賦也會賦予 增加#%範圍效果","fractured.stat_3579898587":"範圍內核心天賦也會賦予 你變形期間，增加#%技能速度","fractured.stat_2881298780":"#至#點物理荊棘傷害","fractured.stat_627767961":"當你有一個作用中的護符，增加#%傷害","fractured.stat_473429811":"增加#%冰凍累積","fractured.stat_3088348485":"範圍內小型天賦也會賦予 增加#%護符效果持續時間","fractured.stat_1087108135":"範圍內小型天賦也會賦予 增加#%詛咒持續時間","fractured.stat_2523933828":"增加#%來自裝備盾牌的護甲、閃避與能量護盾","fractured.stat_2272980012":"範圍內核心天賦也會賦予 增加#%敵人身上的傷害型異常狀態持續時間","fractured.stat_1692879867":"增加#%你身上的流血持續時間","fractured.stat_3394832998":"範圍內核心天賦也會賦予 能量護盾開始充能速度加快#%","fractured.stat_3523867985":"增加#%護甲值、閃避和能量護盾","fractured.stat_3850614073":"#%處於你存在範圍中的友方全元素抗性","fractured.stat_1777421941":"範圍內核心天賦也會賦予 增加#%投射物速度","fractured.stat_980177976":"範圍內小型天賦也會賦予 增加#%藥劑的生命恢復","fractured.stat_1485480327":"增加#%召喚物禁錮累積","fractured.stat_821948283":"範圍內小型天賦也會賦予 增加#%細杖傷害","fractured.stat_3811191316":"增加#%召喚物的範圍效果","fractured.stat_3256879910":"範圍內小型天賦也會賦予 增加#%魔力回復率","fractured.stat_3774951878":"範圍內小型天賦也會賦予 增加#%藥劑的魔力恢復","fractured.stat_3225608889":"範圍內小型天賦也會賦予 召喚物#%全部元素抗性","fractured.stat_1426522529":"範圍內小型天賦也會賦予 增加#%攻擊傷害","fractured.stat_593241812":"範圍內核心天賦也會賦予 召喚物增加#%暴擊傷害加成","fractured.stat_2839066308":"增加#%魔力偷取量","fractured.stat_3482326075":"痕跡可從#%更遠距離撿拾","fractured.stat_1316278494":"增加#%戰吼速度","fractured.stat_3787460122":"奉獻增加#%最大生命","fractured.stat_1600707273":"全部物理法術技能等級#","fractured.stat_3891355829|3":"將範圍升級至非常大","fractured.stat_1590846356":"範圍內小型天賦也會賦予 植物技能增加#%傷害","fractured.stat_153777645":"增加#%詛咒範圍效果","fractured.stat_3283482523":"增加#%細杖攻擊速度","fractured.stat_1697951953":"增加#%危險的傷害","fractured.stat_2704225257":"#精魂","fractured.stat_462424929":"範圍內核心天賦也會賦予 增加#%你所施加之中毒的幅度","fractured.stat_3851254963":"增加#%圖騰傷害","fractured.stat_1087531620":"範圍內核心天賦也會賦予 增加#%冰凍累積","fractured.stat_4147897060":"增加#%格擋機率","fractured.stat_1852872083":"擊中對稀有和傳奇增加#%傷害","fractured.stat_3429148113":"範圍內核心天賦也會賦予 增加#%來自裝備盾牌的護甲、閃避與能量護盾","fractured.stat_2968503605":"增加#%易燃幅度","fractured.stat_363924732":"增加#%變動速度詞綴的大小","fractured.stat_2770044702":"範圍內核心天賦也會賦予 增加#%詛咒幅度","fractured.stat_1135928777":"增加#%十字弓攻擊速度","fractured.stat_2475221757":"增加#%後綴效果","fractured.stat_127081978":"範圍內核心天賦也會賦予 增加#%細杖的冰凍累積","fractured.stat_4009879772":"增加#%生命藥劑充能獲取","fractured.stat_2480498143":"#%技能魔力消耗轉換為生命消耗","fractured.stat_2954116742|56453":"配置殺手本能","fractured.stat_2809428780":"範圍內小型天賦也會賦予 增加#%長矛傷害","fractured.stat_3676141501":"#%最大冰冷抗性","fractured.stat_656461285":"增加#%智慧","fractured.stat_61644361":"範圍內核心天賦也會賦予 增加#%敵人身上的冰緩持續時間","fractured.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","fractured.stat_918325986":"你變形期間，增加#%技能速度","fractured.stat_3398301358":"獲得等同於最大能量護盾#%的額外異常狀態門檻","fractured.stat_2527686725":"增加#%你所施加之感電的幅度","fractured.stat_1653682082":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外暈眩門檻","fractured.stat_1569159338":"增加#%招架傷害","fractured.stat_654207792":"範圍內小型天賦也會賦予 若你近期未遭暈眩，增加#%暈眩門檻","fractured.stat_1002362373":"增加#%近戰傷害","fractured.stat_686254215":"增加#%圖騰生命","fractured.stat_3485067555":"增加#%敵人身上的冰緩持續時間","fractured.stat_3173882956":"範圍內核心天賦也會賦予 傷害型異常狀態造成傷害加速#%","fractured.stat_147764878":"範圍內小型天賦也會賦予 擊中對稀有和傳奇增加#%傷害","fractured.stat_2202308025":"範圍內小型天賦也會賦予 增加#%印記技能的施法速度","fractured.stat_4162678661":"範圍內小型天賦也會賦予 印記技能增加#%技能效果持續時間","fractured.stat_2639966148":"召喚物的復甦速度加快#%","fractured.stat_2256120736":"範圍內核心天賦也會賦予 你身上的減益效果加快#%失效","fractured.stat_3146310524":"擊中時造成目眩","fractured.stat_253641217":"範圍內核心天賦也會賦予 增加#%點燃幅度","fractured.stat_2840989393":"範圍內小型天賦也會賦予 擊中時有#%機率造成中毒","fractured.stat_3596695232":"如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","fractured.stat_3742865955":"增加#%召喚物的號令技能造成的傷害","fractured.stat_3513818125":"範圍內小型天賦也會賦予 增加#%感電持續時間","fractured.stat_1145481685":"範圍內小型天賦也會賦予 增加#%圖騰設置速度","fractured.stat_2011656677":"增加#%中毒持續時間","fractured.stat_315791320":"光環技能增加#%幅度","fractured.stat_1879206848":"增加#%完全破甲的效果","fractured.stat_21071013":"增加#%捷光環技能造成的傷害","fractured.stat_3628935286":"範圍內核心天賦也會賦予 增加#%召喚物的暴擊率","fractured.stat_3249412463":"召喚物的打擊擁有近戰擴散","fractured.stat_2912416697":"範圍內核心天賦也會賦予 增加#%致盲效果","fractured.stat_2954116742|56776":"配置熟透","fractured.stat_138421180":"範圍內核心天賦也會賦予 增加#%使用長矛時暴擊傷害加成","fractured.stat_565784293":"增加#%擊退距離","fractured.stat_1772247089":"增加#%造成異常狀態的機率","fractured.stat_2849546516":"範圍內核心天賦也會賦予 增加#%主要技能獲得能量","fractured.stat_139889694":"範圍內小型天賦也會賦予 增加#%火焰傷害","fractured.stat_2954116742|5663":"配置耐力","fractured.stat_1852184471":"範圍內小型天賦也會賦予 增加#%錘傷害","fractured.stat_3395186672":"範圍內小型天賦也會賦予 增加#%強化攻擊造成的傷害","fractured.stat_809229260":"#護甲值","fractured.stat_280731498":"增加#%範圍效果","fractured.stat_3752589831":"範圍內小型天賦也會賦予 當你有一個作用中的護符，增加#%傷害","fractured.stat_3166958180":"增加#%你所施加之流血的幅度","fractured.stat_1443502073":"增加#%前綴效果","fractured.stat_1200678966":"增加#%從已裝備箭袋獲得的加成","fractured.stat_2108821127":"範圍內小型天賦也會賦予 增加#%圖騰傷害","fractured.stat_458438597":"生命值所受的#%傷害由魔力扣除","fractured.stat_4258720395":"範圍內核心天賦也會賦予 投射物分裂時有#%機率發射1個額外投射物","fractured.stat_538241406":"傷害型異常狀態造成傷害加速#%","fractured.stat_3292710273":"遭敵人擊中時，獲得#層盛怒","fractured.stat_2112395885":"增加#%生命偷取量","fractured.stat_2222186378":"增加#%藥劑的魔力恢復","fractured.stat_258119672":"閃避翻滾距離#公尺","fractured.stat_1062710370":"增加#%敵人身上的點燃、感電和冰緩持續時間","fractured.stat_1972391381":"增加#%變動抗性詞綴的大小","fractured.stat_288364275":"範圍內小型天賦也會賦予 如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","fractured.stat_3856744003":"範圍內核心天賦也會賦予 增加#%十字弓裝填速度","fractured.stat_821241191":"增加#%藥劑的生命恢復","fractured.stat_1181419800":"增加#%錘傷害","fractured.stat_1459321413":"增加#%流血持續時間","fractured.stat_2797971005":"攻擊每擊中一名敵人，獲得#生命","fractured.stat_3401186585":"增加#%受招架減益效果持續時間","fractured.stat_2709367754":"近戰擊中時，獲得#層盛怒","fractured.stat_2392824305":"範圍內核心天賦也會賦予 使用錘時，增加#%暈眩累積","fractured.stat_1691403182":"增加#%召喚物的冷卻時間恢復率","fractured.stat_2074866941":"增加#%曝曬效果","fractured.stat_2160282525":"減少#%你身上的冰凍持續時間","fractured.stat_4273473110":"增加#%最大符文保護","fractured.stat_1432756708":"範圍內小型天賦也會賦予 傷害穿透#%火焰抗性","fractured.stat_3544800472":"增加#%元素異常狀態門檻","fractured.stat_2954116742|28975":"配置純粹電能","fractured.stat_4142814612":"範圍內小型天賦也會賦予 鬥旗技能增加#%範圍效果","fractured.stat_830161081":"增加#%符文保護","fractured.stat_1836676211":"增加#%藥劑充能獲取","fractured.stat_1998951374":"處於你存在範圍中的友方增加#%攻擊速度","fractured.stat_4226189338":"全部混沌法術技能等級#","fractured.stat_2347036682":"處於你存在範圍中的友方造成#至#額外攻擊冰冷傷害","fractured.stat_2709646369":"範圍內核心天賦也會賦予 生命值所受的#%傷害由魔力扣除","fractured.stat_844449513":"範圍內核心天賦也會賦予 增加#%移動速度","fractured.stat_3393628375":"#%冰冷和混沌抗性","fractured.stat_2726713579":"範圍內核心天賦也會賦予 擊殺時恢復#%生命","fractured.stat_758893621":"獲得等同於#%物理傷害的額外冰冷傷害","fractured.stat_2421151933":"範圍內小型天賦也會賦予 如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","fractured.stat_2907381231":"範圍內核心天賦也會賦予 鬥旗技能增加#%生成的榮耀","fractured.stat_3473929743":"增加#%釘身累積","fractured.stat_2954116742|3215":"配置融合","fractured.stat_3107707789":"衝刺時增加#%移動速度","fractured.stat_1967040409":"法術技能增加#%範圍效果","fractured.stat_2056107438":"範圍內核心天賦也會賦予 增加#%戰吼冷卻時間恢復率","fractured.stat_318953428":"攻擊擊中有#%機率致盲敵人","fractured.stat_3771516363":"額外#%物理傷害減免","fractured.stat_2768835289":"增加#%法術物理傷害","fractured.stat_255840549":"範圍內小型天賦也會賦予 增加#%危險的傷害","fractured.stat_3700202631":"範圍內小型天賦也會賦予 增加#%魔力偷取量","fractured.stat_1309799717":"範圍內小型天賦也會賦予 增加#%混沌傷害","fractured.stat_1495814176":"範圍內核心天賦也會賦予 招架期間增加#%暈眩門檻","fractured.stat_1011760251":"#%最大閃電抗性","fractured.stat_4258000627":"範圍內小型天賦也會賦予 擊中時造成目眩","fractured.stat_3399401168":"火焰法術暴擊機率#%","fractured.stat_3386297724":"範圍內核心天賦也會賦予 #%技能魔力消耗轉換為生命消耗","fractured.stat_2118708619":"若你近期消耗過屍體，增加#%傷害","fractured.stat_680068163":"增加#%暈眩門檻","fractured.stat_3741323227":"增加#%藥劑效果持續時間","fractured.stat_872504239":"使用錘時，增加#%暈眩累積","fractured.stat_4019237939":"獲得等同於傷害#%的額外物理傷害","fractured.stat_1800303440":"範圍內核心天賦也會賦予 有#%機率穿透一個敵人","fractured.stat_1756380435":"範圍內小型天賦也會賦予 召喚物#%混沌抗性","fractured.stat_3113764475":"範圍內核心天賦也會賦予 增加#%技能效果持續時間","fractured.stat_2854751904":"處於你存在範圍中的友方造成#至#額外攻擊閃電傷害","fractured.stat_1980802737":"擲彈技能發射額外一個投射物","fractured.stat_2954116742|14777":"配置雙刃之力","fractured.stat_1405298142":"若你近期未遭暈眩，增加#%暈眩門檻","fractured.stat_953593695":"增加#%召喚物所施加之傷害型異常狀態的幅度","fractured.stat_830345042":"範圍內小型天賦也會賦予 增加#%冰凍門檻","fractured.stat_289128254":"處於你存在範圍中的友方增加#%施法速度","fractured.stat_391602279":"範圍內核心天賦也會賦予 增加#%你所施加之流血的幅度","fractured.stat_4129825612":"承受#%的擊中物理傷害視為混沌傷害","fractured.stat_1552666713":"範圍內小型天賦也會賦予 增加#%能量護盾充能率","fractured.stat_195270549":"召喚物破壞的護甲值等同於所造成物理傷害的#%","fractured.stat_2954116742|56265":"配置割喉者","fractured.stat_2567751411":"戰吼技能增加#%範圍效果","fractured.stat_2320654813":"範圍內核心天賦也會賦予 增加#%護符充能獲取","fractured.stat_533892981":"範圍內小型天賦也會賦予 增加#%命中值","fractured.stat_44972811":"增加#%生命回復率","fractured.stat_378817135":"#%火焰和混沌抗性","fractured.stat_2954116742|47514":"配置暈眩之擊","fractured.stat_2374711847":"範圍內核心天賦也會賦予 奉獻技能增加#%持續時間","fractured.stat_3837707023":"召喚物#%混沌抗性","fractured.stat_3171212276":"範圍內核心天賦也會賦予 增加#%魔力藥劑充能獲取","fractured.stat_1570770415":"減少#%護符充能使用","fractured.stat_868556494":"範圍內小型天賦也會賦予 傷害穿透#%閃電抗性","fractured.stat_3301100256":"增加#%你身上的中毒持續時間","fractured.stat_3780644166":"增加#%冰凍門檻","fractured.stat_2690740379":"範圍內小型天賦也會賦予 鬥旗技能增加#%持續時間","fractured.stat_2610562860":"範圍內小型天賦也會賦予 攻擊擊中有#%機率致盲敵人","fractured.stat_3936121440":"範圍內核心天賦也會賦予 增加#%凋零幅度","fractured.stat_1869147066":"鬥旗技能增加#%生成的榮耀","fractured.stat_4095671657":"#%最大火焰抗性","fractured.stat_1697447343":"增加#%細杖的冰凍累積","fractured.stat_2957407601":"奉獻技能增加#%持續時間","fractured.stat_30438393":"範圍內小型天賦也會賦予 召喚物有#%額外物理傷害減免","fractured.stat_2954116742|52618":"配置野獸之賜","fractured.stat_179541474":"範圍內核心天賦也會賦予 增加#%你的印記技能效果","fractured.stat_2976476845":"範圍內核心天賦也會賦予 增加#%擊退距離","fractured.stat_1881230714":"以此武器擊中且為最後一擊時，有#%機率獲得猛攻","fractured.stat_2954116742|30132":"配置纏繞箭袋","fractured.stat_1944020877":"範圍內核心天賦也會賦予 增加#%釘身累積","fractured.stat_2174054121":"擊中時有#%機率造成流血","fractured.stat_2954116742|34543":"配置狂暴熊","fractured.stat_51994685":"增加#%藥劑生命恢復率","fractured.stat_2066964205":"範圍內核心天賦也會賦予 增加#%藥劑充能獲取","fractured.stat_3374165039":"增加#%圖騰設置速度","fractured.stat_1181501418":"#層最大盛怒","fractured.stat_1412217137":"增加#%藥劑魔力恢復率","fractured.stat_221701169":"範圍內核心天賦也會賦予 增加#%中毒持續時間","fractured.stat_1967051901":"裝填額外1發弩箭","fractured.stat_4139681126":"增加#%敏捷","fractured.stat_2149603090":"範圍內核心天賦也會賦予 增加#%冷卻時間恢復率","fractured.stat_1323216174":"範圍內核心天賦也會賦予 增加#%敵人身上的點燃、感電和冰緩持續時間","fractured.stat_3465022881":"#%閃電和混沌抗性","fractured.stat_412709880":"範圍內核心天賦也會賦予 增加#%造成異常狀態的機率","fractured.stat_4089835882":"範圍內小型天賦也會賦予 增加#%護甲值破壞","fractured.stat_2954116742|26107":"配置風箏高手","fractured.stat_2840930496":"每當你使用號令技能時，有#%滿溢機率獲得一層傀儡大師","fractured.stat_3119612865":"召喚物有#%額外物理傷害減免","fractured.stat_548070846":"增加#%你身上的異常狀態持續時間","fractured.stat_2334956771":"範圍內核心天賦也會賦予 投射物有#%機率從地形額外連鎖一次","fractured.stat_2580617872":"範圍內核心天賦也會賦予 增加#%你身上的減益效果緩速程度","fractured.stat_1301765461":"#%最大混沌抗性","fractured.stat_1315743832":"增加#%荊棘傷害","fractured.stat_2954116742|44299":"配置強化屏障","fractured.stat_3858398337":"範圍內小型天賦也會賦予 增加#%護甲值","fractured.stat_3196512240":"增加#%變動混沌詞綴的大小","fractured.stat_2954116742|13457":"配置影之舞","fractured.stat_644456512":"減少#%藥劑充能使用","fractured.stat_693237939":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外異常狀態門檻","fractured.stat_4173554949":"範圍內核心天賦也會賦予 增加#%暈眩累積","fractured.stat_942519401":"範圍內核心天賦也會賦予 增加#%生命藥劑充能獲取","fractured.stat_3666476747":"範圍內小型天賦也會賦予 增加#%生命偷取量","fractured.stat_429143663":"鬥旗技能增加#%範圍效果","fractured.stat_734614379":"增加#%力量","fractured.stat_2954116742|11366":"配置火山皮膚","fractured.stat_111835965":"範圍內核心天賦也會賦予 增加#%細杖攻擊速度","fractured.stat_3585532255":"增加#%護符充能獲取","fractured.stat_3057012405":"處於你存在範圍中的友方增加#%暴擊傷害加成","fractured.stat_2954116742|58016":"配置純然天性","fractured.stat_4101445926":"增加#%魔力消耗效用","fractured.stat_174664100":"增加#%召喚物移動速度","fractured.stat_1602294220":"範圍內小型天賦也會賦予 增加#%戰吼速度","crafted.stat_1671376347":"#%閃電抗性","crafted.stat_4220027924":"#%冰冷抗性","crafted.stat_3917489142":"增加#%找到的物品稀有度","crafted.stat_3372524247":"#%火焰抗性","crafted.stat_3035140377":"全部攻擊技能等級#","crafted.stat_210067635":"增加#%攻擊速度 (部分)","crafted.stat_1940865751":"附加#至#物理傷害","crafted.stat_518292764":"#%暴擊率","crafted.stat_1177404658":"增加#%全域護甲、閃避、和能量護盾","crafted.stat_2923486259":"#%混沌抗性","crafted.stat_124131830":"全部法術技能等級#","crafted.stat_2482852589":"增加#%最大能量護盾","crafted.stat_4015621042":"增加#%能量護盾","crafted.stat_2748665614":"增加#%最大魔力","crafted.stat_2039822488":"#%最大品質","crafted.stat_3981240776":"#精魂","crafted.stat_2081918629":"增加#%鑲嵌的物品效果","crafted.stat_2891184298":"增加#%施法速度","crafted.stat_3249412463":"召喚物的打擊擁有近戰擴散","crafted.stat_1050105434":"#最大魔力","crafted.stat_3299347043":"#最大生命","crafted.stat_2250533757":"增加#%移動速度","crafted.stat_3556824919":"增加#%暴擊傷害加成","crafted.stat_681332047":"增加#%攻擊速度","crafted.stat_124859000":"增加#%閃避值 (部分)","crafted.stat_1999113824":"增加#%閃避和能量護盾","crafted.stat_3336890334":"附加#至#閃電傷害","crafted.stat_737908626":"增加#%法術暴擊率","crafted.stat_2475221757":"增加#%後綴效果","crafted.stat_1881230714":"以此武器擊中且為最後一擊時，有#%機率獲得猛攻","crafted.stat_1158842087":"獲得等同於#%元素傷害的額外冰冷傷害","crafted.stat_2974417149":"增加#%法術傷害","crafted.stat_2194114101":"增加#%攻擊暴擊率","crafted.stat_2101383955":"傷害穿透#%元素抗性","crafted.stat_3141070085":"增加#%元素傷害","crafted.stat_4101445926":"增加#%魔力消耗效用","crafted.stat_709508406":"附加#至#火焰傷害","crafted.stat_1972391381":"增加#%變動抗性詞綴的大小","crafted.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","crafted.stat_4019237939":"獲得等同於傷害#%的額外物理傷害","crafted.stat_1037193709":"附加#至#冰冷傷害","crafted.stat_3182714256":"允許前綴#","crafted.stat_3714003708":"增加#%攻擊傷害的暴擊傷害加成","crafted.stat_718638445":"允許後綴#","crafted.stat_274716455":"增加#%法術暴擊傷害加成","crafted.stat_3336230913":"#最大符文保護","crafted.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","crafted.stat_3891355829|3":"將範圍升級至非常大","crafted.stat_1058934731":"暫時召喚物技能具有 # 召出召喚物上限","crafted.stat_758893621":"獲得等同於#%物理傷害的額外冰冷傷害","crafted.stat_1443502073":"增加#%前綴效果","crafted.stat_830161081":"增加#%符文保護","crafted.stat_2106365538":"增加#%閃避值","crafted.stat_803737631":"#命中值","crafted.stat_3278136794":"獲得等同於傷害#%的額外閃電傷害","crafted.stat_328541901":"#點智慧","crafted.stat_2840930496":"每當你使用號令技能時，有#%滿溢機率獲得一層傀儡大師","crafted.stat_3261801346":"#點敏捷","crafted.stat_1604736568":"擊殺時恢復#%魔力（珠寶）","crafted.stat_4215035940":"物品受腐化時，獲得兩個附魔","crafted.stat_1062208444":"增加#%護甲值 (部分)","crafted.stat_1805633363":"召喚物技能增加#%保留效用","crafted.stat_924253255":"增加#%你身上的減益效果緩速程度","crafted.stat_335885735":"帶有深淵領主印記","crafted.stat_3291658075":"增加#%冰冷傷害","crafted.stat_1840985759":"攻擊增加#%範圍效果","crafted.stat_1691403182":"增加#%召喚物的冷卻時間恢復率","crafted.stat_2843214518":"增加#%攻擊傷害","crafted.stat_2505884597":"獲得等同於傷害#%的額外冰冷傷害","crafted.stat_1310194496":"增加#%全域物理傷害","crafted.stat_325171970":"當擁有失去的符文保護時增加#%攻擊速度","crafted.stat_4139681126":"增加#%敏捷","crafted.stat_4080418644":"#點力量","crafted.stat_3377888098":"增加#%技能效果持續時間","crafted.stat_2231156303":"增加#%閃電傷害","crafted.stat_554145967":"使用護符時恢復#點符文保護","crafted.stat_2158617060":"增加#%統治者持續時間","crafted.stat_101878827":"增加#%存在範圍的範圍效果","crafted.stat_3321629045":"增加#%護甲值和能量護盾","crafted.stat_4273473110":"增加#%最大符文保護","crafted.stat_983749596":"增加#%最大生命","crafted.stat_656461285":"增加#%智慧","crafted.stat_1004011302":"增加#%冷卻時間恢復率","crafted.stat_734614379":"增加#%力量","crafted.stat_2392260628":"增加#%符文保護回復率","crafted.stat_953593695":"增加#%召喚物所施加之傷害型異常狀態的幅度","crafted.stat_2451402625":"增加#%護甲值和閃避","crafted.stat_315791320":"光環技能增加#%幅度","crafted.stat_933355817":"當你創造一個奉獻時，有#%機率獲得亡靈統治者","crafted.stat_1303248024":"增加#%你所施加之異常狀態的幅度","crafted.stat_1967040409":"法術技能增加#%範圍效果","crafted.stat_3015669065":"獲得等同於傷害#%的額外火焰傷害","crafted.stat_589361270":"當你損失符文保護時，獲得#%傷害的額外火焰傷害","crafted.stat_541021467":"若插槽中的鑲嵌碧綠翠雲和藍寶石，擊中時虛弱敵人","crafted.stat_1797815732":"召喚物擁有#%機率發射一個額外投射物","crafted.stat_2074866941":"增加#%曝曬效果","crafted.stat_1829102168":"增加#%敵人身上的傷害型異常狀態持續時間","crafted.stat_1484026495":"+#最大魁儡大師層數","crafted.stat_2951965588":"若插槽中的鑲嵌紅寶石和綠寶石，擊中時施加元素曝曬","crafted.stat_3526763442":"你在過去15秒內每個使用的不同號令技能都會增加#%召喚物傷害","crafted.stat_3482326075":"痕跡可從#%更遠距離撿拾","crafted.stat_2866361420":"增加#%護甲值","crafted.stat_54812069":"被擊中時，生命值所受的#%傷害由你的幽魂扣除","crafted.stat_3962278098":"增加#%火焰傷害","crafted.stat_1352561456":"範圍內核心天賦也會賦予 增加#%攻擊傷害的暴擊傷害加成","crafted.stat_736967255":"增加#%混沌傷害","crafted.stat_2023107756":"擊殺時恢復#%生命","crafted.stat_3587953142":"若插槽中的鑲嵌紅寶石和藍寶石，擊中時致盲敵人","crafted.stat_2897413282":"#點全部能力值","crafted.stat_1509134228":"增加#%物理傷害","crafted.stat_1742651309":"承受的#%火焰傷害補償為生命","crafted.stat_4097212302":"#最大元素灌注數量","crafted.stat_3399401168":"火焰法術暴擊機率#%","crafted.stat_1241625305":"增加#%弓技能的傷害","crafted.stat_1028592286":"有#%機率額外連鎖一次","crafted.stat_1265767008":"若你的召喚物近期被復甦，則為極大狀態","crafted.stat_825116955":"法術獲得等同於傷害#%的額外冰冷傷害","crafted.stat_3865605585":"範圍內核心天賦也會賦予 增加#%攻擊暴擊率","crafted.stat_1568848828":"你格擋時恢復#點符文保護","crafted.stat_195270549":"召喚物破壞的護甲值等同於所造成物理傷害的#%","crafted.stat_2709367754":"近戰擊中時，獲得#層盛怒","crafted.stat_4147510958":"被封印技能擁有#最大封印","crafted.stat_3175163625":"增加#%殺死敵人時掉落的金幣數量","crafted.stat_731781020":"藥劑每秒獲得#充能","crafted.stat_2466785537":"範圍內核心天賦也會賦予 增加#%法術暴擊傷害加成","crafted.stat_1444556985":"承受的#%傷害補償為生命","crafted.stat_555706343":"法術獲得等同於傷害#%的額外混沌傷害","crafted.stat_971590056":"擊中時施加缺血\n缺血允許敵人被施加#層腐化之血減益","crafted.stat_3679418014":"承受的#%冰冷傷害補償為生命","crafted.stat_1316278494":"增加#%戰吼速度","crafted.stat_2704905000":"範圍內核心天賦也會賦予 增加#%法術暴擊率","crafted.stat_73032170":"增加#%召喚物的號令技能速度","crafted.stat_4129825612":"承受#%的擊中物理傷害視為混沌傷害","crafted.stat_1180552088":"增加#%你的統治者增益效果","crafted.stat_3665922113":"範圍內小型天賦也會賦予 增加#%最大能量護盾","crafted.stat_789117908":"增加#%魔力回復率","crafted.stat_1823942939":"召喚砲塔圖騰最大數量#","crafted.stat_44972811":"增加#%生命回復率","crafted.stat_2970621759":"所承受閃電傷害的#%補償為生命","crafted.stat_3518449420":"當你的植物過度生長時有#%機率獲得自然統治者","crafted.stat_1181501418":"#層最大盛怒","crafted.stat_3191479793":"增加#%奉獻效果","crafted.stat_323800555":"法術獲得等同於傷害#%的額外閃電傷害","crafted.stat_3676141501":"#%最大冰冷抗性","crafted.stat_1321054058":"法術獲得等同於傷害#%的額外火焰傷害","crafted.stat_280731498":"增加#%範圍效果","crafted.stat_3374165039":"增加#%圖騰設置速度","crafted.stat_2162097452":"全部召喚物技能等級#","crafted.stat_1011760251":"#%最大閃電抗性","crafted.stat_2480498143":"#%技能魔力消耗轉換為生命消耗","crafted.stat_2969557004":"範圍內核心天賦也會賦予 近戰擊中時，獲得#層盛怒","crafted.stat_1417267954":"範圍內小型天賦也會賦予 增加#%全域物理傷害","crafted.stat_1426522529":"範圍內小型天賦也會賦予 增加#%攻擊傷害","crafted.stat_999511066":"增加#%召喚物持續時間","crafted.stat_1713927892":"元素技能的上限#","crafted.stat_2954116742|5335":"配置閃亮幻象","crafted.stat_525523040":"範圍內核心天賦也會賦予 擊殺時恢復#%魔力","crafted.stat_2954116742|57785":"配置受訓哨戒塔","crafted.stat_1185341308":"範圍內核心天賦也會賦予 增加#%生命回復率","crafted.stat_2954116742|12822":"配置可適應攻擊","crafted.stat_3222402650":"範圍內小型天賦也會賦予 增加#%元素傷害","crafted.stat_2954116742|5191":"配置狼之羈絆","crafted.stat_2954116742|24764":"配置灌注力量","crafted.stat_139889694":"範圍內小型天賦也會賦予 增加#%火焰傷害","crafted.stat_2954116742|65243":"配置無微不至","crafted.stat_2954116742|56453":"配置殺手本能","crafted.stat_2954116742|53150":"配置銳利目光","crafted.stat_1846980580":"範圍內核心天賦也會賦予 #層最大盛怒","crafted.stat_712554801":"增加#%你的印記技能效果","crafted.stat_2442527254":"範圍內小型天賦也會賦予 增加#%冰冷傷害","crafted.stat_2954116742|26926":"配置亡靈統治者","crafted.stat_2822644689":"範圍內核心天賦也會賦予 增加#%攻擊速度","crafted.stat_2954116742|28975":"配置純粹電能","crafted.stat_2954116742|24491":"配置祈願迴響","crafted.stat_2954116742|30392":"配置救援","crafted.stat_2954116742|60464":"配置搧風點火","crafted.stat_350598685":"#武器距離","crafted.stat_2954116742|51707":"配置強化反應","crafted.stat_3121133045":"擊中造成的閃電傷害也會貢獻至易燃和點燃幅度","crafted.stat_2954116742|57617":"配置變形打擊","crafted.stat_2954116742|64543":"配置無縛之力","crafted.stat_2954116742|9535":"配置海盜兇殘","crafted.stat_2954116742|6178":"配置強擊矢","crafted.stat_2954116742|18505":"配置毀滅裁決","crafted.stat_2954116742|39369":"配置擊穿防禦","crafted.stat_2339757871":"增加#%能量護盾充能率","crafted.stat_2954116742|712":"配置猿猴之羈絆","crafted.stat_2954116742|2397":"配置最後一博","crafted.stat_2954116742|45013":"配置終結之擊","crafted.stat_2954116742|20414":"配置反擊","crafted.stat_2954116742|42032":"配置升溫混亂","crafted.stat_2954116742|17762":"配置復仇","crafted.stat_2954116742|34543":"配置狂暴熊","crafted.stat_3621874554":"增加#%你以法術施加的元素異常狀態幅度","crafted.stat_2954116742|51867":"配置終結","crafted.stat_2954116742|38459":"配置混亂攻擊","crafted.stat_1137305356":"範圍內小型天賦也會賦予 增加#%法術傷害","crafted.stat_2954116742|56112":"配置熄滅吐息","crafted.stat_2954116742|29514":"配置團簇炸彈","crafted.stat_2954116742|9323":"配置渴望屠殺","crafted.stat_3391917254":"範圍內核心天賦也會賦予 增加#%範圍效果","crafted.stat_1022759479":"範圍內核心天賦也會賦予 增加#%施法速度","crafted.stat_458438597":"生命值所受的#%傷害由魔力扣除","crafted.stat_1002535626":"若你在過去8秒內拾起了冰冷灌注，增加#%冰冷傷害","crafted.stat_3858398337":"範圍內小型天賦也會賦予 增加#%護甲值","crafted.stat_691932474":"#命中值 (部分)","crafted.stat_1301765461":"#%最大混沌抗性","crafted.stat_2954116742|65468":"配置連續爆炸","crafted.stat_2954116742|37514":"配置迴旋擊","crafted.stat_2954116742|5257":"配置迴盪寒霜","crafted.stat_2954116742|33542":"配置迅捷手指","crafted.stat_2670212285":"範圍內核心天賦也會賦予 #%火焰抗性","crafted.stat_248192092":"範圍內核心天賦也會賦予 #%混沌抗性","crafted.stat_2954116742|32655":"配置狩獵盟友","crafted.stat_2768899959":"範圍內小型天賦也會賦予 增加#%閃電傷害","crafted.stat_2954116742|24240":"配置時間操縱","crafted.stat_2954116742|3215":"配置融合","crafted.stat_2954116742|44299":"配置強化屏障","crafted.stat_2954116742|56265":"配置割喉者","crafted.stat_2954116742|40292":"配置敏捷之力","crafted.stat_1309799717":"範圍內小型天賦也會賦予 增加#%混沌傷害","crafted.stat_2726713579":"範圍內核心天賦也會賦予 擊殺時恢復#%生命","crafted.stat_2954116742|43711":"配置荊棘之皮","crafted.stat_2149603090":"範圍內核心天賦也會賦予 增加#%冷卻時間恢復率","crafted.stat_2954116742|26107":"配置風箏高手","crafted.stat_2954116742|60692":"配置迴盪餘焰","crafted.stat_1602294220":"範圍內小型天賦也會賦予 增加#%戰吼速度","crafted.stat_3984146263":"風暴之鐘會於#次額外擊中後被破壞","crafted.stat_2954116742|6304":"配置穩住陣腳","crafted.stat_2954116742|48103":"配置力量震波","crafted.stat_2954116742|53030":"配置焚化","crafted.stat_2954116742|50912":"配置吸收之力","crafted.stat_2954116742|59303":"配置幸運兔腳","crafted.stat_3858572996":"若你在過去8秒內拾起了火焰灌注，增加#%火焰傷害","crafted.stat_2954116742|8531":"配置跳躍伏擊","crafted.stat_2749595652":"技能有#%機率在使用後保持40%的榮耀","crafted.stat_844449513":"範圍內核心天賦也會賦予 增加#%移動速度","crafted.stat_2954116742|11376":"配置亡者之觸","crafted.stat_2481353198":"增加#%格擋率 (部分)","crafted.stat_1994296038":"範圍內小型天賦也會賦予 增加#%閃避值","crafted.stat_2954116742|40990":"配置暴露於風暴","enchant.stat_1715784068":"區域中玩家的譫妄為#%","enchant.stat_3138466258":"增加#%區域中找到的碑牌","enchant.stat_3371085671":"傳奇怪物會擁有#個額外的詞綴","enchant.stat_3732878551":"地圖內的稀有怪物有#%滿溢機率獲得一條額外詞綴","enchant.stat_3836551197":"增加#%地圖內掉落的幻像斷片數量","enchant.stat_4080418644":"#點力量","enchant.stat_3261801346":"#點敏捷","enchant.stat_1671376347":"#%閃電抗性","enchant.stat_328541901":"#點智慧","enchant.stat_3372524247":"#%火焰抗性","enchant.stat_4220027924":"#%冰冷抗性","enchant.stat_2923486259":"#%混沌抗性","enchant.stat_3639275092":"增加#%能力值需求","enchant.stat_3299347043":"#最大生命","enchant.stat_4015621042":"增加#%能量護盾","enchant.stat_3981240776":"#精魂","enchant.stat_789117908":"增加#%魔力回復率","enchant.stat_803737631":"#命中值","enchant.stat_1315743832":"增加#%荊棘傷害","enchant.stat_2694482655":"#%的暴擊傷害加成","enchant.stat_836936635":"每秒回復#%生命","enchant.stat_227523295":"#最大暴擊球數量","enchant.stat_3336890334":"附加#至#閃電傷害","enchant.stat_1509134228":"增加#%物理傷害","enchant.stat_472520716":"承受的#%傷害補償為魔力","enchant.stat_210067635":"增加#%攻擊速度 (部分)","enchant.stat_387439868":"增加#%攻擊元素傷害","enchant.stat_709508406":"附加#至#火焰傷害","enchant.stat_1037193709":"附加#至#冰冷傷害","enchant.stat_1444556985":"承受的#%傷害補償為生命","enchant.stat_2162097452":"全部召喚物技能等級#","enchant.stat_3771516363":"額外#%物理傷害減免","enchant.stat_3676141501":"#%最大冰冷抗性","enchant.stat_1050105434":"#最大魔力","enchant.stat_818778753":"傷害穿透#%閃電抗性","enchant.stat_2223678961":"附加#至#混沌傷害","enchant.stat_3417711605":"傷害穿透#%冰冷抗性","enchant.stat_2653955271":"傷害穿透#%火焰抗性","enchant.stat_721014846":"你不能被阻礙","enchant.stat_1436284579":"不會被致盲","enchant.stat_3429557654":"免疫癱瘓","enchant.stat_2154246560":"增加#%傷害","enchant.stat_3556824919":"增加#%暴擊傷害加成","enchant.stat_1999113824":"增加#%閃避和能量護盾","enchant.stat_1776411443":"增加#%護甲值破壞","enchant.stat_1725749947":"擊中時獲得#層盛怒","enchant.stat_1658498488":"無法對你造成腐化之血","enchant.stat_970213192":"增加#%技能速度","enchant.stat_548198834":"此武器增加#%近戰打擊範圍","enchant.stat_1062208444":"增加#%護甲值 (部分)","enchant.stat_124859000":"增加#%閃避值 (部分)","enchant.stat_4078695":"#最大狂怒球數量","enchant.stat_3917489142":"增加#%找到的物品稀有度","enchant.stat_680068163":"增加#%暈眩門檻","enchant.stat_2974417149":"增加#%法術傷害","enchant.stat_3780644166":"增加#%冰凍門檻","enchant.stat_1978899297":"#%最大全元素抗性","enchant.stat_2954116742|21380":"配置先發制人","enchant.stat_2954116742|116":"配置明察秋毫","enchant.stat_791928121":"增加#%暈眩累積","enchant.stat_2954116742|57388":"配置鎮壓打擊","enchant.stat_2954116742|57190":"配置末日預言者","enchant.stat_2954116742|11826":"配置重磅彈藥","enchant.stat_2901986750":"#%全元素抗性","enchant.stat_3321629045":"增加#%護甲值和能量護盾","enchant.stat_44972811":"增加#%生命回復率","enchant.stat_2763429652":"擊中時有#%機率造成癱瘓","enchant.stat_2954116742|56453":"配置殺手本能","enchant.stat_2954116742|30456":"配置高度警戒","enchant.stat_9187492":"全部近戰技能的等級#","enchant.stat_2301191210":"擊中時有#%機率致盲敵人","enchant.stat_3885634897":"用此武器擊中時有#%機率造成中毒","enchant.stat_2482852589":"增加#%最大能量護盾","enchant.stat_924253255":"增加#%你身上的減益效果緩速程度","enchant.stat_2866361420":"增加#%護甲值","enchant.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","enchant.stat_3650992555":"你施加的減益效果增加#%緩速幅度","enchant.stat_2106365538":"增加#%閃避值","enchant.stat_2954116742|4534":"配置穿射箭矢","enchant.stat_3984865854":"增加#%精魂","enchant.stat_2954116742|58198":"配置力量之井","enchant.stat_1011760251":"#%最大閃電抗性","enchant.stat_3233599707":"增加#%武器切換速度","enchant.stat_3057012405":"處於你存在範圍中的友方增加#%暴擊傷害加成","enchant.stat_3695891184":"每個被擊殺的敵人，獲得#生命","enchant.stat_2954116742|34300":"配置謹慎施法","enchant.stat_1515657623":"#最大耐力球數量","enchant.stat_2250533757":"增加#%移動速度","enchant.stat_2481353198":"增加#%格擋率 (部分)","enchant.stat_2954116742|32301":"配置力盡","enchant.stat_2200293569":"魔力藥劑每秒獲得#充能","enchant.stat_2954116742|33099":"配置狩獵者巫符","enchant.stat_2557965901":"以#%物理攻擊傷害偷取生命","enchant.stat_707457662":"以#%物理攻擊傷害偷取魔力","enchant.stat_2954116742|44566":"配置雷霆之杖","enchant.stat_1368271171":"每個被擊殺的敵人，獲得#魔力","enchant.stat_2451402625":"增加#%護甲值和閃避","enchant.stat_1102738251":"生命藥劑每秒獲得#充能","enchant.stat_185580205":"護符每秒獲得#充能","enchant.stat_2954116742|34473":"配置麵條化","enchant.stat_2954116742|50562":"配置野蠻力量","enchant.stat_4081947835":"投射物有#%機率從地形額外連鎖一次","enchant.stat_737908626":"增加#%法術暴擊率","enchant.stat_4095671657":"#%最大火焰抗性","enchant.stat_3885405204":"弓的攻擊額外發射#支箭矢","enchant.stat_2954116742|23227":"配置先機","enchant.stat_2891184298":"增加#%施法速度","enchant.stat_2954116742|65160":"配置泰坦","enchant.stat_1998951374":"處於你存在範圍中的友方增加#%攻擊速度","enchant.stat_1782086450":"能量護盾開始充能速度加快#%","enchant.stat_2321178454":"有#%機率穿透一個敵人","enchant.stat_2954116742|59720":"配置野獸皮膚","enchant.stat_2954116742|15829":"配置虹吸","enchant.stat_2954116742|38535":"配置雷霆充能","enchant.stat_2954116742|42177":"配置無影行蹤","enchant.stat_2954116742|27303":"配置卑鄙手段","enchant.stat_289128254":"處於你存在範圍中的友方增加#%施法速度","enchant.stat_2954116742|4031":"配置破冰者","enchant.stat_2954116742|56666":"配置奇術發動機","enchant.stat_480796730":"#%至最大格擋機率","enchant.stat_2122183138":"你格擋時獲得#魔力","enchant.stat_2954116742|28975":"配置純粹電能","enchant.stat_762600725":"你格擋時獲得#生命","enchant.stat_2954116742|24120":"配置強韌心理","enchant.stat_2954116742|57204":"配置弱點善用","enchant.stat_2954116742|36085":"配置鋸齒刀鋒","enchant.stat_2954116742|9226":"配置堅毅心靈","enchant.stat_3175163625":"增加#%殺死敵人時掉落的金幣數量","enchant.stat_2954116742|52971":"配置靈魂經脈","enchant.stat_2954116742|29527":"配置初次嘗試","enchant.stat_2968503605":"增加#%易燃幅度","enchant.stat_1545858329":"全部閃電法術技能等級#","enchant.stat_2954116742|8531":"配置跳躍伏擊","enchant.stat_293638271":"增加#%感電機率","enchant.stat_473429811":"增加#%冰凍累積","enchant.stat_2954116742|10998":"配置強力下顎","enchant.stat_2954116742|5728":"配置遠古神盾","enchant.stat_591105508":"全部火焰法術技能等級#","enchant.stat_2954116742|55193":"配置欺詐面具","enchant.stat_2254480358":"全部冰冷法術技能等級#","enchant.stat_2954116742|22864":"配置汙染打擊","enchant.stat_2954116742|31172":"配置獵鷹技法","enchant.stat_4226189338":"全部混沌法術技能等級#","enchant.stat_2954116742|44917":"配置自我苦行","enchant.stat_2954116742|61703":"配置鋒利之爪","enchant.stat_4236566306":"增加#%主要技能獲得能量","enchant.stat_1600707273":"全部物理法術技能等級#","enchant.stat_2954116742|11184":"配置澤洛克之贈","enchant.stat_2954116742|40166":"配置深度恍惚","enchant.stat_2954116742|1104":"配置渴求力量","enchant.stat_2954116742|43082":"配置加速","enchant.stat_2954116742|20686":"配置模範","enchant.stat_2954116742|40480":"配置和諧發電","enchant.stat_1519615863":"擊中時有#%機率造成流血","enchant.stat_2954116742|14761":"配置總督軍領袖","enchant.stat_2954116742|37266":"配置滋養的盟友","enchant.stat_2954116742|38972":"配置殞落狂熱","enchant.stat_2954116742|9736":"配置絕緣步伐","enchant.stat_2954116742|2511":"配置崩裂","enchant.stat_2954116742|14945":"配置人海戰術","enchant.stat_2954116742|26291":"配置電能之性","enchant.stat_2954116742|50687":"配置奔流能量","enchant.stat_2954116742|46365":"配置巨大追隨者","enchant.stat_2954116742|62230":"配置堅忍屏障","enchant.stat_2954116742|64851":"配置華麗招架","enchant.stat_3377888098":"增加#%技能效果持續時間","enchant.stat_2954116742|53150":"配置銳利目光","enchant.stat_2954116742|3215":"配置融合","enchant.stat_2954116742|64543":"配置無縛之力","enchant.stat_2954116742|58939":"配置抹殺敵人","enchant.stat_2954116742|60083":"配置釘帶跑","enchant.stat_2954116742|46197":"配置謹慎的刺客","enchant.stat_280731498":"增加#%範圍效果","enchant.stat_2954116742|56806":"配置快速阻斷","enchant.stat_2954116742|48006":"配置毀滅","enchant.stat_2954116742|60269":"配置翻騰","enchant.stat_2954116742|63585":"配置雷擊","enchant.stat_2954116742|50062":"配置維納利斯之障","enchant.stat_4283407333":"全部技能寶石等級#","enchant.stat_2954116742|61601":"配置真實之擊","enchant.stat_2954116742|48565":"配置秩序使者","enchant.stat_2954116742|37806":"配置分叉弩箭","enchant.stat_2954116742|58016":"配置純然天性","enchant.stat_2954116742|6229":"配置乘勝追擊","enchant.stat_2954116742|38479":"配置狹小界限","enchant.stat_2954116742|26214":"配置統御","enchant.stat_2954116742|1823":"配置明光之冠","enchant.stat_2954116742|17340":"配置腎上腺素","enchant.stat_2954116742|27491":"配置重裝緩衝","enchant.stat_2954116742|17955":"配置小心翼翼","enchant.stat_2954116742|45599":"配置圍城","enchant.stat_2954116742|15617":"配置重度飲用者","enchant.stat_2954116742|54911":"配置縱火者","enchant.stat_2954116742|56776":"配置熟透","enchant.stat_2954116742|49088":"配置分裂力量","enchant.stat_2954116742|16256":"配置以太湧流","enchant.stat_2954116742|4627":"配置氣候變遷","enchant.stat_2954116742|45612":"配置防禦反應","enchant.stat_2954116742|56997":"配置激烈碰撞","enchant.stat_2954116742|42302":"配置分裂射擊","enchant.stat_2954116742|13457":"配置影之舞","enchant.stat_2954116742|9227":"配置專注突刺","enchant.stat_2954116742|1546":"配置陷入憂鬱","enchant.stat_2954116742|4709":"配置近距離射手","enchant.stat_2954116742|41512":"配置重裝武器","enchant.stat_2954116742|42077":"配置精髓灌注","enchant.stat_2954116742|10873":"配置野獸狂怒","enchant.stat_3398787959":"獲得等同於傷害#%的額外混沌傷害","enchant.stat_2954116742|3921":"配置命運探尋","enchant.stat_2954116742|9472":"配置投石車","enchant.stat_2954116742|4959":"配置厚重冰霜","enchant.stat_2954116742|15374":"配置心心向榮","enchant.stat_2954116742|36976":"配置死亡印記","enchant.stat_2954116742|49618":"配置致命華舞","enchant.stat_2954116742|40073":"配置濕透","enchant.stat_2954116742|50485":"配置區域控制","enchant.stat_2954116742|38888":"配置精準衝擊","enchant.stat_2954116742|19156":"配置無形","enchant.stat_2954116742|32354":"配置反抗","enchant.stat_2954116742|11376":"配置亡者之觸","enchant.stat_2954116742|17260":"配置穿刺之爪","enchant.stat_2954116742|16618":"配置萬事通","enchant.stat_2954116742|5227":"配置逃逸策略","enchant.stat_2954116742|29514":"配置團簇炸彈","enchant.stat_2954116742|41811":"配置粉碎之掌","enchant.stat_2954116742|47316":"配置刺穿","enchant.stat_2954116742|41972":"配置急凍化","enchant.stat_2954116742|64240":"配置戰鬥狂熱","enchant.stat_2954116742|40270":"配置狂熱","enchant.stat_2954116742|4716":"配置殘像","enchant.stat_2954116742|57110":"配置注入肉體","enchant.stat_2954116742|37244":"配置盾牌專精","enchant.stat_2954116742|5284":"配置粉碎之力","enchant.stat_2954116742|13407":"配置裂心","enchant.stat_2954116742|52618":"配置野獸之賜","enchant.stat_2954116742|11838":"配置捕夢者","enchant.stat_2954116742|61112":"配置翻滾突擊","enchant.stat_2954116742|50795":"配置細心瞄準","enchant.stat_2954116742|21453":"配置破裂","enchant.stat_2954116742|53853":"配置備案","enchant.stat_2954116742|336":"配置風暴浪潮","enchant.stat_2954116742|43677":"配置致殘毒素","enchant.stat_2954116742|21537":"配置激情","enchant.stat_2954116742|30132":"配置纏繞箭袋","enchant.stat_2954116742|53030":"配置焚化","enchant.stat_2954116742|51606":"配置解放行動","enchant.stat_2954116742|65193":"配置狠毒","enchant.stat_1316278494":"增加#%戰吼速度","enchant.stat_2954116742|57805":"配置清空區域","enchant.stat_2954116742|59589":"配置沉重鎧甲","enchant.stat_2954116742|56265":"配置割喉者","enchant.stat_2954116742|23940":"配置護體神盾","enchant.stat_2954116742|11526":"配置狙擊手","enchant.stat_2954116742|7062":"配置可重複使用的彈藥","enchant.stat_2954116742|27388":"配置野心天才","enchant.stat_2954116742|65204":"配置力量滿溢","enchant.stat_2954116742|25619":"配置飛沙入眼","enchant.stat_2954116742|60034":"配置獵鷹下墜","enchant.stat_2954116742|38628":"配置遞增毒素","enchant.stat_2954116742|934":"配置自然免疫","enchant.stat_2954116742|12611":"配置駕馭元素","enchant.stat_2954116742|46384":"配置廣域壁壘","enchant.stat_2954116742|33093":"配置奔放","enchant.stat_2954116742|47270":"配置不可逃脫之凍寒","enchant.stat_2954116742|65023":"配置無敵甲殼","enchant.stat_2954116742|51213":"配置虛耗","enchant.stat_2954116742|33978":"配置無阻屏障","enchant.stat_2954116742|7809":"配置狂野風暴","enchant.stat_2954116742|61354":"配置煉獄上限","enchant.stat_2954116742|55060":"配置彈片","enchant.stat_2954116742|6178":"配置強擊矢","enchant.stat_2954116742|58397":"配置熟能生巧","enchant.stat_2954116742|44299":"配置強化屏障","enchant.stat_2954116742|46692":"配置高效鍊金術","enchant.stat_2954116742|55180":"配置無情殞落者","enchant.stat_2954116742|34324":"配置光譜守護","enchant.stat_2954116742|43088":"配置慘痛災禍","enchant.stat_2954116742|51509":"配置生命之水","enchant.stat_2954116742|13724":"配置致命武力","enchant.stat_2954116742|43829":"配置先進彈藥","enchant.stat_2954116742|4673":"配置巨力猛擊","enchant.stat_2954116742|2863":"配置永恆冰凍","enchant.stat_2954116742|20677":"配置直擊要害","enchant.stat_2954116742|2999":"配置終極彈幕","enchant.stat_2954116742|27626":"配置秘能之觸","enchant.stat_2954116742|28329":"配置壓力點","enchant.stat_2954116742|24655":"配置火焰之息","enchant.stat_2954116742|46060":"配置貪婪","enchant.stat_2954116742|38537":"配置心寒","enchant.stat_2954116742|4295":"配置逆向增長","enchant.stat_2954116742|27108":"配置群體癲狂","enchant.stat_2954116742|2113":"配置武藝之相","enchant.stat_2954116742|2021":"配置泉源","enchant.stat_2954116742|22967":"配置警覺","enchant.stat_2954116742|45244":"配置補滿","enchant.stat_2954116742|19442":"配置持久攻擊","enchant.stat_2954116742|32664":"配置呼吸脈輪","enchant.stat_2954116742|35809":"配置重新振作","enchant.stat_2954116742|40399":"配置賦能","enchant.stat_2954116742|13823":"配置操控魔法","enchant.stat_2954116742|8791":"配置強健的盟友","enchant.stat_2954116742|62310":"配置爆燃","enchant.stat_2954116742|35855":"配置堅韌之血","enchant.stat_2954116742|55149":"配置全然混沌","enchant.stat_2954116742|42065":"配置湧動電流","enchant.stat_2954116742|63037":"配置火焰符印","enchant.stat_2954116742|43139":"配置風暴破壞者","enchant.stat_2954116742|23078":"配置神聖保護者","enchant.stat_2954116742|62887":"配置行屍走肉","enchant.stat_2954116742|8904":"配置遠迎死劫","enchant.stat_2954116742|17548":"配置真相揭曉","enchant.stat_2954116742|46296":"配置短距離射擊","enchant.stat_2954116742|55568":"配置命運將至","enchant.stat_2954116742|37742":"配置千方百計","enchant.stat_2954116742|30523":"配置亡者之舞","enchant.stat_2954116742|23362":"配置滑冰","enchant.stat_2954116742|12661":"配置禁慾主義","enchant.stat_2954116742|56999":"配置已鎖定","enchant.stat_2954116742|19337":"配置精準齊射","enchant.stat_2954116742|6514":"配置不諧之音","enchant.stat_2954116742|13980":"配置劈裂大地","enchant.stat_2954116742|48974":"配置換腦化學","enchant.stat_2954116742|38053":"配置震耳吶喊","enchant.stat_2954116742|7604":"配置迅捷打擊","enchant.stat_2954116742|42245":"配置高效銘文","enchant.stat_2954116742|26107":"配置風箏高手","enchant.stat_2954116742|24438":"配置硬化樹木","enchant.stat_2954116742|3567":"配置原始魔力","enchant.stat_2954116742|2486":"配置行列眾星","enchant.stat_2954116742|61444":"配置懸念","enchant.stat_2954116742|38614":"配置幽能碎片","enchant.stat_2954116742|31826":"配置遠距關係","enchant.stat_101878827":"增加#%存在範圍的範圍效果","enchant.stat_2954116742|17664":"配置明哲保身","enchant.stat_2954116742|55":"配置速效毒素","enchant.stat_2954116742|5802":"配置攔路搶劫","enchant.stat_2954116742|52392":"配置目標明確","enchant.stat_2954116742|26070":"配置壯膽咆哮","enchant.stat_2954116742|3492":"配置虛空","enchant.stat_2954116742|6133":"配置守護者核心","enchant.stat_2954116742|21206":"配置暴烈衝擊","enchant.stat_2954116742|34543":"配置狂暴熊","enchant.stat_2954116742|39881":"配置撼敵之掌","enchant.stat_2954116742|10423":"配置暴露於煉獄之火","enchant.stat_2954116742|16790":"配置高效施法","enchant.stat_2954116742|18496":"配置持久創傷","enchant.stat_2954116742|10398":"配置突發升級","enchant.stat_2954116742|47635":"配置過載","enchant.stat_2954116742|10772":"配置嗜血的","enchant.stat_2954116742|53607":"配置強化陣地","enchant.stat_2954116742|8554":"配置燃燒之性","enchant.stat_2954116742|29372":"配置突發暴怒","enchant.stat_2954116742|14777":"配置雙刃之力","enchant.stat_2954116742|19044":"配置秘能強化","enchant.stat_2954116742|12337":"配置電光風暴","enchant.stat_2954116742|25971":"配置十重打擊","enchant.stat_2954116742|18308":"配置出血致死","enchant.stat_2954116742|46499":"配置膽量","enchant.stat_2954116742|53935":"配置鹹水甲殼","enchant.stat_2954116742|42813":"配置變革浪潮","enchant.stat_2954116742|45713":"配置品味","enchant.stat_2954116742|8831":"配置冶鍊之意","enchant.stat_2954116742|65265":"配置迅速打斷","enchant.stat_1004011302":"增加#%冷卻時間恢復率","enchant.stat_2954116742|8660":"配置回響","enchant.stat_2954116742|39050":"配置弱點針對","enchant.stat_2954116742|11366":"配置火山皮膚","enchant.stat_2954116742|27950":"配置拋光之鋼","enchant.stat_2954116742|49661":"配置精準匕首","enchant.stat_2954116742|26339":"配置先祖詭計","enchant.stat_2954116742|5663":"配置耐力","enchant.stat_2954116742|19125":"配置強力咒語","enchant.stat_2954116742|46024":"配置雷電符印","enchant.stat_2954116742|48103":"配置力量震波","enchant.stat_2954116742|36808":"配置尖刺盾牌","enchant.stat_2954116742|52199":"配置過度曝曬","enchant.stat_2954116742|38342":"配置麻木","enchant.stat_2954116742|33059":"配置重返戰鬥","enchant.stat_2954116742|55708":"配置閃電增幅","enchant.stat_2954116742|18419":"配置先祖治癒","enchant.stat_2954116742|20416":"配置毅力","enchant.stat_2954116742|6304":"配置穩住陣腳","enchant.stat_2954116742|34340":"配置巨量恢復","enchant.stat_2954116742|28044":"配置災難臨頭","enchant.stat_2954116742|24240":"配置時間操縱","enchant.stat_2954116742|35966":"配置心臟疾病","enchant.stat_2954116742|26518":"配置冰寒之性","enchant.stat_2954116742|30341":"配置箭矢大師","enchant.stat_2954116742|44765":"配置擾亂光環","enchant.stat_2954116742|14934":"配置狂熱漩渦","enchant.stat_2954116742|21748":"配置末日厄運","enchant.stat_2954116742|41753":"配置喚起施行者","enchant.stat_2954116742|16626":"配置衝擊範圍","enchant.stat_2954116742|18505":"配置毀滅裁決","enchant.stat_2954116742|41580":"配置癱瘓打擊","enchant.stat_2954116742|7668":"配置內出血","enchant.stat_2954116742|8881":"配置嚴苛","enchant.stat_2954116742|7777":"配置臨界點","enchant.stat_2954116742|37276":"配置戰鬥狂熱","enchant.stat_2954116742|5580":"配置看守塔","enchant.stat_2954116742|1087":"配置震波","enchant.stat_2954116742|26447":"配置重新專注","enchant.stat_2954116742|46972":"配置秘能混合物","enchant.stat_2954116742|32951":"配置保存實力","enchant.stat_2954116742|14343":"配置惡化","enchant.stat_2954116742|8827":"配置快速代謝","enchant.stat_2954116742|61741":"配置持久毒素","enchant.stat_2954116742|44373":"配置枯萎","enchant.stat_2954116742|712":"配置猿猴之羈絆","enchant.stat_2954116742|61921":"配置風暴洶湧","enchant.stat_2954116742|5257":"配置迴盪寒霜","enchant.stat_2954116742|55835":"配置暴露於宇宙","enchant.stat_2954116742|30392":"配置救援","enchant.stat_2954116742|39369":"配置擊穿防禦","enchant.stat_2954116742|63255":"配置野性之心","enchant.stat_2954116742|47363":"配置巨無霸武器","enchant.stat_2954116742|38895":"配置水晶靈藥","enchant.stat_2353576063":"增加#%詛咒幅度","enchant.stat_2954116742|51394":"配置暢通無阻","enchant.stat_2954116742|16466":"配置心靈迅捷","enchant.stat_2954116742|19715":"配置熔炎送葬","enchant.stat_2954116742|54998":"配置延伸效用","enchant.stat_2954116742|58183":"配置撕裂血肉","enchant.stat_2954116742|57047":"配置博學的","enchant.stat_2954116742|9444":"配置和風同行","enchant.stat_2954116742|28482":"配置散播火焰","enchant.stat_2954116742|50912":"配置吸收之力","enchant.stat_2954116742|15030":"配置持續承受","enchant.stat_2954116742|45488":"配置十字打擊","enchant.stat_2954116742|27875":"配置通用電","enchant.stat_2954116742|44005":"配置連續施法","enchant.stat_2954116742|20916":"配置致盲打擊","enchant.stat_2954116742|46224":"配置秘能鍊金術","enchant.stat_2954116742|31189":"配置出奇靈巧","enchant.stat_2954116742|10265":"配置長矛：傷害核心","enchant.stat_2954116742|37543":"配置完全恢復","enchant.stat_2954116742|28267":"配置暴擊傷害核心","enchant.stat_2954116742|31175":"配置惡靈之握","enchant.stat_2954116742|47441":"配置聖痕","enchant.stat_2954116742|43711":"配置荊棘之皮","enchant.stat_2954116742|39990":"配置時空法術","enchant.stat_2954116742|53823":"配置高聳之盾","enchant.stat_2954116742|10315":"配置好相處","enchant.stat_2954116742|27687":"配置極致防禦","enchant.stat_2954116742|59541":"配置亡者之軀","enchant.stat_2954116742|35876":"配置告誡者","enchant.stat_2954116742|42390":"配置過熱一擊","enchant.stat_2954116742|36341":"配置剿敵","enchant.stat_2954116742|50253":"配置餘震","enchant.stat_2954116742|44756":"配置印記靈敏","enchant.stat_2954116742|1169":"配置緊急呼喚","enchant.stat_2954116742|39083":"配置鮮血狂襲","enchant.stat_2954116742|65468":"配置連續爆炸","enchant.stat_2954116742|11578":"配置擴散感電","enchant.stat_2954116742|20289":"配置冰凍之爪","enchant.stat_2954116742|6655":"配置加劇","enchant.stat_2954116742|48014":"配置毫無榮譽","enchant.stat_2954116742|3985":"配置自然之力","enchant.stat_2954116742|35739":"配置粉碎審判","enchant.stat_2954116742|10029":"配置排斥","enchant.stat_2954116742|4238":"配置萬能雙手","enchant.stat_2954116742|51934":"配置祈願之語","enchant.stat_2954116742|9421":"配置冰雪穿透","enchant.stat_2954116742|17882":"配置易爆擲彈","enchant.stat_2954116742|35324":"配置燃盡","enchant.stat_2954116742|18157":"配置緩和防禦","enchant.stat_2954116742|19722":"配置如履薄冰","enchant.stat_2954116742|5009":"配置見證群星","enchant.stat_2954116742|49550":"配置經久之怒","enchant.stat_2954116742|40345":"配置詛咒大師","enchant.stat_2954116742|1352":"配置永不屈服","enchant.stat_2954116742|17330":"配置穿孔","enchant.stat_2954116742|17372":"配置延伸打擊","enchant.stat_2954116742|40990":"配置暴露於風暴","enchant.stat_2954116742|47782":"配置穩固立足","enchant.stat_2954116742|38532":"配置暴擊渴求","enchant.stat_2954116742|7341":"配置無視疼痛","enchant.stat_2954116742|19644":"配置黑暗左手","enchant.stat_2954116742|23738":"配置滲骨瘋狂","enchant.stat_2954116742|38398":"配置天啟","enchant.stat_2954116742|27009":"配置渴求獻祭","enchant.stat_2954116742|7542":"配置包覆領域","enchant.stat_2954116742|12412":"配置時間專精","enchant.stat_2954116742|36364":"配置觸電","enchant.stat_2954116742|43423":"配置勇氣化生","enchant.stat_2954116742|9968":"配置感受大地","enchant.stat_2954116742|62210":"配置魁儡大師機率","enchant.stat_2954116742|13542":"配置鬆散肌肉","enchant.stat_2954116742|25513":"配置鎮壓","enchant.stat_2954116742|51871":"配置不朽渴望","enchant.stat_2954116742|42660":"配置號令怒火","enchant.stat_2954116742|25711":"配置戰鬥亢奮","enchant.stat_2954116742|48658":"配置粉碎","enchant.stat_2954116742|53683":"配置高效裝填","enchant.stat_2954116742|53294":"配置焚燒殆盡","enchant.stat_2954116742|34908":"配置堅決偏斜","enchant.stat_2954116742|41394":"配置振奮統治者","enchant.stat_2954116742|7163":"配置興奮劑","enchant.stat_2954116742|21164":"配置血肉塑造","enchant.stat_2954116742|3698":"配置尖刺陷阱","enchant.stat_2954116742|10602":"配置掠奪","enchant.stat_2954116742|61338":"配置閃電之息","enchant.stat_2954116742|44330":"配置塗層武器","enchant.stat_2954116742|64119":"配置疾速裝填","enchant.stat_2954116742|8483":"配置毀壞","enchant.stat_2954116742|17600":"配置飢渴的盟友","enchant.stat_2954116742|24630":"配置劇烈爆發","enchant.stat_2954116742|750":"配置部落之怒","enchant.stat_2954116742|64443":"配置衝擊之力","enchant.stat_2954116742|13738":"配置迅雷","enchant.stat_2954116742|15644":"配置換皮","enchant.stat_2954116742|60138":"配置風格轉換","enchant.stat_2954116742|9908":"配置自由代價","enchant.stat_2954116742|29899":"配置了結他們","enchant.stat_2954116742|62609":"配置先祖同心","enchant.stat_2954116742|2575":"配置先祖迅捷","enchant.stat_2954116742|5191":"配置狼之羈絆","enchant.stat_2954116742|56714":"配置馭天","enchant.stat_2954116742|58714":"配置擲彈手","enchant.stat_2954116742|61404":"配置均衡","enchant.stat_2954116742|35581":"配置近在咫尺","enchant.stat_2954116742|9187":"配置惡化","enchant.stat_2954116742|59303":"配置幸運兔腳","enchant.stat_2954116742|20397":"配置權威","enchant.stat_2954116742|18397":"配置鮮味之血","enchant.stat_2954116742|24062":"配置不朽惡名","enchant.stat_2954116742|10295":"配置過度狂熱","enchant.stat_2954116742|35564":"配置時光倒流","enchant.stat_2954116742|48418":"配置重型單位","enchant.stat_2954116742|19955":"配置無盡暴雪","enchant.stat_2954116742|48240":"配置快速回復","enchant.stat_2954116742|55375":"配置舔舐傷口","enchant.stat_2954116742|23427":"配置徹骨","enchant.stat_2954116742|23939":"配置琉璃血肉","enchant.stat_2954116742|41620":"配置熊之咆吼","enchant.stat_2954116742|36507":"配置惡毒療癒","enchant.stat_2954116742|42959":"配置低容忍","enchant.stat_2954116742|56616":"配置絕望時刻","enchant.stat_2954116742|43396":"配置先祖所向","enchant.stat_2954116742|21784":"配置鼓勵裝套","enchant.stat_2954116742|33542":"配置迅捷手指","enchant.stat_2954116742|31373":"配置聲音賦予","enchant.stat_2954116742|27176":"配置內在力量","enchant.stat_2954116742|54148":"配置吞雲吐霧","enchant.stat_2954116742|44573":"配置紀律訓練","enchant.stat_2954116742|60692":"配置迴盪餘焰","enchant.stat_2954116742|57379":"配置面部攻擊","enchant.stat_2954116742|15986":"配置蓄積毒素","enchant.stat_2954116742|16150":"配置鼓舞人心的盟友","enchant.stat_2954116742|54937":"配置復仇之怒","enchant.stat_2954116742|40325":"配置決意","enchant.stat_2954116742|15825":"配置瓦特爾的風暴","enchant.stat_2954116742|30720":"配置熵熱化身","enchant.stat_2954116742|53527":"配置粉碎強擊","enchant.stat_2954116742|33585":"配置不可言喻的連結","enchant.stat_2954116742|16499":"配置殘留低語","enchant.stat_2954116742|1861":"配置塔克司之騎士","enchant.stat_2954116742|31925":"配置守護神器","enchant.stat_2954116742|15443":"配置忍受痛苦","enchant.stat_2954116742|48524":"配置鮮血傳輸","enchant.stat_2954116742|32353":"配置迅捷之爪","enchant.stat_2954116742|43854":"配置萬眾歸一","enchant.stat_2954116742|52191":"配置事件視界","enchant.stat_2954116742|38111":"配置可塑肉體","enchant.stat_2954116742|38969":"配置嫻熟","enchant.stat_2954116742|48581":"配置元素弱點","enchant.stat_2954116742|7395":"配置復仇","enchant.stat_2954116742|40803":"配置冰霜符印","enchant.stat_2954116742|8810":"配置一心多用","enchant.stat_2954116742|19236":"配置投射物屏障","enchant.stat_2954116742|44952":"配置經久耐用","enchant.stat_2954116742|28963":"配置韻律脈輪","enchant.stat_2954116742|13895":"配置精準攻擊","enchant.stat_2954116742|33922":"配置剝離防禦","enchant.stat_2954116742|63451":"配置顱骨衝擊","enchant.stat_2954116742|53941":"配置閃閃發光","enchant.stat_2954116742|62185":"配置驚慌失措","enchant.stat_2954116742|36333":"配置爆裂物強化","enchant.stat_2954116742|25362":"配置衝擊脈輪","enchant.stat_2954116742|9290":"配置生鏽鐵釘","enchant.stat_2954116742|37872":"配置氣場四散","enchant.stat_2954116742|13708":"配置彎曲武器","enchant.stat_2954116742|60764":"配置羽毛箭羽","enchant.stat_2954116742|18959":"配置符文堅盔","enchant.stat_2954116742|26331":"配置嚴冬","enchant.stat_2954116742|9928":"配置擁抱冰霜","enchant.stat_2954116742|52229":"配置球體秘術","enchant.stat_2954116742|30546":"配置電擊之爪","enchant.stat_2954116742|52803":"配置健壯旅人","enchant.stat_2954116742|46696":"配置損害","enchant.stat_2954116742|12750":"配置谷地庇護","enchant.stat_2954116742|17229":"配置無聲守護者","enchant.stat_2954116742|2394":"配置刀鋒亂舞","enchant.stat_2954116742|63074":"配置黑暗侵襲","enchant.stat_2954116742|17762":"配置復仇","enchant.stat_2954116742|4091":"配置左心室","enchant.stat_2954116742|32655":"配置狩獵盟友","enchant.stat_2954116742|30395":"配置野獸嚎叫","enchant.stat_2954116742|21349":"配置迅捷飛狐","enchant.stat_2954116742|5410":"配置引導傳承","enchant.stat_2954116742|51707":"配置強化反應","enchant.stat_2954116742|15606":"配置刺激戰鬥","enchant.stat_2954116742|32976":"配置寶石愛好者","enchant.stat_2954116742|34617":"配置受獵者康納爾","enchant.stat_2954116742|5332":"配置水晶化免疫","enchant.stat_2954116742|39347":"配置粉碎之擊","enchant.stat_2954116742|34316":"配置和河同行","enchant.stat_2954116742|20414":"配置反擊","enchant.stat_2954116742|17725":"配置契合精準","enchant.stat_2954116742|45632":"配置心靈抹除","enchant.stat_2954116742|43939":"配置融化烈焰","enchant.stat_2954116742|19249":"配置祖靈之援","enchant.stat_2954116742|51868":"配置熔岩魔甲","enchant.stat_2954116742|35031":"配置生命脈輪","enchant.stat_2954116742|18086":"配置寒冰之息","enchant.stat_2954116742|47418":"配置守護藥劑","enchant.stat_2954116742|42036":"配置側身擊中","enchant.stat_2954116742|35618":"配置寒霜外衣","enchant.stat_2954116742|35849":"配置動脈增厚","enchant.stat_2954116742|35028":"配置深入其中","enchant.stat_2954116742|51602":"配置隱蔽","enchant.stat_2954116742|41905":"配置掘墓者","enchant.stat_2954116742|3348":"配置靈魂之狼","enchant.stat_2954116742|58894":"配置神主的眷顧","enchant.stat_2954116742|60878":"配置閃電風暴","enchant.stat_2954116742|2344":"配置維度弱點","enchant.stat_2954116742|51891":"配置夢醒","enchant.stat_2954116742|35792":"配置狂怒之血","enchant.stat_2954116742|63830":"配置病痛印記","enchant.stat_2954116742|29762":"配置喉鳴咆哮","enchant.stat_2954116742|10681":"配置防禦姿態","enchant.stat_2954116742|56016":"配置子彈貫穿","enchant.stat_2954116742|63759":"配置疊加毒素","enchant.stat_2954116742|58096":"配置持久咒語","enchant.stat_2954116742|14324":"配置秘能之花","enchant.stat_2954116742|16940":"配置奧術本質","enchant.stat_2954116742|42070":"配置薩卡沃的指引","enchant.stat_2954116742|29881":"配置洶湧野獸","enchant.stat_2954116742|6544":"配置灼熱打擊","enchant.stat_2954116742|32932":"配置伊克羅特之獄炎","enchant.stat_2954116742|49214":"配置惡狼之血","enchant.stat_2954116742|56893":"配置樹叢守護","enchant.stat_2954116742|48699":"配置寒霜行者","enchant.stat_2954116742|1502":"配置魔幻清晰","enchant.stat_2954116742|51820":"配置祖靈導體","enchant.stat_2954116742|25482":"配置壯漢","enchant.stat_2954116742|23221":"配置花式射擊","enchant.stat_2954116742|7782":"配置破裂之針","enchant.stat_2954116742|4931":"配置穩固護盾","enchant.stat_2954116742|2335":"配置時光前推","enchant.stat_2954116742|40292":"配置敏捷之力","enchant.stat_2954116742|17254":"配置法術迅捷","enchant.stat_2954116742|64050":"配置馬拉松跑者","enchant.stat_2954116742|47514":"配置暈眩之擊","enchant.stat_2954116742|13693":"配置冰霜節奏","enchant.stat_2954116742|45777":"配置隱蔽尖刺","enchant.stat_2954116742|52684":"配置侵蝕鎖鏈","enchant.stat_2954116742|7651":"配置一箭穿心","enchant.stat_2954116742|59433":"配置耐力渴求","enchant.stat_2954116742|54805":"配置受阻之力","enchant.stat_2954116742|34531":"配置聖潔","enchant.stat_2954116742|47387":"配置蒼雷看守者","enchant.stat_2954116742|33730":"配置重點引導","enchant.stat_2954116742|52669":"配置烈焰看守者","enchant.stat_2954116742|54990":"配置滲血","enchant.stat_2954116742|11774":"配置春兔","enchant.stat_2954116742|43090":"配置電療","enchant.stat_2954116742|5642":"配置巨獸","enchant.stat_2954116742|63400":"配置元素脈輪","enchant.stat_2954116742|36100":"配置熔岩之爪","enchant.stat_2954116742|37408":"配置止血","enchant.stat_2954116742|44974":"配置冰雹","enchant.stat_2954116742|31724":"配置鋼鐵拖鞋","enchant.stat_2954116742|5703":"配置迴盪雷電","enchant.stat_2954116742|40213":"配置血味","enchant.stat_2954116742|43250":"配置適應皮膚","enchant.stat_2954116742|9020":"配置泰坦殺手","enchant.stat_2954116742|3894":"配置異能之志","enchant.stat_2954116742|17854":"配置逃逸速度","enchant.stat_2954116742|43633":"配置活力統治者","enchant.stat_2954116742|53921":"配置堅不可摧","enchant.stat_2954116742|61026":"配置結晶血肉","enchant.stat_2954116742|58817":"配置砲火打擊","enchant.stat_2954116742|16142":"配置深度冷凍","enchant.stat_2954116742|36931":"配置連續攻擊","enchant.stat_2954116742|8916":"配置猛擊野獸","enchant.stat_2954116742|17029":"配置捕刃者","enchant.stat_2954116742|24753":"配置精準果斷","enchant.stat_2954116742|35369":"配置能量投入","enchant.stat_2954116742|51129":"配置堆砌","enchant.stat_2954116742|56388":"配置強化士氣","enchant.stat_2954116742|30748":"配置受控混沌","enchant.stat_2954116742|49984":"配置魔刃","enchant.stat_2954116742|9323":"配置渴望屠殺","enchant.stat_2954116742|39568":"配置巨著","enchant.stat_2954116742|4547":"配置超然韌性","enchant.stat_2954116742|17150":"配置將軍的束縛","enchant.stat_2954116742|51169":"配置靈魂綻放","enchant.stat_2954116742|45874":"配置雜草叢生","enchant.stat_2954116742|55817":"配置煉金之油","enchant.stat_2954116742|24766":"配置偏執","enchant.stat_2954116742|65016":"配置熊熊烈火","enchant.stat_2954116742|59214":"配置命運終結","enchant.stat_2954116742|3688":"配置活力","enchant.stat_2954116742|32071":"配置原始成長","enchant.stat_2954116742|50884":"配置原始震擊","enchant.stat_2954116742|22726":"配置風暴之責","enchant.stat_2954116742|13844":"配置危境增長","enchant.stat_2954116742|38459":"配置混亂攻擊","enchant.stat_2954116742|28613":"配置震天哭喊","enchant.stat_2954116742|9863":"配置伊澤洛之騎士","enchant.stat_2954116742|63431":"配置偷取毒素","enchant.stat_2954116742|62034":"配置稜鏡守護","enchant.stat_2954116742|94":"配置高效獵殺","enchant.stat_2954116742|32507":"配置刀刀見骨","enchant.stat_2954116742|29288":"配置致命祈願","enchant.stat_2954116742|10774":"配置屹立不搖","enchant.stat_2954116742|25620":"配置肉塊回收","enchant.stat_2954116742|31433":"配置催化","enchant.stat_2954116742|16816":"配置精確射擊","enchant.stat_2954116742|338":"配置祈願上限","enchant.stat_2954116742|57921":"配置狼嚎","enchant.stat_2954116742|42714":"配置千刀萬剮","enchant.stat_2954116742|46683":"配置承傳力量","enchant.stat_2954116742|56237":"配置增強攻擊","enchant.stat_2954116742|8607":"配置拉維安加之酒","enchant.stat_2954116742|58426":"配置口袋藏沙","enchant.stat_2954116742|37846":"配置光明壁壘","enchant.stat_2954116742|43791":"配置激勵圖樣","enchant.stat_2954116742|2843":"配置容錯裝置","enchant.stat_2954116742|48925":"配置月之祝福","enchant.stat_2954116742|47853":"配置曼巴之羈絆","enchant.stat_2954116742|4331":"配置引領之手","enchant.stat_2954116742|58215":"配置血咒儀式","enchant.stat_2954116742|2397":"配置最後一博","enchant.stat_2954116742|37514":"配置迴旋擊","enchant.stat_2954116742|24483":"配置直球進攻","enchant.stat_2954116742|49740":"配置碎裂水晶","enchant.stat_2954116742|15083":"配置能量傳導","enchant.stat_2954116742|12906":"配置待宰羔羊","enchant.stat_2954116742|24087":"配置永恆灌注","enchant.stat_2954116742|14211":"配置粉碎裝置","enchant.stat_2954116742|20008":"配置釋放火焰","enchant.stat_2954116742|63739":"配置蓬勃痕跡","enchant.stat_2954116742|8273":"配置無限循環","enchant.stat_2954116742|37967":"配置沙漠之蔑","enchant.stat_2954116742|36623":"配置恢復期","enchant.stat_2954116742|51446":"配置皮革綁縛護手","enchant.stat_2954116742|10499":"配置靈能保護","enchant.stat_2954116742|50715":"配置冰凍上限","enchant.stat_2954116742|31326":"配置緩慢燃燒","enchant.stat_2954116742|63031":"配置榮耀期盼","enchant.stat_2954116742|17696":"配置增幅血肉","enchant.stat_2954116742|32448":"配置防震","enchant.stat_2954116742|56488":"配置斜擦偏斜","enchant.stat_2954116742|4985":"配置扭轉局勢","enchant.stat_2954116742|45177":"配置真實打擊","enchant.stat_2954116742|40985":"配置強化痕跡","enchant.stat_2954116742|47560":"配置多重箭矢","enchant.stat_2954116742|62803":"配置木林祝福","enchant.stat_2954116742|24491":"配置祈願迴響","enchant.stat_2954116742|27513":"配置物質固化","enchant.stat_2954116742|53187":"配置總督軍暴徒","enchant.stat_2954116742|28892":"配置原始怒火","enchant.stat_2954116742|4810":"配置腥紅堅毅","enchant.stat_2954116742|42032":"配置升溫混亂","enchant.stat_2954116742|33400":"配置回響招架","enchant.stat_2954116742|42354":"配置致盲閃光","enchant.stat_2954116742|31745":"配置封鎖","enchant.stat_2954116742|9652":"配置癒合偏斜","enchant.stat_2954116742|26926":"配置亡靈統治者","enchant.stat_2954116742|56063":"配置殘留恐懼","enchant.stat_2954116742|4447":"配置鎖定動機","enchant.stat_2954116742|20558":"配置部族之上","enchant.stat_2954116742|2745":"配置高貴之狼","enchant.stat_2954116742|59070":"配置恆久統治者","enchant.stat_2954116742|35046":"配置神幻雪崩","enchant.stat_2954116742|20511":"配置火化嚎叫","enchant.stat_2954116742|38965":"配置灌注上限","enchant.stat_2954116742|57785":"配置受訓哨戒塔","enchant.stat_2954116742|27434":"配置風暴統治者","enchant.stat_2954116742|5594":"配置衰老詛咒","enchant.stat_2954116742|50392":"配置殘忍力量","enchant.stat_2954116742|25361":"配置堅定延伸","enchant.stat_2954116742|61104":"配置撼敵創傷","enchant.stat_2954116742|32799":"配置迷人陪伴","enchant.stat_2954116742|33229":"配置流血切口","enchant.stat_2954116742|22811":"配置野貓","enchant.stat_2954116742|32128":"配置時間之流","enchant.stat_2954116742|57617":"配置變形打擊","enchant.stat_2954116742|47420":"配置消耗軍團","enchant.stat_2954116742|12822":"配置可適應攻擊","enchant.stat_2954116742|17825":"配置戰術性撤退","enchant.stat_2954116742|23244":"配置賞金獵人","enchant.stat_2954116742|1420":"配置眩旋橫掃","enchant.stat_2954116742|50239":"配置啞風敏捷","enchant.stat_2954116742|59938":"配置元素對抗","enchant.stat_2954116742|14602":"配置專精射擊","enchant.stat_2954116742|15991":"配置閃電的化身","enchant.stat_2954116742|15114":"配置無限生長","enchant.stat_2954116742|35417":"配置飛龍之息","enchant.stat_2954116742|40687":"配置以身作則","enchant.stat_2954116742|49356":"配置虛空的第一準則","enchant.stat_2954116742|3663":"配置岡姆之祝","enchant.stat_2954116742|59438":"配置生命之流","enchant.stat_2954116742|42347":"配置視野脈輪","enchant.stat_2954116742|11392":"配置熔火生命體","enchant.stat_2954116742|8957":"配置暗黑右手","enchant.stat_2954116742|63579":"配置氣勢","enchant.stat_2954116742|42981":"配置殘忍手段","enchant.stat_2954116742|59657":"配置守護者的初次教誨","enchant.stat_2954116742|26104":"配置靈魂之龍","enchant.stat_2954116742|52180":"配置受訓偏斜","enchant.stat_2954116742|26479":"配置穩當決心","enchant.stat_2954116742|43584":"配置閃焰","enchant.stat_2954116742|28408":"配置激發仇恨","enchant.stat_2954116742|39884":"配置灼熱高溫","enchant.stat_2954116742|60404":"配置絕佳機會","enchant.stat_2954116742|37302":"配置遏制","enchant.stat_2954116742|60992":"配置滋養的守衛者","enchant.stat_2954116742|30562":"配置內在信仰","enchant.stat_2954116742|21213":"配置塔斯的西瑞爾之光","enchant.stat_2954116742|53185":"配置冬鴞","enchant.stat_2954116742|17303":"配置實用軍械","enchant.stat_2954116742|22532":"配置恐懼癱瘓","enchant.stat_2954116742|33887":"配置全面齊射","enchant.stat_2954116742|38570":"配置破壞者","enchant.stat_2954116742|65243":"配置無微不至","enchant.stat_2954116742|1506":"配置痕跡吸引","enchant.stat_2954116742|7128":"配置危險綻放","enchant.stat_2954116742|24764":"配置灌注力量","enchant.stat_2954116742|43944":"配置聚能之界","enchant.stat_2954116742|59781":"配置死亡的化身","enchant.stat_2954116742|39911":"配置狂亂延伸","enchant.stat_2954116742|55847":"配置冰牆","enchant.stat_2954116742|22626":"配置無可修復","enchant.stat_2954116742|35743":"配置斯卡沃之羽","enchant.stat_2954116742|48734":"配置嗥猿","enchant.stat_2954116742|33216":"配置深層創傷","enchant.stat_2954116742|48617":"配置獵手","enchant.stat_2954116742|7449":"配置斷片","enchant.stat_2954116742|35560":"配置任你指揮","enchant.stat_2954116742|2138":"配置瘋狂漩渦","enchant.stat_2954116742|372":"配置隔熱","enchant.stat_2954116742|25753":"配置炽焰武臂","enchant.stat_2954116742|53131":"配置圖克哈瑪之酒","enchant.stat_2954116742|24736":"配置奇術之騎士","enchant.stat_2954116742|34478":"配置毒蛇之羈絆","enchant.stat_2954116742|29306":"配置思維脈輪","enchant.stat_2954116742|20388":"配置再生血肉","enchant.stat_2954116742|7302":"配置迴盪脈衝","enchant.stat_2954116742|65256":"配置廣域覆蓋","enchant.stat_2954116742|31364":"配置原始守護","enchant.stat_2954116742|42045":"配置暴風雪御法者","enchant.stat_2954116742|35477":"配置遠距離射手","enchant.stat_2954116742|52245":"配置遙遠幻夢者","enchant.stat_2954116742|8782":"配置強化灌注","enchant.stat_2954116742|9535":"配置海盜兇殘","enchant.stat_2954116742|31773":"配置復行統治者","enchant.stat_2954116742|2645":"配置碎顱者","enchant.stat_2954116742|26356":"配置準備引爆","enchant.stat_2954116742|25211":"配置衰退阻礙","enchant.stat_2954116742|18485":"配置不穩定連結","enchant.stat_2954116742|45013":"配置終結之擊","enchant.stat_2954116742|11886":"配置暈眩累積","enchant.stat_2954116742|54640":"配置緊縮","enchant.stat_2954116742|3188":"配置復仇","enchant.stat_2954116742|51105":"配置靈魂連結","enchant.stat_2954116742|27779":"配置狂颮之主","enchant.stat_2954116742|53566":"配置打帶跑","enchant.stat_2954116742|23736":"配置隨興掃射","enchant.stat_2954116742|14258":"配置魁儡大師機率","enchant.stat_2954116742|64659":"配置持續恩惠","enchant.stat_2954116742|22817":"配置無免殘破","enchant.stat_2954116742|60464":"配置搧風點火","enchant.stat_2954116742|21251":"配置群集復甦","enchant.stat_2954116742|57471":"配置蹲守","enchant.stat_2954116742|33240":"配置恐懼領主","enchant.stat_2954116742|48774":"配置繃緊肌肉","enchant.stat_2954116742|34308":"配置個人風格","enchant.stat_2954116742|54031":"配置大野豬","enchant.stat_2954116742|56767":"配置電光目眩","enchant.stat_2954116742|23907":"配置冰風暴","enchant.stat_2954116742|34541":"配置活力偏斜","enchant.stat_2954116742|13515":"配置風暴行者","enchant.stat_2954116742|56988":"配置電氣之血","enchant.stat_2954116742|42103":"配置恆久偏斜","enchant.stat_2954116742|14294":"配置獻祭鮮血","enchant.stat_2954116742|10612":"配置寒霜化身","enchant.stat_2954116742|59387":"配置力量灌注","enchant.stat_2954116742|45329":"配置延遲危險","enchant.stat_2954116742|55450":"配置集會結成","enchant.stat_2954116742|1603":"配置風暴驅動","enchant.stat_2954116742|35918":"配置無私奉獻","enchant.stat_2954116742|48649":"配置絕緣獸皮","enchant.stat_2954116742|34425":"配置精確易爆","enchant.stat_2954116742|7847":"配置傳說公鹿","enchant.stat_2954116742|1448":"配置靈貓之羈絆","enchant.stat_2954116742|7338":"配置貶抑","enchant.stat_2954116742|4544":"配置遠古蝮蛇","enchant.stat_2954116742|12245":"配置縱火者","enchant.stat_2954116742|48215":"配置爆頭","enchant.stat_2954116742|45751":"配置可怖重盾","enchant.stat_2954116742|46124":"配置秘術痕跡","enchant.stat_2954116742|26563":"配置骸骨連鎖","enchant.stat_2954116742|50673":"配置避免偏斜","enchant.stat_2954116742|24721":"配置凍凍腦","enchant.stat_2954116742|42760":"配置穩定脈輪","enchant.stat_2954116742|36630":"配置切割","enchant.stat_2954116742|32543":"配置暢通無阻","enchant.stat_2954116742|2134":"配置劇毒耐性","enchant.stat_2954116742|13482":"配置肺部破壞","enchant.stat_2954116742|47088":"配置禁錮他們","enchant.stat_2954116742|45370":"配置怒牛","enchant.stat_2954116742|10169":"配置無束","enchant.stat_2954116742|261":"配置劇毒泥漿","enchant.stat_2954116742|20032":"配置反覆無常","enchant.stat_2954116742|60273":"配置滯礙險阻","enchant.stat_2954116742|27704":"配置先祖優雅","enchant.stat_2954116742|64525":"配置易攻目標","enchant.stat_2954116742|23764":"配置交流電","enchant.stat_2954116742|52257":"配置擁抱導電","enchant.stat_2954116742|7275":"配置觸電曝曬","enchant.stat_2954116742|10500":"配置目眩格擋","enchant.stat_2954116742|27761":"配置反擊姿態","enchant.stat_2954116742|5335":"配置閃亮幻象","enchant.stat_2954116742|31955":"配置福爾的守護","enchant.stat_2954116742|32721":"配置干擾目標","enchant.stat_2954116742|52568":"配置鴞之羈絆","enchant.stat_2954116742|34553":"配置鼓舞領導","enchant.stat_2954116742|40117":"配置尖刺護甲","enchant.stat_2954116742|13489":"配置堅不可破","enchant.stat_2954116742|2814":"配置工匠之焰","enchant.stat_2954116742|9009":"配置回歸自然","enchant.stat_2954116742|50023":"配置振奮宏偉","enchant.stat_2954116742|49150":"配置精確祈願","enchant.stat_2954116742|53265":"配置自然之噬","enchant.stat_2954116742|38329":"配置寒霜噬咬","enchant.stat_2954116742|29800":"配置感電上限","enchant.stat_2954116742|64650":"配置警覺躲避","enchant.stat_2954116742|5686":"配置禦寒","enchant.stat_2954116742|4661":"配置激昂之首","enchant.stat_2954116742|60619":"配置飛龍鱗片","enchant.stat_2954116742|41033":"配置至高奉獻","enchant.stat_2954116742|9328":"配置巨熊之靈","enchant.stat_2954116742|64415":"配置粉碎目眩","enchant.stat_2954116742|33852":"配置冽風","enchant.stat_2954116742|28542":"配置熔岩者的禮物","enchant.stat_2954116742|8397":"配置賦能遺軍","enchant.stat_2954116742|41935":"配置巨熊獸皮","enchant.stat_2954116742|14265":"配置火占師","enchant.stat_2954116742|61309":"配置紅刃紀律","enchant.stat_2954116742|4579":"配置無礙嚴寒","enchant.stat_2954116742|12998":"配置暖心","enchant.stat_2954116742|8896":"配置敏捷衝刺者","enchant.stat_2954116742|56493":"配置敏捷演替","enchant.stat_2954116742|13524":"配置永恆榮耀","enchant.stat_2954116742|62237":"配置斯卡沃之爪","enchant.stat_2954116742|20251":"配置分裂地面","enchant.stat_2954116742|10727":"配置鼓舞詠唱","enchant.stat_2954116742|9896":"配置停頓心跳","enchant.stat_2954116742|64770":"配置風暴先知．摩根娜","enchant.stat_2954116742|55308":"配置彈弩射擊","enchant.stat_2954116742|37619":"配置火焰節奏","enchant.stat_2954116742|62963":"配置火焰行者","enchant.stat_2954116742|44293":"配置加速屏障","enchant.stat_2954116742|46182":"配置劇烈劑量","enchant.stat_2954116742|62455":"配置掌旗手","enchant.stat_2954116742|51867":"配置終結","enchant.stat_2954116742|32151":"配置結晶抗性","enchant.stat_2954116742|50498":"配置頭腦風暴","enchant.stat_2954116742|19546":"配置有利形勢","enchant.stat_2954116742|52348":"配置鑿刻大地","enchant.stat_2954116742|20495":"配置黑暗無序","enchant.stat_2954116742|52764":"配置神秘盛怒","enchant.stat_1967051901":"裝填額外1發弩箭","enchant.stat_2954116742|59208":"配置瘋狂鬥士","enchant.stat_2954116742|56112":"配置熄滅吐息","enchant.stat_2954116742|23630":"配置自焚","enchant.stat_2954116742|32858":"配置驚懼工匠之藥劑","enchant.stat_2954116742|28441":"配置狂亂揮擊","enchant.stat_2954116742|12964":"配置獨行戰士","enchant.stat_2954116742|44753":"配置和火合一","enchant.stat_2954116742|53367":"配置衛道之符","enchant.stat_2954116742|39567":"配置獨創","enchant.stat_2954116742|55131":"配置輕快腳步","enchant.stat_2954116742|14383":"配置瀰漫的","enchant.stat_2954116742|56860":"配置堅決反擊","enchant.stat_2954116742|54814":"配置草根指揮官","enchant.stat_2954116742|62431":"配置法術","enchant.stat_2954116742|30408":"配置效率裝置","enchant.stat_2954116742|63541":"配置輕易擺脫","enchant.stat_2954116742|31129":"配置一生之友","enchant.stat_2306002879":"增加#%地圖內找到的物品稀有度","enchant.stat_2017682521":"增加#%地圖內的怪物群大小","enchant.stat_3873704640":"增加#%地圖含有的魔法怪物","enchant.stat_3793155082":"增加#%地圖含有的稀有怪物數量","rune.stat_2926029365":"命定: #最大魔力","rune.stat_2280525771":"命定: #最大生命","rune.stat_3523867985":"增加#%護甲值、閃避和能量護盾","rune.stat_1509134228":"增加#%物理傷害","rune.stat_1039491398":"命定: 增加#%完全破甲的效果","rune.stat_3372524247":"#%火焰抗性","rune.stat_1671376347":"#%閃電抗性","rune.stat_4220027924":"#%冰冷抗性","rune.stat_2430860292":"命定: 增加#%你所施加之感電的幅度","rune.stat_3336890334":"附加#至#閃電傷害","rune.stat_3299347043":"#最大生命","rune.stat_2923486259":"#%混沌抗性","rune.stat_789117908":"增加#%魔力回復率","rune.stat_2310741722":"增加#%藥劑的生命和魔力恢復","rune.stat_2901986750":"#%全元素抗性","rune.stat_1050105434":"#最大魔力","rune.stat_1817052494":"命定: 增加#%冰凍累積","rune.stat_1037193709":"附加#至#冰冷傷害","rune.stat_836936635":"每秒回復#%生命","rune.stat_1857162058":"命定: 增加#%點燃幅度","rune.stat_709508406":"附加#至#火焰傷害","rune.stat_328541901":"#點智慧","rune.stat_4080418644":"#點力量","rune.stat_3261801346":"#點敏捷","rune.stat_915769802":"暈眩門檻#","rune.stat_731403740":"獲得等同於#%傷害的全元素額外傷害","rune.stat_1712188793":"命定: 當你獲得充能時，有#%機率獲得額外一顆隨機能量球","rune.stat_387439868":"增加#%攻擊元素傷害","rune.stat_1586906534":"命定: 增加#%最大魔力","rune.stat_2694482655":"#%的暴擊傷害加成","rune.stat_3738367433":"命定: 攻擊附加#至#物理傷害","rune.stat_2246411426":"命定: 增加#%最大生命","rune.stat_3823333703":"命定: 增加#%對受禁錮敵人的傷害","rune.stat_791928121":"增加#%暈眩累積","rune.stat_669069897":"以#%物理傷害偷取魔力","rune.stat_2748665614":"增加#%最大魔力","rune.stat_55876295":"以#%物理傷害偷取生命","rune.stat_2077615515":"增加#%對稀有或傳奇敵人的攻擊傷害","rune.stat_243313994":"命定: 全部攻擊技能等級#","rune.stat_232299587":"命定: 增加#%冷卻時間恢復率","rune.stat_210067635":"增加#%攻擊速度 (部分)","rune.stat_859085781":"命定: #%攻擊的暴擊機率","rune.stat_691932474":"#命中值 (部分)","rune.stat_2561960218":"命定: #%技能魔力消耗轉換為生命消耗","rune.stat_1368271171":"每個被擊殺的敵人，獲得#魔力","rune.stat_1981392722":"命定: 每秒回復#%生命","rune.stat_3695891184":"每個被擊殺的敵人，獲得#生命","rune.stat_2418344131":"命定: 增加#%投射物傷害","rune.stat_201332984":"可以骰出射手詞綴","rune.stat_124131830":"全部法術技能等級#","rune.stat_975988108":"命定: 統治者增益效果恢復期加快#%","rune.stat_2250533757":"增加#%移動速度","rune.stat_681332047":"增加#%攻擊速度","rune.stat_165746512":"命定: 增加#%你身上的減益效果緩速程度","rune.stat_839375491":"命定: 召喚物的復甦速度加快#%","rune.stat_1805633363":"召喚物技能增加#%保留效用","rune.stat_3308150554":"命定: 攻擊附加#至#火焰傷害","rune.stat_4064396395":"此武器的攻擊穿透#%的元素抗性","rune.stat_2974417149":"增加#%法術傷害","rune.stat_3990135792":"命定: 法術暴擊時，破壞等同於#%造成的物理傷害的護甲","rune.stat_1631975646":"命定: 增加#%投射物速度","rune.stat_1963398329":"可以有#個額外工藝詞綴","rune.stat_3885405204":"弓的攻擊額外發射#支箭矢","rune.stat_3412619569":"命定: 變形期間增加#%傷害","rune.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","rune.stat_1482283017":"命定: 裂縫技能+#上限","rune.stat_3032590688":"攻擊附加#至#物理傷害","rune.stat_3898665772":"命定: 增加#%殺死敵人時掉落的金幣數量","rune.stat_3917489142":"增加#%找到的物品稀有度","rune.stat_726496846":"鑲嵌在此物品中的魔偶獲得其命定詞綴的加成效果","rune.stat_1134865274":"命定: #%至全部技能的品質","rune.stat_1933674044":"摧毀一件物品上所有的增幅插槽以創造一個珠寶插槽","rune.stat_4254029169":"命定: 主要技能增加#%保留效用","rune.stat_3132681620":"可以骰出時空術師詞綴","rune.stat_3398787959":"獲得等同於傷害#%的額外混沌傷害","rune.stat_983749596":"增加#%最大生命","rune.stat_635535560":"命定: 獲得等同於傷害#%的額外物理傷害","rune.stat_263495202":"增加#%消耗效用","rune.stat_718638445":"允許後綴#","rune.stat_90012347":"對感電的敵人附加#至#閃電傷害","rune.stat_3448627618":"命定: #%冰冷抗性","rune.stat_3788647247":"命定: #%最大閃電抗性","rune.stat_3984865854":"增加#%精魂","rune.stat_1611856026":"命定: 增加#%召喚物的號令技能冷卻時間恢復率","rune.stat_3040571529":"增加#%偏斜值","rune.stat_2352183092":"命定: 當你的盟友位於你的存在範圍內時，增加#%魔力回復速率","rune.stat_234296660":"增加#%盟友造成的傷害","rune.stat_2709367754":"近戰擊中時，獲得#層盛怒","rune.stat_4065951768":"增加#%植物技能的持續時間","rune.stat_3793026369":"命定: 植物在首次進入你的存在範圍時有#%機率立即過度生長","rune.stat_2913012734":"#%需求轉換為智慧","rune.stat_2729035954":"命定: 盟友技能增加#%保留效用","rune.stat_542243093":"命定: 增加#%戰吼冷卻時間恢復率","rune.stat_830161081":"增加#%符文保護","rune.stat_2269618934":"命定: 獲得等同於#%最大生命的額外最大符文保護","rune.stat_280731498":"增加#%範圍效果","rune.stat_3227486464":"命定: 增加#%你產生的痕跡效果","rune.stat_2353576063":"增加#%詛咒幅度","rune.stat_2546200564":"命定: 增加#%敵人身上的元素異常狀態持續時間","rune.stat_782230869":"增加#%你所施加之非傷害型異常狀態的幅度","rune.stat_3351086592":"命定: #%混沌抗性","rune.stat_1228682002":"當你獲得一顆耐力球時，有#%機率獲得一顆額外的耐力球","rune.stat_2339851060":"命定: #最大耐力球數量","rune.stat_4221147896":"命定: 增加#%暴擊傷害加成","rune.stat_3537994888":"當你獲得一顆暴擊球時，有#%機率獲得一顆額外的暴擊球","rune.stat_737908626":"增加#%法術暴擊率","rune.stat_3435915371":"命定: 增加#%精魂保留效用","rune.stat_610569665":"每2級#精魂","rune.stat_53045048":"#閃避值 (部分)","rune.stat_2704225257":"#精魂","rune.stat_4052037485":"#最大能量護盾 (部分)","rune.stat_217649179":"命定: 增加#%詛咒幅度","rune.stat_3484657501":"#護甲值 (部分)","rune.stat_3407849389":"減少#%你身上的詛咒效果","rune.stat_458438597":"生命值所受的#%傷害由魔力扣除","rune.stat_3373098634":"命定: 痕跡可從#%更遠距離撿拾","rune.stat_2942439603":"技能有#%的機率不會移除能量球，但依然會視為將其消耗","rune.stat_770672621":"召喚物增加#%最大生命","rune.stat_3291917242":"命定: 當你使用護符時，有#%機率不消耗充能","rune.stat_3198163869":"渡鴉所觸","rune.stat_2100249038":"命定: #%最大生命轉換為能量護盾","rune.stat_3175163625":"增加#%殺死敵人時掉落的金幣數量","rune.stat_457982334":"命定: 增加#%全域護甲、閃避、和能量護盾","rune.stat_774059442":"#最大符文保護","rune.stat_2336012075":"命定: 增加#%魔力消耗效用","rune.stat_1927467683":"可以骰出靈魂詞綴","rune.stat_3909696841":"命定: 拾取元素灌注時，有#%機率獲得額外一個同類型的元素灌注","rune.stat_2891184298":"增加#%施法速度","rune.stat_532897212":"命定: 貧魔狀態時，增加#%魔力消耗效用","rune.stat_921688168":"命定: #最大暴擊球數量","rune.stat_1597408611":"命定: 抵禦偏斜擊中的#%傷害","rune.stat_3972229254":"#%的護甲值也會套用至混沌傷害","rune.stat_2011656677":"增加#%中毒持續時間","rune.stat_3278136794":"獲得等同於傷害#%的額外閃電傷害","rune.stat_1755296234":"目標可同時受到你的#個中毒影響","rune.stat_1570901920":"命定: 獲得等同於#%物理傷害的額外混沌傷害","rune.stat_3981240776":"#精魂","rune.stat_1693515857":"每失去十分之一魔力，即獲得等同於#%傷害的額外物理傷害","rune.stat_1382805233":"移動時增加#%偏斜率","rune.stat_953010920":"命定: #%全元素抗性","rune.stat_1381474422":"增加#%你所施加之傷害型異常狀態的幅度","rune.stat_2986637363":"命定: 增加#%敵人身上的傷害型異常狀態持續時間","rune.stat_3107707789":"衝刺時增加#%移動速度","rune.stat_4129869957":"命定: 增加#%耐力球、狂怒球、以及暴擊球的持續時間","rune.stat_2134854700":"命定: 敵人擊中你的傷害有#%機率視為帶來厄運","rune.stat_2481353198":"增加#%格擋率 (部分)","rune.stat_1756854510":"命定: 增加#%暈眩恢復","rune.stat_1555237944":"當你獲得一顆能量球時，有#%機率獲得一顆額外的能量球","rune.stat_820939409":"攻擊每擊中一名敵人，獲得#魔力","rune.stat_2797971005":"攻擊每擊中一名敵人，獲得#生命","rune.stat_386720106":"獲得等同於#%最大生命的額外最大符文保護","rune.stat_3742865955":"增加#%召喚物的號令技能造成的傷害","rune.stat_1978899297":"#%最大全元素抗性","rune.stat_1528013281":"命定: 投射物分裂時有#%機率發射1個額外投射物","rune.stat_1549287843":"投射物有#%機率會分裂","rune.stat_1479161975":"命定: 生命值所受的#%傷害由魔力扣除","rune.stat_1728593484":"命定: 增加#%召喚物造成的傷害","rune.stat_1496740334":"#%需求轉換為敏捷","rune.stat_1433756169":"召喚物獲得等同於其物理傷害#%的額外閃電傷害","rune.stat_763465498":"命定: 增加#%護符充能獲取","rune.stat_1984310483":"增加#%你詛咒的敵人所承受傷害","rune.stat_3854332662":"命定: 增加#%詛咒範圍效果","rune.stat_103837384":"命定: 近期每因為擊中損失#%最大符文保護，即獲得1%更多符文保護回復率，最多100%","rune.stat_624954515":"增加#%命中值","rune.stat_602344904":"鑲嵌時，轉化所有冰冷和閃電詞綴為同階級的火焰詞綴","rune.stat_2502507413":"命定: 增加#%火焰傷害","rune.stat_1004011302":"增加#%冷卻時間恢復率","rune.stat_2663359259":"增加#%戰吼計算的總強度","rune.stat_155735928":"命定: 增加#%生成的榮耀","rune.stat_2505884597":"獲得等同於傷害#%的額外冰冷傷害","rune.stat_258119672":"閃避翻滾距離#公尺","rune.stat_851475033":"命定: 若你近期未閃避翻滾，增加#%護甲值","rune.stat_554899692":"#護符欄位（全域）","rune.stat_3286003349":"命定: 技能上限+#","rune.stat_3311629379":"命定: 變形期間增加#%暴擊機率","rune.stat_2463230181":"#%滿溢機率發射額外一枚箭矢","rune.stat_3842722415":"命定: 衝刺時增加#%移動速度","rune.stat_3128773415":"你的速度在衝刺時不受緩速影響","rune.stat_649025131":"增加#%貧血狀態時，移動速度","rune.stat_2390027291":"鑲嵌時，轉化所有火焰和閃電詞綴為同階級的冰冷詞綴","rune.stat_144568384":"命定: 你變形期間，增加#%技能速度","rune.stat_2233558630":"命定: 增加#%冰冷傷害","rune.stat_2910761524":"法術技能有#%機率發射額外2個投射物","rune.stat_807013157":"命定: 每1盛怒同時增加#%法術傷害","rune.stat_831559873":"命定: 增加#%獲得的守護","rune.stat_1083521623":"命定: 增加#%護甲值破壞","rune.stat_1963589548":"每4秒獲得等同於#%最大符文保護的守護，持續2秒","rune.stat_2448633171":"所受傷害的#%會穿透能量護盾","rune.stat_3294435116":"命定: #%閃電抗性","rune.stat_3166958180":"增加#%你所施加之流血的幅度","rune.stat_3666934677":"增加#%獲得的經驗","rune.stat_3144895835":"命定: 增加#%你身上的流血幅度","rune.stat_3377888098":"增加#%技能效果持續時間","rune.stat_864484981":"命定: 暫時召喚物技能具有 # 召出召喚物上限","rune.stat_1342402057":"命定: 召喚物技能增加#%保留效用","rune.stat_1181501418":"#層最大盛怒","rune.stat_2916861134":"當你獲得一顆狂怒球時，有#%機率獲得一顆額外的狂怒球","rune.stat_553018427":"增加#%號令技能的魔力消耗效用","rune.stat_1433896639":"鑲嵌時，轉化所有火焰和冰冷詞綴為同階級的閃電詞綴","rune.stat_1998951374":"處於你存在範圍中的友方增加#%攻擊速度","rune.stat_3015669065":"獲得等同於傷害#%的額外火焰傷害","rune.stat_2589309582":"命定: 增加#%閃電傷害","rune.stat_2339757871":"增加#%能量護盾充能率","rune.stat_1299166504":"命定: 捷光環技能增加#%保留效用","rune.stat_3414796717":"命定: 增加#%攻擊速度","rune.stat_4258524206":"擊中時有#%機率額外累積一個連擊","rune.stat_970213192":"增加#%技能速度","rune.stat_1419386315":"命定: 獲得等同於最大能量護盾#%的額外異常狀態門檻","rune.stat_2001460689":"命定: 獲得等同於最大能量護盾#%的額外暈眩門檻","rune.stat_1350120957":"命定: 詛咒啟動速度加快#%","rune.stat_153777645":"增加#%詛咒範圍效果","rune.stat_3986710072":"命定: #最大狂怒球數量","rune.stat_3091578504":"召喚物增加#%攻擊和施法速度","rune.stat_4095671657":"#%最大火焰抗性","rune.stat_834058335":"命定: 增加#%召喚物移動速度","rune.stat_101878827":"增加#%存在範圍的範圍效果","rune.stat_3617669804":"獲得#%傷害的額外隨機元素傷害","rune.stat_4042480703":"命定: #%最大冰冷抗性","rune.stat_3734640451":"對冰緩敵人附加#至#冰冷傷害","rune.stat_1556124492":"#%需求轉換為力量","rune.stat_2650263616":"來自藥劑的#%生命回復會套用至符文保護","rune.stat_986696689":"命定: 增加#%藥劑的生命恢復","rune.stat_1279298634":"命定: 增加#%你身上的非傷害型異常狀態效果","rune.stat_2547063279":"可以骰出衰敗詞綴","rune.stat_1250712710":"處於你存在範圍中的友方增加#%暴擊率","rune.stat_2453678274":"命定: 增加#%十字弓裝填速度","rune.stat_538981065":"擲彈有#%機率啟動第二次","rune.stat_2051864330":"命定: 增加#%生命回復率","rune.stat_3544800472":"增加#%元素異常狀態門檻","rune.stat_1770091046":"可以骰出狂戰詞綴","rune.stat_3816212813":"命定: 近戰擊中時，獲得#層盛怒","rune.stat_408302348":"命定: #%最大火焰抗性","rune.stat_1676950499":"可骰出毀滅詞綴","rune.stat_627339348":"對點燃敵人的攻擊附加#至#火焰傷害","rune.stat_3143918757":"增加#%生成的榮耀","rune.stat_757050353":"#至#點閃電荊棘傷害","rune.stat_3266426611":"命定: 增加#%荊棘傷害","rune.stat_315791320":"光環技能增加#%幅度","rune.stat_4012965551":"命定: 鬥旗技能增加#%光環幅度","rune.stat_1799351208":"命定: 處於你的存在範圍中的友方每秒回復#%最大生命","rune.stat_2616640048":"擊中敵人時，在20秒內獲得等同於敵人強度的最大附加冰冷傷害，最高總計#","rune.stat_2703838669":"每15精魂增加#%移動速度，上限為40%。\n除套用至衝刺的外其他移動速度詞墜將失效","rune.stat_1995345015":"獲得等同於此武器最大傷害#%的最大符文保護","rune.stat_2023107756":"擊殺時恢復#%生命","rune.stat_310945763":"增加#%生命消耗效用","rune.stat_3837226732":"命定: 當擁有失去的符文保護時增加#%攻擊速度","rune.stat_2608793552":"攻擊會破壞等同於#%最大符文保護的護甲","rune.stat_3151560620":"你存在範圍中每有一種盟友即增加#%傷害","rune.stat_1879206848":"增加#%完全破甲的效果","rune.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","rune.stat_3057012405":"處於你存在範圍中的友方增加#%暴擊傷害加成","rune.stat_666077204":"增加#%盟友的攻擊速度","rune.stat_1777925108":"命定: 當你的盟友位於你的存在範圍內時，增加#%攻擊速度","rune.stat_2392260628":"增加#%符文保護回復率","rune.stat_2420303482":"命定: 每秒回復#點符文保護","rune.stat_1030153674":"擊殺時恢復#%魔力","rune.stat_416040624":"獲得等同於最大能量護盾#%的額外暈眩門檻","rune.stat_540694930":"你處於貧符文保護狀態時，存在範圍內的召喚物獲得猛攻","rune.stat_2691854696":"命定: 若你的符文保護近期被傷害\n敵人擊中你的傷害很不幸","rune.stat_1396011622":"命定: 若你近期有造成暴擊，增加#%符文保護回復率","rune.stat_674141348":"命定: 變形期間增加#%攻擊傷害","rune.stat_3398301358":"獲得等同於最大能量護盾#%的額外異常狀態門檻","rune.stat_3145796865":"來自回復的魔力恢復也會套用於符文保護","rune.stat_762761075":"#%更少魔力回復率","rune.stat_1999910726":"增加#%你產生的痕跡效果","rune.stat_2905013875":"命定: 當你拾取痕跡時，恢復#%最大魔力","rune.stat_3973629633":"增加#%凋零幅度","rune.stat_1236190486":"命定: 增加#%你的統治者增益效果","rune.stat_2586152168":"統治者增益效果恢復期加快#%","rune.stat_201058524":"命定: 增加#%統治者持續時間","rune.stat_473429811":"增加#%冰凍累積","rune.stat_2074866941":"增加#%曝曬效果","rune.stat_3891661462":"命定: 增加#%你所施加之非傷害型異常狀態的幅度","rune.stat_827242569":"命定: #最大能量護盾","rune.stat_330530785":"增加#%禁錮累積","rune.stat_3331247603":"命定: 增加#%生命偷取量","rune.stat_3035971497":"若允許，攻擊會消耗#%你的最大符文保護以獲得同等數值的附加物理傷害","rune.stat_51757548":"命定: 貧血狀態時，增加#%護甲值和閃避值","rune.stat_1751756891":"命定: 增加#%符文保護效用","rune.stat_293638271":"增加#%感電機率","rune.stat_1392112423":"低符文保護時，增加#%護甲和閃避值","rune.stat_1624833382":"鑲嵌時，轉化所有火焰、冰冷、和閃電詞綴為同階級的混沌詞綴","rune.stat_227512798":"命定: 增加#%混沌傷害","rune.stat_1584590139":"命定: 當你施放一個法術時，偷取#%最大生命","rune.stat_3570773271":"生命回復率的增減也套用至魔力回復率","rune.stat_282990844":"每10最大符文保護+#偏斜值","rune.stat_95238288":"命定: 每對敵人施加一種元素異常狀態，增加#%傷害","rune.stat_858934954":"命定: 在你存在範圍內的友方獲得等同於#%傷害的額外混沌傷害","rune.stat_4200448078":"你存在範圍中盟友獲得等同於#%傷害的額外隨機一種元素傷害","rune.stat_1539508682":"你存在範圍中盟友#%全元素抗性","rune.stat_2804691275":"命定: 你身上的增益效果加快#%失效","rune.stat_3885634897":"用此武器擊中時有#%機率造成中毒","rune.stat_2342427527":"命定: 你存在範圍中盟友#%混沌抗性","rune.stat_2854751904":"處於你存在範圍中的友方造成#至#額外攻擊閃電傷害","rune.stat_162036024":"每#最大符文保護增加1%能量護盾充能率","rune.stat_3134782172":"命定: 每秒回復#%最大能量護盾","rune.stat_103706408":"物理傷害只會骰出最低或最高傷害數值","rune.stat_3489782002":"#最大能量護盾","rune.stat_1519615863":"擊中時有#%機率造成流血","rune.stat_289128254":"處於你存在範圍中的友方增加#%施法速度","rune.stat_3850614073":"#%處於你存在範圍中的友方全元素抗性","rune.stat_96906928":"命定: 增加#%流血持續時間","rune.stat_3449499156":"命定: 增加#%召喚物的範圍效果","rune.stat_1574590649":"處於你存在範圍中的友方造成#至#額外攻擊物理傷害","rune.stat_826685275":"命定: 當你變形時，#%的護甲同時套用至元素傷害","rune.stat_751944209":"若你近期內曾被暈眩，增加#%暈眩門檻","rune.stat_1773391344":"命定: 增加#%祈願技能的最大能量","rune.stat_25786091":"敵人在你致盲他們後#秒內沒有暴擊傷害加成","rune.stat_1444556985":"承受的#%傷害補償為生命","rune.stat_3759663284":"增加#%投射物速度","rune.stat_3552135623":"抵禦偏斜擊中的#%傷害","rune.stat_3362812763":"#%的護甲值也會套用至元素傷害","rune.stat_466741396":"命定: 增加#%暈眩門檻","rune.stat_678691134":"命定: 增加#%致盲效果","rune.stat_3863682550":"承受殘暴打擊獲得等同於#%最大生命的守護","rune.stat_1416406066":"增加#%精魂","rune.stat_687156079":"已裝備的頭盔每擁有1物品閃避值，#命中值","rune.stat_1020945697":"#%更少最大生命","rune.stat_4236566306":"增加#%主要技能獲得能量","rune.stat_1073847159":"你裝備中每鑲嵌一個魔偶即#精魂","rune.stat_901336307":"達到貧血時獲得1顆耐力球，最多每2秒一次","rune.stat_2829985691":"當你的盟友在你的存在範圍內時，增加#%護甲、閃避與能量護盾","rune.stat_3038857346":"命定: 增加#%暈眩累積","rune.stat_750452124":"命定: 增加#%盟友的最大生命","rune.stat_3444646646":"當你沉重暈眩一名稀有或傳奇敵人時，獲得#德魯伊之賦","rune.stat_1772929282":"你所詛咒的敵人#%混沌抗性","rune.stat_2012253422":"命定: 增加#%精魂","rune.stat_2573124363":"命定: #護甲值","rune.stat_4224773381":"命定: 增加#%耐力球持續時間","rune.stat_924253255":"增加#%你身上的減益效果緩速程度","rune.stat_1256853273":"命定: 對你的擊中減少#%暴擊傷害加成","rune.stat_50721145":"你的速度不受緩速影響","rune.stat_4106964676":"命定: 增加#%移動速度","rune.stat_4058681894":"你沒有暴擊傷害加成","rune.stat_3676141501":"#%最大冰冷抗性","rune.stat_1404850498":"命定: 符文保護全滿時，#%最大全元素抗性","rune.stat_1011760251":"#%最大閃電抗性","rune.stat_2200571612":"#%的護甲值也會套用至閃電傷害","rune.stat_4063732952":"當你的盟友在你的存在範圍內時，增加#%法術傷害","rune.stat_587431675":"增加#%暴擊率","rune.stat_3037261703":"命定: 增加#%元素傷害","rune.stat_2897413282":"#點全部能力值","rune.stat_1947060170":"#%的護甲值也會套用至冰冷傷害","rune.stat_1984345909":"命定: 增加#%凋零幅度","rune.stat_1911097163":"處於你的存在範圍中的友方每秒回復#%最大生命","rune.stat_98977150":"苦痛靈曲","rune.stat_1238227257":"你身上的減益效果加快#%失效","rune.stat_1386257341":"命定: #至#點物理荊棘傷害","rune.stat_3824372849":"增加#%詛咒持續時間","rune.stat_3543085634":"命定: #精魂","rune.stat_262946222":"處於你存在範圍中的友方造成#至#附加攻擊混沌傷害","rune.stat_1805182458":"增加#%盟友的最大生命","rune.stat_769693350":"命定: 每級#最大生命","rune.stat_2652394701":"你存在範圍中盟友擊中時獲得#盛怒","rune.stat_2785209416":"裝備的頭盔上每有8點護甲，#最大生命","rune.stat_2103650854":"增加#%你身上的秘能波動效果","rune.stat_3897831687":"#%的護甲值也會套用至火焰傷害","rune.stat_4128954176":"命定: 增加#%元素異常狀態門檻","rune.stat_3515226849":"當你的復甦召喚物被擊殺時，恢復#%最大符文保護","rune.stat_2410766865":"命定: 你變形期間，增加#%施加生命回復率","rune.stat_3835589934":"命定: 當你的盟友位於你的存在範圍內時，增加#%傷害","rune.stat_859452080":"命定: #%至最大格擋機率","rune.stat_3203854378":"若你近期格擋過，增加#%攻擊速度","rune.stat_597420223":"命定: 你變形期間，增加#%施加暈眩累積","rune.stat_2838678452":"每10最大符文保護+#暈眩門檻","rune.stat_1823959929":"命定: 你的其中一個召喚物復甦時，恢復#%最大生命","rune.stat_3033371881":"獲得等同#%閃避值的偏斜值","rune.stat_2363593824":"增加#%補償效果速度","rune.stat_2701582946":"命定: 增加#%偏斜值","rune.stat_3329501096":"你存在範圍中的友方會和你共享能量球","rune.stat_4168500604":"命定: 增加#%藥劑的生命和魔力恢復","rune.stat_1197632982":"每有1精魂#護甲值","rune.stat_731781020":"藥劑每秒獲得#充能","rune.stat_1816212773":"命定: 增加#%盟友的範圍效果","rune.stat_2248594298":"命定: 你身上的易爆引爆時，你會重新獲得等量的易爆","rune.stat_967155385":"若你近期沒有偏斜擊中，\n避免#%來自偏斜擊中的傷害","rune.stat_2223678961":"附加#至#混沌傷害","rune.stat_3473409233":"衝刺時每秒損失#%最大生命","rune.stat_3585532255":"增加#%護符充能獲取","rune.stat_1678831767":"你格擋時恢復#生命","rune.stat_3378643287":"命定: 增加#%曝曬效果","rune.stat_1112792773":"命定: 增加#%禁錮累積","rune.stat_445996047":"若你近期使用過一個號令技能，即每秒回復#%最大生命","rune.stat_1895552497":"每5盛怒同時賦予承受傷害#%的生命補償","rune.stat_3533065815":"命定: #閃避值","rune.stat_267552601":"低符文保護時，法術傷害穿透敵人#%的元素抗性","rune.stat_3557924960":"裝備的物品中每鑲嵌一個符文，即獲得等同於#%傷害的額外隨機元素傷害","rune.stat_1800433827":"當你身處奉獻地面時，以你為目標的擊中沒有暴擊傷害加成","rune.stat_2122116143":"命定: 當你的盟友在你的存在範圍內時，增加#%生命回復率","rune.stat_2045949233":"你自身使用的重擊技能有#%機率造成額外一次餘震","rune.stat_3745435177":"命定: 如果你近期消耗了一顆暴擊球，增加#%最大能量護盾","rune.stat_4226127445":"如果你會獲得一顆暴擊球，改為由你存在中的友方獲得該能量球","rune.stat_3724971246":"命定: 攻擊增加#%範圍效果","rune.stat_3903510399":"獲得等同於在過去8秒內由於擊中所損失生命#%的護甲","rune.stat_3678845069":"此武器的攻擊有#%機率造成曝曬","rune.stat_1811977226":"當你的印記觸發時，獲得持續#秒的猛攻","rune.stat_2480498143":"#%技能魔力消耗轉換為生命消耗","rune.stat_1871622140":"你的荊棘傷害對護甲完全破壞的目標很幸運","rune.stat_768779746":"命定: 增加#%你製造奉獻地面的效果","rune.stat_2968503605":"增加#%易燃幅度","rune.stat_368025119":"命定: 攻擊有#%機率造成流血","rune.stat_1779262102":"當你的盟友位於你的存在範圍內時，增加#%魔力回復速率","rune.stat_280497929":"已裝備的頭盔每擁有2物品能量護盾，#最大魔力","rune.stat_264750496":"命定: 承受的#%傷害補償為生命","rune.stat_1374654984":"抵禦物理傷害時，其#%補償為生命","rune.stat_2231410646":"當你的印記啟動時，一個隨機需要榮耀的技能會獲得#%最大榮耀","rune.stat_935518591":"對受招架敵人的暴擊率視為帶來幸運","rune.stat_2328443419":"有#%機率額外創造一道痕跡","rune.stat_451260031":"命定: #最大元素灌注數量","rune.stat_129783399":"命定: 召喚物有#%額外物理傷害減免","rune.stat_1441491952":"命定: 減少#%你身上的感電持續時間","rune.stat_3370077792":"你暴擊擊中的敵人增加#%生命回復率，持續4秒","rune.stat_2651867031":"命定: 增加#%暴擊率","rune.stat_805298720":"全部詛咒技能等級#","rune.stat_1007312071":"命定: 增加#%魔力回復率","rune.stat_3837707023":"召喚物#%混沌抗性","rune.stat_1147690586":"全部閃電技能等級#","rune.stat_88817332":"滿血時增加#%閃避值","rune.stat_2444976134":"獲得等同於所裝備護甲物品總力量需求#%的最大能量護盾","rune.stat_2855182251":"命定: 增加#%閃避值","rune.stat_2876843277":"若你近期沒有閃避翻滾，增加#%魔力消耗效用","rune.stat_3482326075":"痕跡可從#%更遠距離撿拾","rune.stat_3393547195":"滿血時增加#%移動速度","rune.stat_1354252351":"命定: 每個被擊殺的敵人，獲得#生命","rune.stat_943343122":"命定: #點力量","rune.stat_3430033313":"副手擊中施加符文之父的挑戰","rune.stat_2153364323":"#點智慧需求","rune.stat_2524254339":"撲殺","rune.stat_477534953":"命定: 增加#%格擋機率","rune.stat_589270455":"命定: 增加#%詛咒區域爆發前延遲","rune.stat_3801067695":"減少#%你身上的感電效果","rune.stat_1150343007":"擊中傷害的#%會先由你的可傷害盟友承受","rune.stat_4111152445":"命定: 全部閃電技能等級#","rune.stat_2959554008":"命定: 若你近期有消耗一顆狂怒球，增加#%閃避值","rune.stat_1334246621":"命定: 增加#%箭矢速度","rune.stat_2695354435":"貧血狀態時，增加#%全域閃避值","rune.stat_412462523":"#%更多攻擊傷害","rune.stat_818877178":"增加#%受招架減益效果的幅度","rune.stat_2211478554":"如果你會獲得一顆狂怒球，改為由你存在中的友方獲得該能量球","rune.stat_4108430531":"命定: 擊中傷害的#%會先由你的可傷害盟友承受","rune.stat_2530800730":"命定: 增加#%植物技能的持續時間","rune.stat_889552744":"召喚物受到的#%物理傷害會承受為閃電傷害","rune.stat_1568578715":"命定: 護符每秒獲得#充能","rune.stat_3087034595":"當你的盟友位於你的存在範圍時增加#%格擋機率","rune.stat_2681952497":"植物在首次進入你的存在範圍時有#%機率立即過度生長","rune.stat_331731406":"不會被點燃","rune.stat_4217453078":"承受擊中#%的混沌傷害會改為承受一種隨機元素傷害","rune.stat_2590797182":"增加#%在移動時使用技能的移動速度懲罰","rune.stat_1585886916":"當你閃避翻滾時，犧牲#%最大生命來獲得等量的守護","rune.stat_1323701627":"當你產生暴擊能量球時，改由位於你存在範圍內的友軍產生該能量球","rune.stat_1480688478":"當一個奉獻效果持續時間結束時，復活你的一名永久召喚物","rune.stat_1919509054":"你的召喚物重塑時，你便會開始能量護盾充能","rune.stat_2882351629":"你每有一種已死亡的盟友，盟友即造成#%更多傷害","rune.stat_2241849004":"消耗2000魔力後開始充能能量護盾，\n效果每2秒只能觸發一次","rune.stat_3325883026":"#每秒生命回復","rune.stat_2889034188":"處於致盲、癱瘓且流血狀態的目標，無法閃避你的擊中","rune.stat_901007505":"命定: 召喚物#%全部元素抗性","rune.stat_4096059605":"命定: 召喚物增加#%最大生命","rune.stat_426207520":"每個來自你的詛咒的魔符銘文使你每秒回復等同於#%該技能魔力消耗的魔力","rune.stat_3155261831":"命定: 全部召喚物技能等級#","rune.stat_2301852600":"對被擊殺敵人2公尺內的敵人造成等同於溢出傷害#%的傷害","rune.stat_2566210581":"命定: #%火焰抗性","rune.stat_704409219":"增加#%鑲嵌的符文效果","rune.stat_2635559734":"武器攻擊的基礎暴擊率為#%","rune.stat_226999623":"盟友擊中你標記的目標時獲得猛攻，持續#秒","rune.stat_4058552370":"命定: 祈願法術有#%機率消耗一半的能量","rune.stat_915264788":"增加#%荊棘暴擊率","rune.stat_736977326":"命定: 增加#%盟友造成的傷害","rune.stat_1379411836":"#點全部能力值","rune.stat_708427389":"命定: 增加#%全域物理傷害","rune.stat_3639405795":"每有一名常駐召喚物，增加#%衝刺時的移動速度","rune.stat_2293111154":"召喚物攻擊速度增減也會影響你","rune.stat_803737631":"#命中值","rune.stat_1782086450":"能量護盾開始充能速度加快#%","rune.stat_632743438":"你存在範圍內的友方增加#%移動速度","rune.stat_566086661":"以此武器攻擊時會附加等同於#%至#%最大魔力的冰冷傷害","rune.stat_594547430":"當你使用號令技能時，移除一個傷害型異常狀態","rune.stat_4010677958":"處於你存在範圍中的友方每秒回復#生命","rune.stat_3655769732":"#%至全部技能的品質","rune.stat_4282982513":"移動速度的增減同時套用到\n能量護盾充能率","rune.stat_3441651621":"#受到的攻擊擊中物理傷害","desecrated.stat_3299347043":"#最大生命","desecrated.stat_4052037485":"#最大能量護盾 (部分)","desecrated.stat_4015621042":"增加#%能量護盾","desecrated.stat_53045048":"#閃避值 (部分)","desecrated.stat_2250533757":"增加#%移動速度","desecrated.stat_3372524247":"#%火焰抗性","desecrated.stat_1671376347":"#%閃電抗性","desecrated.stat_4220027924":"#%冰冷抗性","desecrated.stat_124859000":"增加#%閃避值 (部分)","desecrated.stat_1050105434":"#最大魔力","desecrated.stat_3556824919":"增加#%暴擊傷害加成","desecrated.stat_3917489142":"增加#%找到的物品稀有度","desecrated.stat_1999113824":"增加#%閃避和能量護盾","desecrated.stat_3278136794":"獲得等同於傷害#%的額外閃電傷害","desecrated.stat_3398787959":"獲得等同於傷害#%的額外混沌傷害","desecrated.stat_2505884597":"獲得等同於傷害#%的額外冰冷傷害","desecrated.stat_587431675":"增加#%暴擊率","desecrated.stat_1509134228":"增加#%物理傷害","desecrated.stat_3015669065":"獲得等同於傷害#%的額外火焰傷害","desecrated.stat_3465022881":"#%閃電和混沌抗性","desecrated.stat_274716455":"增加#%法術暴擊傷害加成","desecrated.stat_1004011302":"增加#%冷卻時間恢復率","desecrated.stat_737908626":"增加#%法術暴擊率","desecrated.stat_378817135":"#%火焰和混沌抗性","desecrated.stat_681332047":"增加#%攻擊速度","desecrated.stat_3377888098":"增加#%技能效果持續時間","desecrated.stat_3393628375":"#%冰冷和混沌抗性","desecrated.stat_53386210":"技能增加#%精魂保留效用","desecrated.stat_915769802":"暈眩門檻#","desecrated.stat_2910761524":"法術技能有#%機率發射額外2個投射物","desecrated.stat_328541901":"#點智慧","desecrated.stat_3032590688":"攻擊附加#至#物理傷害","desecrated.stat_3981240776":"#精魂","desecrated.stat_691932474":"#命中值 (部分)","desecrated.stat_970213192":"增加#%技能速度","desecrated.stat_2891184298":"增加#%施法速度","desecrated.stat_1195319608":"增加#%已裝備身體護甲的能量護盾","desecrated.stat_3336890334":"附加#至#閃電傷害","desecrated.stat_693180608":"當你的盟友位於你的存在範圍內時，增加#%傷害","desecrated.stat_1754445556":"攻擊附加#至#閃電傷害","desecrated.stat_3033371881":"獲得等同#%閃避值的偏斜值","desecrated.stat_2466011626":"擊中造成的閃電傷害有#%機率為幸運","desecrated.stat_1940865751":"附加#至#物理傷害","desecrated.stat_709508406":"附加#至#火焰傷害","desecrated.stat_1573130764":"攻擊附加#至#火焰傷害","desecrated.stat_210067635":"增加#%攻擊速度 (部分)","desecrated.stat_3484657501":"#護甲值 (部分)","desecrated.stat_3509362078":"來自已裝備身體護甲的閃避值增加#%","desecrated.stat_3261801346":"#點敏捷","desecrated.stat_4067062424":"攻擊附加#至#冰冷傷害","desecrated.stat_2023107756":"擊殺時恢復#%生命","desecrated.stat_1604736568":"擊殺時恢復#%魔力（珠寶）","desecrated.stat_1037193709":"附加#至#冰冷傷害","desecrated.stat_387439868":"增加#%攻擊元素傷害","desecrated.stat_314741699":"你的存在範圍內有稀有或傳奇敵人時，增加#%攻擊速度","desecrated.stat_2923486259":"#%混沌抗性","desecrated.stat_2704225257":"#精魂","desecrated.stat_416040624":"獲得等同於最大能量護盾#%的額外暈眩門檻","desecrated.stat_3398301358":"獲得等同於最大能量護盾#%的額外異常狀態門檻","desecrated.stat_4101445926":"增加#%魔力消耗效用","desecrated.stat_1978899297":"#%最大全元素抗性","desecrated.stat_789117908":"增加#%魔力回復率","desecrated.stat_491450213":"增加#%召喚物的暴擊率","desecrated.stat_1062208444":"增加#%護甲值 (部分)","desecrated.stat_2709367754":"近戰擊中時，獲得#層盛怒","desecrated.stat_458438597":"生命值所受的#%傷害由魔力扣除","desecrated.stat_3321629045":"增加#%護甲值和能量護盾","desecrated.stat_736967255":"增加#%混沌傷害","desecrated.stat_3676141501":"#%最大冰冷抗性","desecrated.stat_2231156303":"增加#%閃電傷害","desecrated.stat_3563080185":"增加#%撲殺門檻","desecrated.stat_3984865854":"增加#%精魂","desecrated.stat_3091578504":"召喚物增加#%攻擊和施法速度","desecrated.stat_2074866941":"增加#%曝曬效果","desecrated.stat_4095671657":"#%最大火焰抗性","desecrated.stat_1772247089":"增加#%造成異常狀態的機率","desecrated.stat_2451402625":"增加#%護甲值和閃避","desecrated.stat_599320227":"有#%機率使觸發技能返還消耗的一半能量","desecrated.stat_2321178454":"有#%機率穿透一個敵人","desecrated.stat_943702197":"召喚物獲得等同於其最大生命#%的額外最大能量護盾","desecrated.stat_1444556985":"承受的#%傷害補償為生命","desecrated.stat_3544800472":"增加#%元素異常狀態門檻","desecrated.stat_1015576579":"來自已裝備身體護甲的護甲值增加#%","desecrated.stat_1136768410":"貧血狀態時增加#%施法速度","desecrated.stat_2482852589":"增加#%最大能量護盾","desecrated.stat_2974417149":"增加#%法術傷害","desecrated.stat_1011760251":"#%最大閃電抗性","desecrated.stat_924253255":"增加#%你身上的減益效果緩速程度","desecrated.stat_518292764":"#%暴擊率","desecrated.stat_538848803":"#點力量與敏捷","desecrated.stat_3544050945":"#%法術魔力消耗轉換為生命消耗","desecrated.stat_1535626285":"#點力量與智慧","desecrated.stat_3292710273":"遭敵人擊中時，獲得#層盛怒","desecrated.stat_538241406":"傷害型異常狀態造成傷害加速#%","desecrated.stat_1327522346":"移動時增加#%魔力回復率","desecrated.stat_4080418644":"#點力量","desecrated.stat_2694482655":"#%的暴擊傷害加成","desecrated.stat_2300185227":"#點敏捷與智慧","desecrated.stat_3141070085":"增加#%元素傷害","desecrated.stat_44972811":"增加#%生命回復率","desecrated.stat_2337295272":"若你近期造成擊中 ，增加#%召喚物造成的傷害","desecrated.stat_666077204":"增加#%盟友的攻擊速度","desecrated.stat_1373860425":"消耗生命的法術增加#%法術傷害","desecrated.stat_3274422940":"增加#%冰晶的生命","desecrated.stat_3489782002":"#最大能量護盾","desecrated.stat_3291658075":"增加#%冰冷傷害","desecrated.stat_3007552094":"你具有不潔之力","desecrated.stat_2725205297":"增加#%你所賦予的不潔之力增益效果幅度","desecrated.stat_1423639565":"召喚物#%全部元素抗性","desecrated.stat_3480095574":"增加#%對你生效的護符效果","desecrated.stat_2479683456":"召喚物每秒回復#%最大生命","desecrated.stat_2174054121":"擊中時有#%機率造成流血","desecrated.stat_1827854662":"區域含有額外1位培育之后","desecrated.stat_2339757871":"增加#%能量護盾充能率","desecrated.stat_2363593824":"增加#%補償效果速度","desecrated.stat_2901986750":"#%全元素抗性","desecrated.stat_2480498143":"#%技能魔力消耗轉換為生命消耗","desecrated.stat_2639966148":"召喚物的復甦速度加快#%","desecrated.stat_803737631":"#命中值","desecrated.stat_3119612865":"召喚物有#%額外物理傷害減免","desecrated.stat_2527686725":"增加#%你所施加之感電的幅度","desecrated.stat_1368271171":"每個被擊殺的敵人，獲得#魔力","desecrated.stat_3176481473":"滿能量護盾時，增加#%法術傷害","desecrated.stat_680068163":"增加#%暈眩門檻","desecrated.stat_1238227257":"你身上的減益效果加快#%失效","desecrated.stat_3490187949":"地圖內含有額外#道深淵","desecrated.stat_1776945532":"你擊殺的敵人有#%機率爆炸，造成等同四分之一其最大生命的混沌傷害","desecrated.stat_1374654984":"抵禦物理傷害時，其#%補償為生命","desecrated.stat_3695891184":"每個被擊殺的敵人，獲得#生命","desecrated.stat_2162097452":"全部召喚物技能等級#","desecrated.stat_2194114101":"增加#%攻擊暴擊率","desecrated.stat_3714003708":"增加#%攻擊傷害的暴擊傷害加成","desecrated.stat_2586152168":"統治者增益效果恢復期加快#%","desecrated.stat_9187492":"全部近戰技能的等級#","desecrated.stat_2158617060":"增加#%統治者持續時間","desecrated.stat_3759663284":"增加#%投射物速度","desecrated.stat_3161573445":"若你在過去10秒內使用生命藥劑，每秒回復#%最大生命","desecrated.stat_1202301673":"全部投射物技能等級#","desecrated.stat_1177404658":"增加#%全域護甲、閃避、和能量護盾","desecrated.stat_3962278098":"增加#%火焰傷害","desecrated.stat_2387539034":"此武器的攻擊穿透#%的閃電抗性","desecrated.stat_2975078312":"增加#%深淵怪物賦予的經驗","desecrated.stat_1949851472":"使用一個護符時，有#%機率使用另一個護符且不消耗充能","desecrated.stat_239367161":"增加#%暈眩累積","desecrated.stat_2106365538":"增加#%閃避值","desecrated.stat_795138349":"擊中時有#%機率造成中毒","desecrated.stat_1798257884":"增加#%處於你存在範圍中的友方所造成的傷害","desecrated.stat_3325883026":"#每秒生命回復","desecrated.stat_4157613372":"深淵坑洞有#%機率生成的所有怪物稀有度至少為魔法","desecrated.stat_1388221282":"深淵裂縫有#%機率生成的所有怪物稀有度至少為魔法","desecrated.stat_4246007234":"貧血時增加#%攻擊傷害","desecrated.stat_3362812763":"#%的護甲值也會套用至元素傷害","desecrated.stat_944630113":"增加#%地圖內的深淵生成的怪物數量","desecrated.stat_2144192055":"#閃避值","desecrated.stat_2604619892":"增加#%敵人身上的元素異常狀態持續時間","desecrated.stat_2705185939":"你的攻擊擊中時，有#%機率加劇目標身上的流血","desecrated.stat_669069897":"以#%物理傷害偷取魔力","desecrated.stat_55876295":"以#%物理傷害偷取生命","desecrated.stat_4121454694":"使用護符時恢復#%魔力","desecrated.stat_1484026495":"+#最大魁儡大師層數","desecrated.stat_3639275092":"增加#%能力值需求","desecrated.stat_1379411836":"#點全部能力值","desecrated.stat_1702195217":"#%至格擋率","desecrated.stat_1740229525":"此武器的攻擊穿透#%的冰冷抗性","desecrated.stat_1381474422":"增加#%你所施加之傷害型異常狀態的幅度","desecrated.stat_3741323227":"增加#%藥劑效果持續時間","desecrated.stat_4256531808":"地圖內的深淵坑洞有兩倍機率含有獎勵","desecrated.stat_1836676211":"增加#%藥劑充能獲取","desecrated.stat_1772929282":"你所詛咒的敵人#%混沌抗性","desecrated.stat_1241625305":"增加#%弓技能的傷害","desecrated.stat_3932115504":"移動時，投射物攻擊有#%機率發射2個額外投射物","desecrated.stat_324210709":"若你近期消耗過一顆狂怒球，增加#%感電幅度","desecrated.stat_234296660":"增加#%盟友造成的傷害","desecrated.stat_2825946427":"增加#%投射物對距離超過6公尺的敵人造成的擊中傷害","desecrated.stat_1781372024":"擊殺一個中毒的敵人時，恢復#%最大生命","desecrated.stat_101878827":"增加#%存在範圍的範圍效果","desecrated.stat_1793740180":"獲得等同於已裝備身體護甲的物品護甲值#%的物理荊棘傷害","desecrated.stat_3350279336":"增加#%攻擊消耗效用","desecrated.stat_1850249186":"每100最大魔力增加#%法術傷害","desecrated.stat_791928121":"增加#%暈眩累積","desecrated.stat_473429811":"增加#%冰凍累積","desecrated.stat_2715190555":"#%荊棘的暴擊率","desecrated.stat_707457662":"以#%物理攻擊傷害偷取魔力","desecrated.stat_2768835289":"增加#%法術物理傷害","desecrated.stat_3491815140":"每100最大生命增加#%法術傷害","desecrated.stat_232701452":"若你近期有消耗一顆暴擊球，增加#%冰凍累積","desecrated.stat_1839076647":"增加#%投射物傷害","desecrated.stat_3040571529":"增加#%偏斜值","desecrated.stat_360553763":"地圖內的深淵怪物根據每1關閉的坑洞增加難度和獎勵","desecrated.stat_1782086450":"能量護盾開始充能速度加快#%","desecrated.stat_3398283493":"此武器的攻擊穿透#%的火焰抗性","desecrated.stat_1999910726":"增加#%你產生的痕跡效果","desecrated.stat_2557965901":"以#%物理攻擊傷害偷取生命","desecrated.stat_2896115339":"承受元素傷害的#%補償為能量護盾","desecrated.stat_2866361420":"增加#%護甲值","desecrated.stat_1303248024":"增加#%你所施加之異常狀態的幅度","desecrated.stat_1589917703":"增加#%召喚物造成的傷害","desecrated.stat_446027070":"當你暴擊時，有#%機率獲得秘能波動","desecrated.stat_2706625504":"增加#%投射物對距離超過6公尺的敵人暴擊機率","desecrated.stat_2573406169":"增加#%投射物對2公尺內敵人的暴擊傷害加成","desecrated.stat_1365232741":"增加#%擲彈持續時間","desecrated.stat_3131442032":"增加#%擲彈傷害","desecrated.stat_472520716":"承受的#%傷害補償為魔力","desecrated.stat_4258524206":"擊中時有#%機率額外累積一個連擊","desecrated.stat_821021828":"每擊中一名敵人，獲得#生命","desecrated.stat_4081947835":"投射物有#%機率從地形額外連鎖一次","desecrated.stat_2854751904":"處於你存在範圍中的友方造成#至#額外攻擊閃電傷害","desecrated.stat_1347539079":"#%滿溢機率發射一發額外投射物","desecrated.stat_124131830":"全部法術技能等級#","desecrated.stat_2468595624":"增加#%投射物對距離2公尺內的敵人造成的擊中傷害","desecrated.stat_3057012405":"處於你存在範圍中的友方增加#%暴擊傷害加成","desecrated.stat_2741291867":"區域被深淵佔據","desecrated.stat_243380454":"地圖內的深淵生成#隻額外稀有怪物","desecrated.stat_4139681126":"增加#%敏捷","desecrated.stat_2103650854":"增加#%你身上的秘能波動效果","desecrated.stat_4097212302":"#最大元素灌注數量","desecrated.stat_656461285":"增加#%智慧","desecrated.stat_1200678966":"增加#%從已裝備箭袋獲得的加成","desecrated.stat_4270096386":"對你的擊中增加#%暴擊率","desecrated.stat_3313255158":"若你近期消耗過一顆狂怒球，增加#%技能速度","desecrated.stat_538981065":"擲彈有#%機率啟動第二次","desecrated.stat_849987426":"處於你存在範圍中的友方造成#至#額外攻擊火焰傷害","desecrated.stat_770672621":"召喚物增加#%最大生命","desecrated.stat_1569101201":"增加#%強化攻擊造成的傷害","desecrated.stat_3791899485":"增加#%點燃幅度","desecrated.stat_986397080":"減少#%你身上的點燃持續時間","desecrated.stat_734614379":"增加#%力量","desecrated.stat_3146310524":"擊中時造成目眩","desecrated.stat_1998951374":"處於你存在範圍中的友方增加#%攻擊速度","desecrated.stat_1263695895":"增加#%照亮範圍","desecrated.stat_3891355829|1":"升級範圍至中","desecrated.stat_2843214518":"增加#%攻擊傷害","desecrated.stat_1250712710":"處於你存在範圍中的友方增加#%暴擊率","desecrated.stat_1692879867":"增加#%你身上的流血持續時間","desecrated.stat_1874553720":"減少#%你身上的冰緩持續時間","desecrated.stat_916833363":"若你近期消耗過一顆耐力球，增加#%點燃幅度","desecrated.stat_3850614073":"#%處於你存在範圍中的友方全元素抗性","desecrated.stat_3552135623":"抵禦偏斜擊中的#%傷害","desecrated.stat_3413635271":"盟友技能增加#%保留效用","desecrated.stat_2797971005":"攻擊每擊中一名敵人，獲得#生命","desecrated.stat_3003542304":"投射物分裂時有#%機率發射1個額外投射物","desecrated.stat_2347036682":"處於你存在範圍中的友方造成#至#額外攻擊冰冷傷害","desecrated.stat_289128254":"處於你存在範圍中的友方增加#%施法速度","desecrated.stat_3655769732":"#%至全部技能的品質","desecrated.stat_3482326075":"痕跡可從#%更遠距離撿拾","desecrated.stat_2822644689":"範圍內核心天賦也會賦予 增加#%攻擊速度","desecrated.stat_414821772":"投射物速度增減也會套用於弓的傷害","desecrated.stat_2278777540":"深淵能通往絕望深淵","desecrated.stat_455816363":"範圍內小型天賦也會賦予 增加#%投射物傷害","desecrated.stat_3407849389":"減少#%你身上的詛咒效果","desecrated.stat_2112395885":"增加#%生命偷取量","desecrated.stat_3927679277":"拾取元素灌注時，有#%機率獲得額外一個同類型的元素灌注","desecrated.stat_299996":"當你的盟友位於你的存在範圍內時，增加#%攻擊速度","desecrated.stat_809229260":"#護甲值","desecrated.stat_748522257":"增加#%暈眩持續時間","desecrated.stat_2160282525":"減少#%你身上的冰凍持續時間","desecrated.stat_1045789614":"對帶有印記的敵人增加#%暴擊率","desecrated.stat_983749596":"增加#%最大生命","desecrated.stat_2991045011":"當你消耗至少10連擊時，恢復#%最大魔力","desecrated.stat_2748665614":"增加#%最大魔力","desecrated.stat_2463230181":"#%滿溢機率發射額外一枚箭矢","desecrated.stat_1967040409":"法術技能增加#%範圍效果","desecrated.stat_1697191405":"捷光環技能增加#%保留效用","desecrated.stat_2760344900":"你的十字弓有#%機率立即裝填","desecrated.stat_2474424958":"法術技能#召喚圖騰的最大數量","desecrated.stat_4019237939":"獲得等同於傷害#%的額外物理傷害","desecrated.stat_4033618138":"當你消耗至少10連擊時，恢復#%最大生命","desecrated.stat_3301100256":"增加#%你身上的中毒持續時間","desecrated.stat_300723956":"攻擊擊中時會施加切割","desecrated.stat_4283407333":"全部技能寶石等級#","desecrated.stat_517664839":"範圍內小型天賦也會賦予 增加#%十字弓傷害","desecrated.stat_3396435291":"若你近期有閃避翻滾，增加#%魔力消耗效用","desecrated.stat_153777645":"增加#%詛咒範圍效果","desecrated.stat_2481353198":"增加#%格擋率 (部分)","desecrated.stat_715957346":"範圍內核心天賦也會賦予 增加#%十字弓攻擊速度","desecrated.stat_945774314":"範圍內小型天賦也會賦予 持弓類武器時增加#%傷害","desecrated.stat_3523867985":"增加#%護甲值、閃避和能量護盾","desecrated.stat_1823942939":"召喚砲塔圖騰最大數量#","desecrated.stat_1078309513":"祈願法術增加#%造成的傷害","desecrated.stat_4234573345":"增加#%範圍內核心天賦的效果","desecrated.stat_311641062":"當你使用藥劑時，有#%機率不消耗充能","desecrated.stat_752930724":"增加#%裝備與技能寶石的能力值需求","desecrated.stat_2768899959":"範圍內小型天賦也會賦予 增加#%閃電傷害","desecrated.stat_1389754388":"增加#%護符效果持續時間","desecrated.stat_1658498488":"無法對你造成腐化之血","desecrated.stat_3972229254":"#%的護甲值也會套用至混沌傷害","desecrated.stat_1060572482":"增加#%範圍內小型天賦的效果","desecrated.stat_3222402650":"範圍內小型天賦也會賦予 增加#%元素傷害","desecrated.stat_2839066308":"增加#%魔力偷取量","desecrated.stat_3641543553":"範圍內核心天賦也會賦予 弓增加#%攻擊速度","desecrated.stat_3665922113":"範圍內小型天賦也會賦予 增加#%最大能量護盾","desecrated.stat_99927264":"減少#%你身上的感電持續時間","desecrated.stat_3891355829|2":"升級範圍至大","desecrated.stat_1994296038":"範圍內小型天賦也會賦予 增加#%閃避值","desecrated.stat_4010677958":"處於你存在範圍中的友方每秒回復#生命","desecrated.stat_656291658":"滿血時增加#%施法速度","desecrated.stat_1840985759":"攻擊增加#%範圍效果","desecrated.stat_1854213750":"召喚物增加#%暴擊傷害加成","desecrated.stat_293638271":"增加#%感電機率","desecrated.stat_1266413530":"範圍內核心天賦也會賦予 增加#%長矛攻擊速度","desecrated.stat_3481083201":"增加#%中毒機率","desecrated.stat_3174700878":"增加#%來自已裝備法器的能量護盾","desecrated.stat_258119672":"閃避翻滾距離#公尺","desecrated.stat_2749595652":"技能有#%機率在使用後保持40%的榮耀","desecrated.stat_2083058281":"增加#%被你施加印記的敵人受到的傷害","desecrated.stat_2544540062":"創造裂縫的技能有#%機率創造額外一道裂縫","desecrated.stat_3865605585":"範圍內核心天賦也會賦予 增加#%攻擊暴擊率","desecrated.stat_1574590649":"處於你存在範圍中的友方造成#至#額外攻擊物理傷害","desecrated.stat_1022759479":"範圍內核心天賦也會賦予 增加#%施法速度","desecrated.stat_242637938":"增加#%造成流血的機率","desecrated.stat_147764878":"範圍內小型天賦也會賦予 擊中對稀有和傳奇增加#%傷害","desecrated.stat_2442527254":"範圍內小型天賦也會賦予 增加#%冰冷傷害","desecrated.stat_315791320":"光環技能增加#%幅度","desecrated.stat_3417711605":"傷害穿透#%冰冷抗性","desecrated.stat_3711973554":"祈願法術有#%機率消耗一半的能量","desecrated.stat_3308030688":"站立時，增加#%魔力回復率","desecrated.stat_3856744003":"範圍內核心天賦也會賦予 增加#%十字弓裝填速度","desecrated.stat_1426522529":"範圍內小型天賦也會賦予 增加#%攻擊傷害","desecrated.stat_51994685":"增加#%藥劑生命恢復率","desecrated.stat_2408625104":"每10秒玩家和其召喚物有3秒無法造成傷害","desecrated.stat_501873429":"當你使用護符時，有#%機率不消耗充能","desecrated.stat_330530785":"增加#%禁錮累積","desecrated.stat_2359002191":"範圍內核心天賦也會賦予 增加#%暴擊傷害加成","desecrated.stat_1119086588":"被征服的能力值天賦技能也會賦予#貢禮","desecrated.stat_3868118796":"攻擊會額外連鎖1次","desecrated.stat_1168851547":"區域中自然生成的稀有怪物擁有#個額外深淵詞綴","desecrated.stat_3067892458":"觸發法術增加#%造成的法術傷害","desecrated.stat_1261076060":"在任何生命藥劑效果期間，增加#%生命回復率","desecrated.stat_2456523742":"增加#%使用長矛時暴擊傷害加成","desecrated.stat_710476746":"增加#%裝填速度","desecrated.stat_818778753":"傷害穿透#%閃電抗性","desecrated.stat_1137305356":"範圍內小型天賦也會賦予 增加#%法術傷害","desecrated.stat_138421180":"範圍內核心天賦也會賦予 增加#%使用長矛時暴擊傷害加成","desecrated.stat_1286199571":"法術暴擊時，破壞等同於#%造成的物理傷害的護甲","desecrated.stat_1165163804":"增加#%長矛攻擊速度","desecrated.stat_1352561456":"範圍內核心天賦也會賦予 增加#%攻擊傷害的暴擊傷害加成","desecrated.stat_2543331226":"當你有一個圖騰，增加#%傷害","desecrated.stat_868556494":"範圍內小型天賦也會賦予 傷害穿透#%閃電抗性","desecrated.stat_2704905000":"範圍內核心天賦也會賦予 增加#%法術暴擊率","desecrated.stat_2696027455":"增加#%長矛傷害","desecrated.stat_2077117738":"範圍內核心天賦也會賦予 增加#%暴擊率","desecrated.stat_4274247770":"玩家近期每使用一個技能便有#%更多移動與技能速度","desecrated.stat_3561837752":"#%偷取為立即","desecrated.stat_2881298780":"#至#點物理荊棘傷害","desecrated.stat_1103616075":"破壞的護甲值等同於造成的#%物理傷害","desecrated.stat_3107707789":"衝刺時增加#%移動速度","desecrated.stat_2301718443":"增加#%對完全破甲敵人造成的傷害","desecrated.stat_2594634307":"印記技能增加#%技能效果持續時間","desecrated.stat_712554801":"增加#%你的印記技能效果","desecrated.stat_1310194496":"增加#%全域物理傷害","desecrated.stat_4159248054":"增加#%戰吼冷卻時間恢復率","desecrated.stat_1776411443":"增加#%護甲值破壞","desecrated.stat_2466785537":"範圍內核心天賦也會賦予 增加#%法術暴擊傷害加成","desecrated.stat_436406826":"擊殺1隻稀有或傳奇怪物後\n玩家受到死亡印記，持續#秒","desecrated.stat_111835965":"範圍內核心天賦也會賦予 增加#%細杖攻擊速度","desecrated.stat_1494950893":"範圍內小型天賦也會賦予 增加#%盟友造成的傷害","desecrated.stat_2783157569":"範圍內核心天賦也會賦予 增加#%全域護甲、閃避、和能量護盾","desecrated.stat_2353576063":"增加#%詛咒幅度","desecrated.stat_2968503605":"增加#%易燃幅度","desecrated.stat_2116424886":"移動時增加#%的生命回復率","desecrated.stat_1434716233":"戰吼強化額外1次攻擊","desecrated.stat_1412217137":"增加#%藥劑魔力恢復率","desecrated.stat_2013356568":"近戰攻擊技能#召喚圖騰的最大數量","desecrated.stat_3028809864":"如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","desecrated.stat_310945763":"增加#%生命消耗效用","desecrated.stat_3409275777":"範圍內小型天賦也會賦予 增加#%元素異常狀態門檻","desecrated.stat_1691403182":"增加#%召喚物的冷卻時間恢復率","desecrated.stat_2726713579":"範圍內核心天賦也會賦予 擊殺時恢復#%生命","desecrated.stat_3759735052":"弓增加#%攻擊速度","desecrated.stat_185580205":"護符每秒獲得#充能","desecrated.stat_280731498":"增加#%範圍效果","desecrated.stat_3394832998":"範圍內核心天賦也會賦予 能量護盾開始充能速度加快#%","desecrated.stat_3065378291":"範圍內小型天賦也會賦予 增加#%捷光環技能造成的傷害","desecrated.stat_263495202":"增加#%消耗效用","desecrated.stat_514290151":"獲得等同於最大魔力#%的護甲值","desecrated.stat_4188894176":"持弓類武器時增加#%傷害","desecrated.stat_2523933828":"增加#%來自裝備盾牌的護甲、閃避與能量護盾","desecrated.stat_1896066427":"範圍內小型天賦也會賦予 傷害穿透#%冰冷抗性","desecrated.stat_3669820740":"範圍內核心天賦也會賦予 承受的#%傷害補償為生命","desecrated.stat_3851254963":"增加#%圖騰傷害","desecrated.stat_1102738251":"生命藥劑每秒獲得#充能","desecrated.stat_2552484522":"被征服的能力值天賦也會賦予#全部能力值","desecrated.stat_1135928777":"增加#%十字弓攻擊速度","desecrated.stat_2809428780":"範圍內小型天賦也會賦予 增加#%長矛傷害","desecrated.stat_1714971114":"增加#%印記技能的施法速度","desecrated.stat_980177976":"範圍內小型天賦也會賦予 增加#%藥劑的生命恢復","desecrated.stat_2250681686":"擲彈技能有+#次冷卻使用次數","desecrated.stat_4136346606":"使用近戰武器時，增加#%法術傷害","desecrated.stat_1166140625":"範圍內核心天賦也會賦予 增加#%你所施加之感電的幅度","desecrated.stat_473917671":"範圍內小型天賦也會賦予 觸發法術增加#%造成的法術傷害","desecrated.stat_2954360902":"範圍內小型天賦也會賦予 增加#%召喚物造成的傷害","desecrated.stat_591105508":"全部火焰法術技能等級#","desecrated.stat_212649958":"增加#%你施加阻礙的敵人承受的元素傷害","desecrated.stat_1321054058":"法術獲得等同於傷害#%的額外火焰傷害","desecrated.stat_821948283":"範圍內小型天賦也會賦予 增加#%細杖傷害","desecrated.stat_1805182458":"增加#%盟友的最大生命","desecrated.stat_533892981":"範圍內小型天賦也會賦予 增加#%命中值","desecrated.stat_287294012":"每100點最大生命，附加#至#點火焰荊棘傷害","desecrated.stat_1914226331":"滿魔力時，增加#%施法速度","desecrated.stat_1829102168":"增加#%敵人身上的傷害型異常狀態持續時間","desecrated.stat_2202308025":"範圍內小型天賦也會賦予 增加#%印記技能的施法速度","desecrated.stat_2272980012":"範圍內核心天賦也會賦予 增加#%敵人身上的傷害型異常狀態持續時間","desecrated.stat_4226189338":"全部混沌法術技能等級#","desecrated.stat_4240116297":"被征服的小型天賦也會賦予增加#%元素傷害","desecrated.stat_2589572664":"範圍內核心天賦也會賦予 增加#%最大魔力","desecrated.stat_3283482523":"增加#%細杖攻擊速度","desecrated.stat_644456512":"減少#%藥劑充能使用","desecrated.stat_2942439603":"技能有#%的機率不會移除能量球，但依然會視為將其消耗","desecrated.stat_1002362373":"增加#%近戰傷害","desecrated.stat_3143918757":"增加#%生成的榮耀","desecrated.stat_3585532255":"增加#%護符充能獲取","desecrated.stat_3088348485":"範圍內小型天賦也會賦予 增加#%護符效果持續時間","desecrated.stat_2840989393":"範圍內小型天賦也會賦予 擊中時有#%機率造成中毒","desecrated.stat_3116427713":"被征服的能力值天賦也會賦予#智慧","desecrated.stat_4258000627":"範圍內小型天賦也會賦予 擊中時造成目眩","desecrated.stat_1992191903":"#所有印記技能等級","desecrated.stat_3771516363":"額外#%物理傷害減免","desecrated.stat_2610562860":"範圍內小型天賦也會賦予 攻擊擊中有#%機率致盲敵人","desecrated.stat_323800555":"法術獲得等同於傷害#%的額外閃電傷害","desecrated.stat_4236566306":"增加#%主要技能獲得能量","desecrated.stat_1039268420":"範圍內小型天賦也會賦予 增加#%感電機率","desecrated.stat_2254480358":"全部冰冷法術技能等級#","desecrated.stat_1852872083":"擊中對稀有和傳奇增加#%傷害","desecrated.stat_1545858329":"全部閃電法術技能等級#","desecrated.stat_627767961":"當你有一個作用中的護符，增加#%傷害","desecrated.stat_3871530702":"被征服的能力值天賦也會賦予#力量","desecrated.stat_4180952808":"範圍內核心天賦也會賦予 增加#%從已裝備箭袋獲得的加成","desecrated.stat_1570770415":"減少#%護符充能使用","desecrated.stat_693237939":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外異常狀態門檻","desecrated.stat_821241191":"增加#%藥劑的生命恢復","desecrated.stat_1518586897":"你近期每施放一個不同的非瞬發法術，增加#%施法速度","desecrated.stat_3256879910":"範圍內小型天賦也會賦予 增加#%魔力回復率","desecrated.stat_288364275":"範圍內小型天賦也會賦予 如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","desecrated.stat_8816597":"被征服的小型天賦也會賦予增加#%攻擊傷害","desecrated.stat_2849546516":"範圍內核心天賦也會賦予 增加#%主要技能獲得能量","desecrated.stat_1777421941":"範圍內核心天賦也會賦予 增加#%投射物速度","desecrated.stat_2590797182":"增加#%在移動時使用技能的移動速度懲罰","desecrated.stat_1104825894":"詛咒啟動速度加快#%","desecrated.stat_2399592398":"深淵能通往一名深淵頭目","desecrated.stat_3106718406":"範圍內核心天賦也會賦予 召喚物增加#%攻擊和施法速度","desecrated.stat_427684353":"增加#%十字弓傷害","desecrated.stat_2222186378":"增加#%藥劑的魔力恢復","desecrated.stat_4257790560":"範圍內核心天賦也會賦予 增加#%魔力消耗效用","desecrated.stat_3774951878":"範圍內小型天賦也會賦予 增加#%藥劑的魔力恢復","desecrated.stat_1746561819":"被你阻礙的敵人增加承受#%混沌傷害","desecrated.stat_1365079333":"玩家在區域中擊殺稀有怪物時會偷取其噬魂者","desecrated.stat_3526763442":"你在過去15秒內每個使用的不同號令技能都會增加#%召喚物傷害","desecrated.stat_2487305362":"增加#%你所施加之中毒的幅度","desecrated.stat_1689748350":"盾牌技能會於沉重暈眩目標時完全破壞其護甲","desecrated.stat_2200293569":"魔力藥劑每秒獲得#充能","desecrated.stat_440490623":"增加#%你以暴擊施加之傷害型異常狀態的幅度","desecrated.stat_3950000557":"你自身使用的錘重擊技能有#%機率造成額外一次餘震","desecrated.stat_624954515":"增加#%命中值","desecrated.stat_3513818125":"範圍內小型天賦也會賦予 增加#%感電持續時間","desecrated.stat_1316278494":"增加#%戰吼速度","desecrated.stat_3787460122":"奉獻增加#%最大生命","desecrated.stat_1315743832":"增加#%荊棘傷害","desecrated.stat_3700202631":"範圍內小型天賦也會賦予 增加#%魔力偷取量","desecrated.stat_1266185101":"區域中自然生成的稀有怪物會對他們存在範圍中遭擊殺的怪物進行噬魂","desecrated.stat_1600707273":"全部物理法術技能等級#","desecrated.stat_3038857426":"被征服的小型天賦也會賦予增加#%法術傷害","desecrated.stat_3668351662":"增加#%感電持續時間","desecrated.stat_3399401168":"火焰法術暴擊機率#%","desecrated.stat_1265767008":"若你的召喚物近期被復甦，則為極大狀態","desecrated.stat_318953428":"攻擊擊中有#%機率致盲敵人","desecrated.stat_412709880":"範圍內核心天賦也會賦予 增加#%造成異常狀態的機率","desecrated.stat_3192728503":"增加#%十字弓裝填速度","desecrated.stat_1309799717":"範圍內小型天賦也會賦予 增加#%混沌傷害","desecrated.stat_3839676903":"若你近期使用過護符，減少#%你身上的減益效果緩速程度","desecrated.stat_1751584857":"怪物擊中時造成#層緩速藤蔓","desecrated.stat_4092130601":"範圍內核心天賦也會賦予 增加#%你以暴擊施加之傷害型異常狀態的幅度","desecrated.stat_654207792":"範圍內小型天賦也會賦予 若你近期未遭暈眩，增加#%暈眩門檻","desecrated.stat_4045894391":"增加#%細杖傷害","desecrated.stat_3824372849":"增加#%詛咒持續時間","desecrated.stat_825116955":"法術獲得等同於傷害#%的額外冰冷傷害","desecrated.stat_1321104829":"範圍內核心天賦也會賦予 增加#%你所施加之異常狀態的幅度","desecrated.stat_2653955271":"傷害穿透#%火焰抗性","desecrated.stat_4162678661":"範圍內小型天賦也會賦予 印記技能增加#%技能效果持續時間","desecrated.stat_3391917254":"範圍內核心天賦也會賦予 增加#%範圍效果","desecrated.stat_2780670304":"被征服的小型天賦也會賦予增加#%能量護盾","desecrated.stat_1967051901":"裝填額外1發弩箭","desecrated.stat_2334956771":"範圍內核心天賦也會賦予 投射物有#%機率從地形額外連鎖一次","desecrated.stat_1323216174":"範圍內核心天賦也會賦予 增加#%敵人身上的點燃、感電和冰緩持續時間","desecrated.stat_359357545":"增加#%你施加阻礙的敵人承受的物理傷害","desecrated.stat_999511066":"增加#%召喚物持續時間","desecrated.stat_3596695232":"如果你在過去8秒內以近戰擊中，增加#%則投射物傷害","desecrated.stat_3113764475":"範圍內核心天賦也會賦予 增加#%技能效果持續時間","desecrated.stat_1697447343":"增加#%細杖的冰凍累積","desecrated.stat_830345042":"範圍內小型天賦也會賦予 增加#%冰凍門檻","desecrated.stat_3885405204":"弓的攻擊額外發射#支箭矢","desecrated.stat_3579898587":"範圍內核心天賦也會賦予 你變形期間，增加#%技能速度","desecrated.stat_1180552088":"增加#%你的統治者增益效果","desecrated.stat_3343033032":"被征服的小型天賦也會賦予召喚物增加#%造成的傷害","desecrated.stat_4258720395":"範圍內核心天賦也會賦予 投射物分裂時有#%機率發射1個額外投射物","desecrated.stat_3621874554":"增加#%你以法術施加的元素異常狀態幅度","desecrated.stat_1653682082":"範圍內小型天賦也會賦予 獲得等同於最大能量護盾#%的額外暈眩門檻","desecrated.stat_255840549":"範圍內小型天賦也會賦予 增加#%危險的傷害","desecrated.stat_555706343":"法術獲得等同於傷害#%的額外混沌傷害","desecrated.stat_1797815732":"召喚物擁有#%機率發射一個額外投射物","desecrated.stat_3485067555":"增加#%敵人身上的冰緩持續時間","desecrated.stat_3780644166":"增加#%冰凍門檻","desecrated.stat_2421151933":"範圍內小型天賦也會賦予 如果你在過去8秒內以投射物攻擊擊中，增加#%近戰傷害","desecrated.stat_1594812856":"增加#%戰吼傷害","desecrated.stat_3837707023":"召喚物#%混沌抗性","desecrated.stat_1405298142":"若你近期未遭暈眩，增加#%暈眩門檻","desecrated.stat_2066964205":"範圍內核心天賦也會賦予 增加#%藥劑充能獲取","desecrated.stat_1818915622":"被征服的小型天賦也會賦予增加#%魔力回復率","desecrated.stat_3166958180":"增加#%你所施加之流血的幅度","desecrated.stat_1002535626":"若你在過去8秒內拾起了冰冷灌注，增加#%冰冷傷害","desecrated.stat_1544773869":"增加#%擲彈技能冷卻時間恢復率","desecrated.stat_4032352472":"範圍內核心天賦也會賦予 增加#%存在範圍的範圍效果","desecrated.stat_1829333149":"被征服的小型天賦也會賦予增加#%物理傷害","desecrated.stat_61644361":"範圍內核心天賦也會賦予 增加#%敵人身上的冰緩持續時間","desecrated.stat_3419203492":"範圍內核心天賦也會賦予 增加#%來自已裝備法器的能量護盾","desecrated.stat_3191479793":"增加#%奉獻效果","desecrated.stat_3859848445":"範圍內核心天賦也會賦予 增加#%詛咒範圍效果","desecrated.stat_3401186585":"增加#%受招架減益效果持續時間","desecrated.stat_1938221597":"被征服的能力值天賦也會賦予#敏捷","desecrated.stat_2256120736":"範圍內核心天賦也會賦予 你身上的減益效果加快#%失效","desecrated.stat_918325986":"你變形期間，增加#%技能速度","desecrated.stat_525523040":"範圍內核心天賦也會賦予 擊殺時恢復#%魔力","desecrated.stat_3249412463":"召喚物的打擊擁有近戰擴散","desecrated.stat_1552666713":"範圍內小型天賦也會賦予 增加#%能量護盾充能率","desecrated.stat_4147897060":"增加#%格擋機率","desecrated.stat_797289402":"若你在過去8秒內拾起了閃電灌注，增加#%閃電傷害","desecrated.stat_2150661403":"若你在過去6秒內失去過統治者增益效果，技能有#%機率不移除元素灌注但仍視為消耗了元素灌注","desecrated.stat_593241812":"範圍內核心天賦也會賦予 召喚物增加#%暴擊傷害加成","desecrated.stat_3752589831":"範圍內小型天賦也會賦予 當你有一個作用中的護符，增加#%傷害","desecrated.stat_1007380041":"範圍內小型天賦也會賦予 增加#%招架傷害","desecrated.stat_1773308808":"範圍內小型天賦也會賦予 增加#%藥劑效果持續時間","desecrated.stat_1944020877":"範圍內核心天賦也會賦予 增加#%釘身累積","desecrated.stat_3190283174":"區域中有多個魔力吸收地面","desecrated.stat_85367160":"範圍內核心天賦也會賦予 承受的#%傷害補償為魔力","desecrated.stat_2709646369":"範圍內核心天賦也會賦予 生命值所受的#%傷害由魔力扣除","desecrated.stat_160888068":"範圍內核心天賦也會賦予 增加#%最大生命","desecrated.stat_844449513":"範圍內核心天賦也會賦予 增加#%移動速度","desecrated.stat_179541474":"範圍內核心天賦也會賦予 增加#%你的印記技能效果","desecrated.stat_2118708619":"若你近期消耗過屍體，增加#%傷害","desecrated.stat_1087108135":"範圍內小型天賦也會賦予 增加#%詛咒持續時間","desecrated.stat_1585769763":"增加#%致盲效果","desecrated.stat_2440073079":"變形期間增加#%傷害","desecrated.stat_1800303440":"範圍內核心天賦也會賦予 有#%機率穿透一個敵人","desecrated.stat_127081978":"範圍內核心天賦也會賦予 增加#%細杖的冰凍累積","desecrated.stat_1869147066":"鬥旗技能增加#%生成的榮耀","desecrated.stat_569299859":"#%最大全部抗性","desecrated.stat_1805633363":"召喚物技能增加#%保留效用","desecrated.stat_394473632":"範圍內小型天賦也會賦予 增加#%易燃幅度","desecrated.stat_21071013":"增加#%捷光環技能造成的傷害","desecrated.stat_2663359259":"增加#%戰吼計算的總強度","desecrated.stat_253641217":"範圍內核心天賦也會賦予 增加#%點燃幅度","desecrated.stat_221701169":"範圍內核心天賦也會賦予 增加#%中毒持續時間","desecrated.stat_2011656677":"增加#%中毒持續時間","desecrated.stat_2320654813":"範圍內核心天賦也會賦予 增加#%護符充能獲取","desecrated.stat_4173554949":"範圍內核心天賦也會賦予 增加#%暈眩累積","desecrated.stat_3694078435":"你僅承受舉起盾牌格檔的#%擊中傷害。","desecrated.stat_321970274":"當你舉起盾牌時，你承受的#%物理傷害視為閃電傷害","desecrated.stat_4147510958":"被封印技能擁有#最大封印","desecrated.stat_3666476747":"範圍內小型天賦也會賦予 增加#%生命偷取量","desecrated.stat_363924732":"增加#%變動速度詞綴的大小","desecrated.stat_565784293":"增加#%擊退距離","desecrated.stat_3973629633":"增加#%凋零幅度","desecrated.stat_2567751411":"戰吼技能增加#%範圍效果","desecrated.stat_2131720304":"範圍內核心天賦也會賦予 遭敵人擊中時，獲得#層盛怒","desecrated.stat_1034611536":"範圍內核心天賦也會賦予 護符每秒獲得#充能","desecrated.stat_1148433552":"範圍內核心天賦也會賦予 生命藥劑每秒獲得#充能","desecrated.stat_1432756708":"範圍內小型天賦也會賦予 傷害穿透#%火焰抗性","desecrated.stat_1416406066":"增加#%精魂","desecrated.stat_3384867265":"增加#%被封印的技能獲取封印的頻率","desecrated.stat_3939216292":"範圍內核心天賦也會賦予 魔力藥劑每秒獲得#充能","desecrated.stat_3628935286":"範圍內核心天賦也會賦予 增加#%召喚物的暴擊率","desecrated.stat_1062710370":"增加#%敵人身上的點燃、感電和冰緩持續時間","desecrated.stat_3858572996":"若你在過去8秒內拾起了火焰灌注，增加#%火焰傷害","desecrated.stat_1087531620":"範圍內核心天賦也會賦予 增加#%冰凍累積","desecrated.stat_758893621":"獲得等同於#%物理傷害的額外冰冷傷害","desecrated.stat_1417267954":"範圍內小型天賦也會賦予 增加#%全域物理傷害","desecrated.stat_933355817":"當你創造一個奉獻時，有#%機率獲得亡靈統治者","desecrated.stat_2720982137":"鬥旗技能增加#%持續時間","desecrated.stat_2770044702":"範圍內核心天賦也會賦予 增加#%詛咒幅度","desecrated.stat_1301765461":"#%最大混沌抗性","desecrated.stat_3173882956":"範圍內核心天賦也會賦予 傷害型異常狀態造成傷害加速#%","desecrated.stat_73032170":"增加#%召喚物的號令技能速度","desecrated.stat_3225608889":"範圍內小型天賦也會賦予 召喚物#%全部元素抗性","desecrated.stat_971590056":"擊中時施加缺血\n缺血允許敵人被施加#層腐化之血減益","desecrated.stat_953593695":"增加#%召喚物所施加之傷害型異常狀態的幅度","desecrated.stat_2392824305":"範圍內核心天賦也會賦予 使用錘時，增加#%暈眩累積","desecrated.stat_462424929":"範圍內核心天賦也會賦予 增加#%你所施加之中毒的幅度","desecrated.stat_169946467":"使用弓類武器時增加#%命中值","desecrated.stat_2840930496":"每當你使用號令技能時，有#%滿溢機率獲得一層傀儡大師","desecrated.stat_942519401":"範圍內核心天賦也會賦予 增加#%生命藥劑充能獲取","desecrated.stat_4009879772":"增加#%生命藥劑充能獲取","desecrated.stat_1569159338":"增加#%招架傷害","desecrated.stat_2122183138":"你格擋時獲得#魔力","desecrated.stat_1697951953":"增加#%危險的傷害","desecrated.stat_4043376133":"你造成深淵耗損時，增加#%其幅度","desecrated.stat_429143663":"鬥旗技能增加#%範圍效果","desecrated.stat_886088880":"你的沉重暈眩累積消退速度加快#%","desecrated.stat_1181419800":"增加#%錘傷害","desecrated.stat_686254215":"增加#%圖騰生命","desecrated.stat_2223678961":"附加#至#混沌傷害","desecrated.stat_3473929743":"增加#%釘身累積","desecrated.stat_2107703111":"範圍內小型天賦也會賦予 奉獻增加#%最大生命","desecrated.stat_1514844108":"範圍內核心天賦也會賦予 增加#%受招架減益效果持續時間","desecrated.stat_3374165039":"增加#%圖騰設置速度","desecrated.stat_2637470878":"增加#%護甲破壞持續時間","desecrated.stat_1160637284":"範圍內小型天賦也會賦予 增加#%戰吼傷害","desecrated.stat_1145481685":"範圍內小型天賦也會賦予 增加#%圖騰設置速度","desecrated.stat_54812069":"被擊中時，生命值所受的#%傷害由你的幽魂扣除","desecrated.stat_3858398337":"範圍內小型天賦也會賦予 增加#%護甲值","desecrated.stat_2976476845":"範圍內核心天賦也會賦予 增加#%擊退距離","desecrated.stat_3037553757":"增加#%戰吼增益效果","desecrated.stat_504915064":"範圍內核心天賦也會賦予 增加#%護甲破壞持續時間","desecrated.stat_1570501432":"加快#%生命偷取速度","desecrated.stat_1879206848":"增加#%完全破甲的效果","desecrated.stat_468694293":"被征服的小型天賦也會賦予增加#%閃避值","desecrated.stat_2108821127":"範圍內小型天賦也會賦予 增加#%圖騰傷害","desecrated.stat_1285594161":"範圍內小型天賦也會賦予 使用弓類武器時增加#%命中值","desecrated.stat_2957407601":"奉獻技能增加#%持續時間","desecrated.stat_3855016469":"對你的擊中減少#%暴擊傷害加成","desecrated.stat_3566150527":"範圍內核心天賦也會賦予 每秒回復#%生命","desecrated.stat_3821543413":"範圍內核心天賦也會賦予 增加#%格擋機率","desecrated.stat_3395186672":"範圍內小型天賦也會賦予 增加#%強化攻擊造成的傷害","desecrated.stat_195270549":"召喚物破壞的護甲值等同於所造成物理傷害的#%","desecrated.stat_2475870935":"被征服的小型天賦也會賦予增加#%暈眩門檻","desecrated.stat_2653231923":"增加#%法術的魔力消耗效用","desecrated.stat_1040141381":"當你使用戰吼時恢復#%生命","desecrated.stat_2601021356":"被征服的小型天賦也會賦予增加#%混沌傷害","desecrated.stat_941368244":"玩家有#%更多冷卻時間恢復率","desecrated.stat_512071314":"怪物造成等同於傷害#%的額外閃電傷害","desecrated.stat_266564538":"範圍內小型天賦也會賦予 變形期間增加#%傷害","desecrated.stat_3222482040":"怪物擊中時有#%機率偷取暴擊、狂怒和耐力球","desecrated.stat_349586058":"區域會有多塊冰緩地面","desecrated.stat_1054098949":"+#%怪物元素抗性","desecrated.stat_2200661314":"怪物造成等同於傷害#%的額外混沌傷害","desecrated.stat_1898978455":"怪物傷害穿透#%元素抗性","desecrated.stat_1602294220":"範圍內小型天賦也會賦予 增加#%戰吼速度","desecrated.stat_4130878258":"區域含有額外#群法里登怪物","desecrated.stat_1911237468":"招架期間增加#%暈眩門檻","desecrated.stat_1629357380":"玩家正在持續被時空鎖鏈詛咒","desecrated.stat_1834658952":"範圍內小型天賦也會賦予 增加#%對完全破甲敵人造成的傷害","desecrated.stat_378796798":"範圍內小型天賦也會賦予 召喚物增加#%最大生命","desecrated.stat_3590792340":"增加#%魔力藥劑充能獲取","desecrated.stat_3796523155":"怪物身上的詛咒具有#%更少效果","desecrated.stat_484792219":"範圍內小型天賦也會賦予 增加#%暈眩門檻","desecrated.stat_1185341308":"範圍內核心天賦也會賦予 增加#%生命回復率","desecrated.stat_2149603090":"範圍內核心天賦也會賦予 增加#%冷卻時間恢復率","desecrated.stat_1495814176":"範圍內核心天賦也會賦予 招架期間增加#%暈眩門檻","desecrated.stat_211727":"怪物造成等同於傷害#%的額外冰冷傷害","desecrated.stat_1852184471":"範圍內小型天賦也會賦予 增加#%錘傷害","desecrated.stat_3998863698":"增加#%怪物的冰凍累積","desecrated.stat_2488361432":"增加#%怪物施法速度","desecrated.stat_2518900926":"植物技能增加#%傷害","desecrated.stat_1335369947":"增加#%變動物理詞綴的大小","desecrated.stat_139889694":"範圍內小型天賦也會賦予 增加#%火焰傷害","desecrated.stat_3936121440":"範圍內核心天賦也會賦予 增加#%凋零幅度","desecrated.stat_480796730":"#%至最大格擋機率","desecrated.stat_3757259819":"區域含有額外#群野獸","desecrated.stat_2306522833":"增加#%怪物移動速度","desecrated.stat_3873704640":"增加#%地圖含有的魔法怪物","desecrated.stat_818877178":"增加#%受招架減益效果的幅度","desecrated.stat_2570249991":"怪物為閃避的","desecrated.stat_1984618452":"增加#%怪物的感電機率","desecrated.stat_2416650879":"增加#%盛怒消耗效用","desecrated.stat_3793155082":"增加#%地圖含有的稀有怪物數量","desecrated.stat_2550456553":"稀有怪物有#個額外詞綴","desecrated.stat_2506820610":"怪物有#%機率在擊中時引起流血","desecrated.stat_2393315299":"增加#%變動暴擊詞綴的大小","desecrated.stat_2029171424":"玩家正在持續被衰弱詛咒","desecrated.stat_240445958":"區域含有額外#群亡靈","desecrated.stat_944643028":"範圍內小型天賦也會賦予 擊中時有#%機率造成流血","desecrated.stat_1436812886":"區域含有額外#群艾茲麥怪物","desecrated.stat_2508044078":"增加#%怪物造成的易燃幅度","desecrated.stat_2969557004":"範圍內核心天賦也會賦予 近戰擊中時，獲得#層盛怒","desecrated.stat_1846980580":"範圍內核心天賦也會賦予 #層最大盛怒","desecrated.stat_1879340377":"怪物破壞的護甲值等同於造成的#%物理傷害","desecrated.stat_3987691524":"盛怒的固有損失延後1秒開始","desecrated.stat_1890519597":"增加#%怪物傷害","desecrated.stat_2638756573":"範圍內小型天賦也會賦予 增加#%盟友的最大生命","desecrated.stat_3200877707":"技能有#%機率不消耗榮耀","desecrated.stat_1337740333":"範圍內小型天賦也會賦予 增加#%近戰傷害","desecrated.stat_231689132":"增加#%變動元素傷害詞綴的大小","desecrated.stat_1615901249":"增加#%祈願技能的最大能量","desecrated.stat_1980802737":"擲彈技能發射額外一個投射物","desecrated.stat_3574578302":"增加#%變動火焰詞綴的大小","desecrated.stat_1181501418":"#層最大盛怒","desecrated.stat_4181857719":"區域含有額外#群瓦爾怪物","desecrated.stat_4089835882":"範圍內小型天賦也會賦予 增加#%護甲值破壞","desecrated.stat_4142814612":"範圍內小型天賦也會賦予 鬥旗技能增加#%範圍效果","desecrated.stat_95249895":"#%更多怪物生命","desecrated.stat_391602279":"範圍內核心天賦也會賦予 增加#%你所施加之流血的幅度","desecrated.stat_1913583994":"增加#%怪物攻擊速度","desecrated.stat_2690740379":"範圍內小型天賦也會賦予 鬥旗技能增加#%持續時間","desecrated.stat_4181072906":"玩家擁有#%更少生命和能量護盾恢復率","desecrated.stat_133340941":"區域中有多個點燃地面","desecrated.stat_3171212276":"範圍內核心天賦也會賦予 增加#%魔力藥劑充能獲取","desecrated.stat_92381065":"怪物造成等同於傷害#%的額外火焰傷害","desecrated.stat_2753083623":"增加#%怪物的暴擊率","desecrated.stat_1309819744":"怪物發射#個額外投射物","desecrated.stat_1588049749":"怪物增加#%命中值","desecrated.stat_115425161":"增加#%怪物的暈眩累積","desecrated.stat_2549889921":"減少#%玩家獲得的藥劑充能","desecrated.stat_337935900":"怪物遭暴擊時，減少#%承受的額外傷害","desecrated.stat_1689473577":"區域含有額外#群超越的怪物","desecrated.stat_1756380435":"範圍內小型天賦也會賦予 召喚物#%混沌抗性","desecrated.stat_1505023559":"範圍內核心天賦也會賦予 增加#%流血持續時間","desecrated.stat_3386297724":"範圍內核心天賦也會賦予 #%技能魔力消耗轉換為生命消耗","desecrated.stat_2949706590":"區域含有額外#群鍛鐵守衛","desecrated.stat_2056107438":"範圍內核心天賦也會賦予 增加#%戰吼冷卻時間恢復率","desecrated.stat_554690751":"玩家正在持續被元素要害詛咒","desecrated.stat_970480050":"被征服的小型天賦也會賦予增加#%護甲值","desecrated.stat_95221307":"怪物有#%機率在擊中時造成中毒","desecrated.stat_2907381231":"範圍內核心天賦也會賦予 鬥旗技能增加#%生成的榮耀","desecrated.stat_3592067990":"區域含有額外#群染疫的怪物","desecrated.stat_4264952559":"被征服的小型天賦也會賦予增加#%生命回復率","desecrated.stat_1459321413":"增加#%流血持續時間","desecrated.stat_2887760183":"怪物獲得等同於最大生命#%的額外最大能量護盾","desecrated.stat_1058934731":"暫時召喚物技能具有 # 召出召喚物上限","desecrated.stat_2135541924":"範圍內核心天賦也會賦予 對你的擊中增加#%暴擊率","desecrated.stat_1079292660":"若你近期格擋過，增加#%能量護盾充能率","desecrated.stat_2539290279":"怪物為裝甲的","desecrated.stat_3477720557":"區域會有多塊感電地面","desecrated.stat_1590846356":"範圍內小型天賦也會賦予 植物技能增加#%傷害","desecrated.stat_1283490138":"被征服的小型天賦也會賦予增加#%元素異常狀態門檻","desecrated.stat_872504239":"使用錘時，增加#%暈眩累積","desecrated.stat_1994551050":"增加#%怪物異常狀態門檻","desecrated.stat_4101943684":"增加#%怪物的暈眩門檻","desecrated.stat_2374711847":"範圍內核心天賦也會賦予 奉獻技能增加#%持續時間","desecrated.stat_1892122971":"範圍內小型天賦也會賦予 若你近期消耗過屍體，增加#%傷害","desecrated.stat_2580617872":"範圍內核心天賦也會賦予 增加#%你身上的減益效果緩速程度","desecrated.stat_30438393":"範圍內小型天賦也會賦予 召喚物有#%額外物理傷害減免","desecrated.stat_57326096":"#%怪物暴擊傷害加成","sanctum.stat_767926824":"澤洛克，永恆之靈掉落祝福之絆","sanctum.stat_3840591093":"澤洛克，永恆之靈掉落力抗黑暗","sanctum.stat_2878762585":"有#%機率避免敵人擊中時失去決心","sanctum.stat_4057192895":"完成一個房間時，獲得#個聖水","sanctum.stat_3376488707":"#%全部最大抗性","sanctum.stat_1307773596":"災魘先鋒後，奧瑞厄斯幣轉化至經驗","sanctum.stat_315260783":"災魘先鋒後，奧瑞厄斯幣轉化至聖物","sanctum.stat_1019656601":"擊敗災魘先鋒時，奧瑞厄斯幣轉化至玷汙通貨","sanctum.stat_2149490821":"澤洛克．永恆之靈造成#%更多傷害","sanctum.stat_2226900052":"澤洛克．永恆之靈承受#%更多傷害","sanctum.stat_1175354969":"災魘先鋒掉落1個額外祈禱","sanctum.stat_3878191575":"澤洛克，永恆之靈掉落額外1個巨靈之幣","sanctum.stat_502549687":"擊敗災魘先鋒時，複製最多#隨機獎勵","sanctum.stat_3909654181":"怪物增加#%攻擊、施放、移動速度","sanctum.stat_3114474137":"怪物增加#%傷害","sanctum.stat_1890519597":"增加#%怪物造成的傷害","sanctum.stat_1737465970":"增加#%護甲值","sanctum.stat_3470883829":"#%額外物理傷害減免","sanctum.stat_2948404493":"對你的擊中減少#%暴擊傷害加成","sanctum.stat_978111083":"增加#%你身上的減益效果緩速程度","sanctum.stat_1016362888":"增加#%護甲、閃避、和能量護盾","sanctum.stat_698936647":"你的護甲、閃避、和能量護盾為0","sanctum.stat_1040593638":"閃避翻滾距離#公尺","sanctum.stat_1707887759":"增加#%最大能量護盾","sanctum.stat_3882471944":"增加#%閃避值","sanctum.stat_1200789871":"增加#%最大生命","sanctum.stat_1416455556":"增加#%移動速度","sanctum.stat_3128852541":"#%全部抗性","sanctum.stat_3134588943":"增加#%避免因敵人近戰擊中而失去榮譽的機率","sanctum.stat_1798691236":"增加#%避免因敵人投射物擊中而失去決心的機率","sanctum.stat_2284543592":"若你近期被擊中，則有#%機率避免由於敵人擊中的榮譽損失","sanctum.stat_3226329527":"頭目增加承受#%傷害","sanctum.stat_2469854926":"澤洛克，永恆之靈掉落時空之物","sanctum.stat_2821715641":"澤洛克，永恆之靈掉落絲克瑪的決意","sanctum.stat_3059754769":"澤洛克，永恆之靈掉落沙瀑面紗","sanctum.stat_2207905451":"增加#%頭目傷害","sanctum.stat_408585189":"增加#%稀有怪物承受傷害","sanctum.stat_199414195":"稀有怪物增加#%傷害","sanctum.stat_729354668":"增加#%怪物掉落的鑰匙數量","sanctum.stat_1680962389":"增加#%怪物掉落聖物的數量","sanctum.stat_1388771661":"增加#%決心護盾","sanctum.stat_3889616543":"沒有失去決心時，決心護盾恢復加速#%","sanctum.stat_3621177126":"敵人擊中會根據#%護甲使決心輕減","sanctum.stat_774484840":"當被擊人擊中時，有#%機率使決心輕減為2倍","sanctum.stat_3554921410":"增加#%陷阱造成的傷害","sanctum.stat_3170238729":"當你獲得一把鑰匙時，有#%機率獲得另一把","sanctum.stat_3096543632":"#%至最大榮譽抗性","sanctum.stat_1960517795":"有#%機率避免獲得苦痛","sanctum.stat_2545161750":"不會恢復榮譽","sanctum.stat_3870327403":"有#%機率讓你在失去所有榮譽時，改為保有1榮譽","sanctum.stat_2155917449":"完成一個樓層時，有#%機率使你的每一把鑰匙升級","sanctum.stat_2410906123":"#決心護盾","sanctum.stat_142859883":"敵人擊中有#%決心輕減","sanctum.stat_2363402715":"噴泉有#%機率賦予兩倍聖水","sanctum.stat_3237367570":"試煉地圖上的房間為未知","sanctum.stat_2287831219":"#%至榮譽抗性","sanctum.stat_1583320325":"增加#%恢復的榮譽","sanctum.stat_2150725270":"受到的傷害無法被吸收","sanctum.stat_386901949":"試煉地圖額外揭露1個房間","sanctum.stat_3970123360":"增加#%最大榮譽","sanctum.stat_4191312223":"最大榮譽為1","sanctum.stat_290775436":"商人有1個額外選擇","sanctum.stat_3096446459":"增加#%販售價格","sanctum.stat_231205265":"怪物有#%機率掉落兩倍聖水","sanctum.stat_2283325632":"不會有恩惠","sanctum.stat_3865020351":"擊殺頭目時，恢復#榮譽","sanctum.stat_2492340460":"膜拜一座馬拉克斯神殿時，恢復#榮譽","sanctum.stat_521869848":"拾起一把鑰匙時，恢復#榮譽","sanctum.stat_2114314842":"完成房間時，恢復#榮譽","sanctum.stat_2393318075":"在試煉開始時獲得#個聖水","sanctum.stat_1512067281":"不能和等級低於#的試煉一起使用","sanctum.stat_3182333322":"當套用至試煉時，此物品會被摧毀","sanctum.sanctum_effect_62326":"使用 磨礪之爪","sanctum.sanctum_effect_15442":"使用 恐懼面具","sanctum.sanctum_effect_41921":"使用 致命陷阱","sanctum.sanctum_effect_62584":"使用 暗坑","sanctum.sanctum_effect_21680":"使用 低淺之河","sanctum.sanctum_effect_40008":"使用 鈍劍","sanctum.sanctum_effect_56047":"使用 快速流沙","sanctum.sanctum_effect_16773":"使用 損壞鎖撬","sanctum.sanctum_effect_13820":"使用 腳兔","sanctum.sanctum_effect_44476":"使用 氾濫之河","sanctum.sanctum_effect_46242":"使用 補償","sanctum.sanctum_effect_61003":"使用 漏水袋","sanctum.sanctum_effect_35767":"使用 通行稅","sanctum.sanctum_effect_59642":"使用 死亡稅","sanctum.sanctum_effect_35912":"使用 枯竭水井","sanctum.sanctum_effect_13875":"使用 尖刺貝殼","sanctum.sanctum_effect_359":"使用 飢餓獠牙","sanctum.sanctum_effect_19039":"使用 被烙印的芭芭拉卡","sanctum.sanctum_effect_9350":"使用 可疑的同情者","sanctum.sanctum_effect_4682":"使用 尊敬的挑戰者","sanctum.sanctum_effect_34448":"使用 黑煙","sanctum.sanctum_effect_44243":"使用 占卜水晶","sanctum.sanctum_effect_34561":"使用 貿易關稅","sanctum.sanctum_effect_24536":"使用 能說會道","sanctum.sanctum_effect_44836":"使用 玉璽","sanctum.sanctum_effect_38171":"使用 卡洛翰恩典","sanctum.sanctum_effect_20573":"使用 凜冬乾旱","sanctum.sanctum_effect_24603":"使用 贏來的榮譽","sanctum.sanctum_effect_47837":"使用 阿卡莉的守護","sanctum.sanctum_effect_3157":"使用 發光寶珠","sanctum.sanctum_effect_43384":"使用 蒙蔽視線","sanctum.sanctum_effect_17084":"使用 紅煙","sanctum.sanctum_effect_1198":"使用 金煙","sanctum.sanctum_effect_28906":"使用 紫煙","sanctum.sanctum_effect_32300":"使用 陰森鐮刀","sanctum.sanctum_effect_44077":"使用 奧爾巴拉的皮甲","sanctum.sanctum_effect_34499":"使用 絲克瑪的披風","sanctum.sanctum_effect_13598":"使用 勇士項鍊","sanctum.sanctum_effect_50613":"使用 不起眼的磚","sanctum.sanctum_effect_30866":"使用 片刻和平","sanctum.sanctum_effect_53929":"使用 尖刺入口","sanctum.sanctum_effect_48875":"使用 破爛眼罩","sanctum.sanctum_effect_38381":"使用 口乾舌燥","sanctum.sanctum_effect_5501":"使用 屈辱紋身","sanctum.sanctum_effect_45401":"使用 岔河","sanctum.sanctum_effect_31580":"使用 喚雨者","sanctum.sanctum_effect_14131":"使用 騙人鏡子","sanctum.sanctum_effect_34171":"使用 出血","sanctum.sanctum_effect_9121":"使用 全視之眼","sanctum.sanctum_effect_51140":"使用 璀璨珍珠","sanctum.sanctum_effect_57507":"使用 粘稠膿液","sanctum.sanctum_effect_46977":"使用 木人像","sanctum.sanctum_effect_41741":"使用 血紅瓶","sanctum.sanctum_effect_29924":"使用 華麗匕首","sanctum.sanctum_effect_6090":"使用 刺客之刃","sanctum.sanctum_effect_38167":"使用 附魔之甕","sanctum.sanctum_effect_59406":"使用 腎上腺素瓶","sanctum.sanctum_effect_45428":"使用 財富之鏡","sanctum.sanctum_effect_54204":"使用 奧爾巴拉雕像","sanctum.sanctum_effect_28826":"使用 聖水","sanctum.sanctum_effect_40142":"使用 青春之泉","sanctum.sanctum_effect_51458":"使用 銀聖杯","sanctum.sanctum_effect_41498":"使用 黑珍珠","sanctum.sanctum_effect_52622":"使用 芭芭拉的禮物","sanctum.sanctum_effect_60796":"使用 骰子","sanctum.sanctum_effect_3716":"使用 上行之路","sanctum.sanctum_effect_27130":"使用 聖鏡","sanctum.sanctum_effect_30042":"使用 水晶碎片","sanctum.sanctum_effect_379":"使用 光亮漆","sanctum.sanctum_effect_18125":"使用 忘卻傳統","sanctum.sanctum_effect_35605":"使用 飢荒季節","sanctum.sanctum_effect_56996":"使用 流言四起","sanctum.sanctum_effect_32085":"使用 高昂援助","sanctum.sanctum_effect_25062":"使用 束縛連鎖","sanctum.sanctum_effect_9853":"使用 無法觸碰","sanctum.sanctum_effect_30450":"使用 生鏽木槌","sanctum.sanctum_effect_24131":"使用 虛弱肉體","sanctum.sanctum_effect_28313":"使用 惡魔之翼","sanctum.sanctum_effect_30473":"使用 磨損涼鞋","sanctum.sanctum_effect_43834":"使用 否定寶珠","sanctum.sanctum_effect_55120":"使用 傳統之需","sanctum.sanctum_effect_6958":"使用 鑿石","sanctum.sanctum_effect_45600":"使用 玻璃碎片","sanctum.sanctum_effect_35578":"使用 鐵手鐐","sanctum.sanctum_effect_48487":"使用 鋒利箭矢","sanctum.sanctum_effect_16335":"使用 破碎盾牌","sanctum.sanctum_effect_55502":"使用 腐蝕藥劑","sanctum.sanctum_effect_62382":"使用 狡猾冥約","sanctum.sanctum_effect_27532":"使用 強力冥約","sanctum.sanctum_effect_60079":"使用 棄置之地冥約","sanctum.sanctum_effect_48548":"使用 折磨冥約","sanctum.sanctum_effect_0":"使用 ","skill.shield_block":"賦予技能: 等級 # 舉盾","skill.mana_drain":"賦予技能: 等級 # 魔力吸取","skill.power_siphon":"賦予技能: 等級 # 力量抽取","skill.summon_skeleton_warrior":"賦予技能: 等級 # 骷髏戰士召喚物","skill.malice":"賦予技能: 等級 # 絕滅恨惡","skill.sigil_of_power":"賦予技能: 等級 # 咒符之力","skill.lightning_bolt":"賦予技能: 等級 # 雷彈","skill.volatile_dead":"賦予技能: 等級 # 致命之息","skill.firebolt":"賦予技能: 等級 # 火彈","skill.bone_blast":"賦予技能: 等級 # 骨之爆破","skill.discipline":"賦予技能: 等級 # 紀律","skill.chaosbolt":"賦予技能: 等級 # 混沌弩箭","skill.freezing_shards":"賦予技能: 等級 # 冰凍裂片","skill.unique_dusk_vigil_triggered_blazing_cluster":"賦予技能: 等級 # 餘燼齊射","skill.living_bomb_player":"賦予技能: 等級 # 活體炸彈","skill.unique_earthbound_triggered_spark":"賦予技能: 等級 # 電球","skill.parry":"賦予技能: 等級 # 招架","skill.purity_of_fire":"賦予技能: 等級 # 火焰淨化","skill.corpse_cloud_triggered":"賦予技能: 等級 # 分解","skill.unique_breach_lightning_bolt":"賦予技能: 等級 # 雷彈","skill.purity_of_lightning":"賦予技能: 等級 # 閃電淨化","skill.purity_of_ice":"賦予技能: 等級 # 冰霜淨化","skill.spellslinger_invocation":"賦予技能: 等級 # 拋法者","skill.feast_of_flesh":"賦予技能: 等級 # 血肉盛宴","skill.consecrate":"賦予技能: 等級 # 奉獻","skill.unleash":"賦予技能: 等級 # 釋放","skill.galvanic_field":"賦予技能: 等級 # 電光領域","skill.fulmination":"賦予技能: 等級 # 劇烈爆發","skill.enervating_nova":"賦予技能: 等級 # 超能新星","skill.solar_orb":"賦予技能: 等級 # 日耀球","skill.reap":"賦予技能: 等級 # 收割","skill.corpse_cloud":"賦予技能: 等級 # 分解","skill.cast_on_block":"賦予技能: 等級 # 格擋時施放","skill.gemini_surge":"賦予技能: 等級 # 雙靈波動","skill.harbinger_of_madness":"賦予技能: 等級 # 神諭之狂","skill.phantasmal_arrow":"賦予技能: 等級 # 幻影箭矢","skill.spirit_vessel_companion":"賦予技能: 等級 # 魂靈容器","skill.atziri_herald":"賦予技能: 等級 # 女皇之捷","skill.hyena_cackle":"賦予技能: 等級 # 奸笑鬣狗群","skill.sigil_of_life":"賦予技能: 等級 # 新生之儀","skill.runic_tempering":"賦予技能: 等級 # 符文冶鍊","skill.summon_mist_raven":"賦予技能: 等級 # 迷霧渡鴉","skill.black_powder_blitz_reservation":"賦予技能: 等級 # 火藥疾行","skill.sanguine_revelry":"賦予技能: 等級 # 腥紅狂歡","skill.future_past":"賦予技能: 等級 # 未來昔日","skill.ancient_gifts":"賦予技能: 等級 # 荒林禮贈","skill.herald_of_ash":"賦予技能: 等級 # 灰燼之捷","skill.herald_of_ice":"賦予技能: 等級 # 冰霜之捷","skill.herald_of_thunder":"賦予技能: 等級 # 閃電之捷","skill.scattering_calamity":"賦予技能: 等級 # 他的散布災禍","skill.cast_on_charm_use":"賦予技能: 等級 # 使用護符時施放","skill.pinnacle_of_power":"賦予技能: 等級 # 力量巔峰","skill.crushing_fear":"賦予技能: 等級 # 死懼碎擊","skill.valakos_charge":"賦予技能: 等級 # 瓦拉庫的衝鋒","skill.withering_presence":"賦予技能: 等級 # 凋零光環","skill.crackling_palm":"賦予技能: 等級 # 閃光掌","skill.summon_azmerian_wolf":"賦予技能: 等級 # 阿茲莫里巨狼","skill.shattering_spite":"賦予技能: 等級 # 憎惡碎綻","skill.blink":"賦予技能: 等級 # 閃現","skill.triggered_molten_shower":"賦予技能: 等級 # 熔火噴濺","skill.molten_crash":"賦予技能: 等級 # 熔岩破滅","skill.grave_command":"賦予技能: 等級 # 他的死墓命令","skill.requiem_ammo":"賦予技能: 等級 # 安魂之奏","skill.his_winnowing_flame":"賦予技能: 等級 # 他的飛舞烈焰","skill.life_remnants":"賦予技能: 等級 # 生命痕跡","skill.midnight_star":"賦予技能: 等級 # 午夜天頂","skill.summon_spiraling_conspiracy":"賦予技能: 等級 # 邪鴉旋纏","skill.icestorm":"賦予技能: 等級 # 冰風暴","skill.heart_of_ice":"賦予技能: 等級 # 冰雪之心","skill.exploding_poison_toad":"賦予技能: 等級 # 爆發沼地蟾蜍","skill.mirror_of_refraction":"賦予技能: 等級 # 鏡面折射","skill.vile_disruption":"賦予技能: 等級 # 他的惡毒入侵","skill.his_foul_emergence":"賦予技能: 等級 # 他的惡臭降臨","skill.cast_lightning_spell_on_hit":"賦予技能: 等級 # 雷神之怒","skill.chaos_surge":"賦予技能: 等級 # 混沌波動","skill.coiling_bolts":"賦予技能: 等級 # 寂纏彈","skill.azmerian_swarm":"賦予技能: 等級 # 阿茲莫里群落","skill.nightfall_soaring_midnight":"賦予技能: 等級 # 午夜飛掠","skill.starborn_onslaught":"賦予技能: 等級 # 星裔猛襲","skill.righteous_descent":"賦予技能: 等級 # 神翼懲降","skill.abyssal_living_bomb":"賦予技能: 等級 # 解脫","skill.trinity":"賦予技能: 等級 # 三相","skill.eternal_rage":"賦予技能: 等級 # 無盡怒火","skill.cast_on_critical_strike":"賦予技能: 等級 # 暴擊時施放","skill.elemental_conflux":"賦予技能: 等級 # 元素匯流","skill.archmage":"賦予技能: 等級 # 大法師","skill.cast_on_dodge":"賦予技能: 等級 # 閃避時施放","skill.wolf_pack":"賦予技能: 等級 # 召喚惡狼","skill.blink_reservation":"賦予技能: 等級 # 閃現","skill.mirage_archer":"賦予技能: 等級 # 幻影射手","skill.sacrifice":"賦予技能: 等級 # 獻祭","skill.elemental_invocation":"賦予技能: 等級 # 元素祈願","skill.cast_on_elemental_ailment":"賦予技能: 等級 # 元素異常狀態時施放","skill.summon_rhoa_mount":"賦予技能: 等級 # 恐喙鳥坐騎","skill.feral_invocation":"賦予技能: 等級 # 野性祈求","skill.overwhelming_presence":"賦予技能: 等級 # 壓倒性的存在","skill.mana_remnants":"賦予技能: 等級 # 魔力痕跡","skill.plague_bearer":"賦予技能: 等級 # 病疫之難","skill.reapers_invocation":"賦予技能: 等級 # 收割者的祈願","skill.impurity":"賦予技能: 等級 # 不淨","skill.new_new_arctic_armour":"賦予技能: 等級 # 極地裝甲","skill.time_of_need":"賦予技能: 等級 # 緊急時刻","skill.attrition":"賦予技能: 等級 # 損耗","skill.iron_ward":"賦予技能: 等級 # 鋼鐵守護","skill.defiance_banner_reservation":"賦予技能: 等級 # 反抗之旗","skill.lingering_illusion":"賦予技能: 等級 # 殘留幻象","skill.cast_on_minion_death":"賦予技能: 等級 # 召喚物死亡時施放","skill.trail_of_caltrops":"賦予技能: 等級 # 蒺藜之徑","skill.war_banner_reservation":"賦予技能: 等級 # 戰爭之旗","skill.magma_barrier":"賦予技能: 等級 # 熔岩屏障","skill.ravenous_swarm":"賦予技能: 等級 # 貪婪蟲群","skill.convalescence":"賦予技能: 等級 # 恢復期","skill.raging_spirits":"賦予技能: 等級 # 憤怒狂靈","skill.the_stars_answer":"賦予技能: 等級 # 群星回應","skill.wind_dancer":"賦予技能: 等級 # 風魔舞者","skill.dread_banner_reservation":"賦予技能: 等級 # 恐懼之旗","skill.barrier_invocation":"賦予技能: 等級 # 屏障祈願","skill.herald_of_plague":"賦予技能: 等級 # 瘟疫之捷","skill.herald_of_blood":"賦予技能: 等級 # 鮮血之捷","skill.alchemists_boon":"賦予技能: 等級 # 煉金師恩惠","skill.combat_frenzy":"賦予技能: 等級 # 戰鬥狂怒","skill.ghost_dance":"賦予技能: 等級 # 鬼魂之舞","skill.siphon_elements":"賦予技能: 等級 # 虹吸元素","skill.shard_scavenger":"賦予技能: 等級 # 碎片清除者","skill.savage_fury":"賦予技能: 等級 # 殘猛怒氣","skill.charge_regulation":"賦予技能: 等級 # 充能調節","skill.scavenged_plating":"賦予技能: 等級 # 拾荒者護板","skill.berserk":"賦予技能: 等級 # 狂戰","skill.barkskin":"賦予技能: 等級 # 木質外膚","skill.briarpatch":"賦予技能: 等級 # 荊棘叢","skill.fireball":"賦予技能: 等級 # 火球","wisdom":"知識卷軸","transmute":"蛻變石","greater-orb-of-transmutation":"高階蛻變石","perfect-orb-of-transmutation":"完美蛻變石","aug":"增幅石","greater-orb-of-augmentation":"高階增幅石","perfect-orb-of-augmentation":"完美增幅石","chance":"機會石","alch":"點金石","chaos":"混沌石","greater-chaos-orb":"高階混沌石","perfect-chaos-orb":"完美混沌石","vaal":"瓦爾寶珠","regal":"富豪石","greater-regal-orb":"高階富豪石","perfect-regal-orb":"完美富豪石","exalted":"崇高石","greater-exalted-orb":"高階崇高石","perfect-exalted-orb":"完美崇高石","divine":"神聖石","annul":"無效石","artificers":"巧匠石","fracturing-orb":"破裂石","mirror":"卡蘭德的魔鏡","hinekoras-lock":"悉妮蔻拉的髮絲","cryptic-key":"晦澀之鑰","sep":"未切割的技能寶石","lesser-jewellers-orb":"低階工匠石","greater-jewellers-orb":"高階工匠石","perfect-jewellers-orb":"完美工匠石","scrap":"護甲片","whetstone":"磨刀石","etcher":"奧術蝕刻師","bauble":"玻璃彈珠","gcp":"寶石匠的稜鏡","transmutation-shard":"蛻變石碎片","chance-shard":"機率碎片","regal-shard":"富豪石碎片","artificers-shard":"工匠碎片","idol-of-estazunti":"艾斯祖太之偶","runic-splinter":"符文斷片","kulemaks-invitation":"骷髏馬克的邀請","breachlord-sac":"裂痕領主囊腫","cowardly-fate":"怯懦之運","deadly-fate":"致命之運","victorious-fate":"勝利之運","ancient-crisis-fragment":"遠古危機碎片","faded-crisis-fragment":"褪色危機碎片","weathered-crisis-fragment":"風化危機碎片","primary-calamity-fragment":"第一災厄碎片","secondary-calamity-fragment":"第二災厄碎片","tertiary-calamity-fragment":"第三災厄碎片","origin-spark":"原初光輝","origin-cradle":"原初搖籃","origin-core":"原初核心","twilight-reliquary-key":"黎明寶庫鑰匙","xeshts-reliquary-key":"烈許的寶庫鑰匙","the-trialmasters-reliquary-key":"試煉大師的寶庫鑰匙","ritualistic-reliquary-key":"儀式寶庫鑰匙","tangmazus-reliquary-key":"湯馬祖的寶庫鑰匙","olroths-reliquary-key":"奧爾羅斯的寶庫鑰匙","the-arbiters-reliquary-key":"仲裁者的寶庫鑰匙","against-the-darkness":"澤洛克的寶庫鑰匙：力抗黑暗","sandstorm-visage":"澤洛克的寶庫鑰匙：沙瀑面紗","blessed-bonds":"澤洛克的寶庫鑰匙：祝福之絆","sekhemas-resolve":"澤洛克的寶庫鑰匙：絲克瑪的決意","temporalis":"澤洛克的寶庫鑰匙：時空之物","azmeri-reliquary-key":"阿茲莫里的寶庫鑰匙","verisium":"維里西姆","exceptional-verisium":"卓越維里西姆","mutated-verisium":"突變維里西姆","corrupted-verisium":"汙染維里西姆","founders-verisium":"始創維里西姆","medveds-crest-of-the-circle":"梅德偉的圓環之徽","voranas-crest-of-the-scythe":"沃拉娜的鐮刀之徽","uhtreds-crest-of-the-chalice":"烏特雷的聖杯之徽","olroths-crest-of-the-sun":"奧爾羅斯的烈陽之徽","runic-alloy":"符文合金","adaptive-alloy":"適應合金","protective-alloy":"防護合金","expansive-alloy":"延展合金","swift-alloy":"迅捷合金","cyclonic-alloy":"氣旋合金","prismatic-alloy":"煥彩合金","mystic-alloy":"秘能合金","sovereign-alloy":"君主合金","celestial-alloy":"星界合金","transcendent-alloy":"超凡合金","the-runebinders-alloy":"符文縛者的合金","the-runefathers-alloy":"符文之父的合金","venerable-starlit-ore":"古老星耀礦石","revered-starlit-ore":"崇敬星耀礦石","veridical-starlit-ore":"真切星耀礦石","warding-starlit-ore":"庇護星耀礦石","starlit-ore":"星耀礦石","liquid-verisium":"液態維里西姆","lesser-desert-rune":"低階沙漠符文","lesser-glacial-rune":"低階冰川符文","lesser-storm-rune":"低階暴風符文","lesser-iron-rune":"低階鍛鐵符文","lesser-body-rune":"低階肉體符文","lesser-mind-rune":"低階心靈符文","lesser-rebirth-rune":"低階重生符文","lesser-inspiration-rune":"低階啟發符文","lesser-stone-rune":"低階岩石符文","lesser-vision-rune":"低階遠見符文","lesser-robust-rune":"低階堅實符文","lesser-adept-rune":"低階嫻熟符文","lesser-resolve-rune":"低階決心符文","lesser-ward-rune":"低階保護符文","lesser-charging-rune":"低階充能符文","desert-rune":"沙漠符文","glacial-rune":"冰川符文","storm-rune":"暴風符文","iron-rune":"鍛鐵符文","body-rune":"肉體符文","mind-rune":"心靈符文","rebirth-rune":"重生符文","inspiration-rune":"啟發符文","stone-rune":"岩石符文","vision-rune":"遠見符文","robust-rune":"堅實符文","adept-rune":"嫻熟符文","resolve-rune":"決心符文","ward-rune":"保護符文","charging-rune":"充能符文","greater-desert-rune":"高階沙漠符文","greater-glacial-rune":"高階冰川符文","greater-storm-rune":"高階暴風符文","greater-iron-rune":"高階鍛鐵符文","greater-body-rune":"高階肉體符文","greater-mind-rune":"高階心靈符文","greater-rebirth-rune":"高階重生符文","greater-inspiration-rune":"高階啟發符文","greater-stone-rune":"高階岩石符文","greater-vision-rune":"高階遠見符文","greater-robust-rune":"高階堅實符文","greater-adept-rune":"高階嫻熟符文","greater-resolve-rune":"高階決心符文","greater-ward-rune":"高階保護符文","greater-charging-rune":"高階充能符文","perfect-desert-rune":"完美沙漠符文","perfect-glacial-rune":"完美冰川符文","perfect-storm-rune":"完美暴風符文","perfect-iron-rune":"完美鍛鐵符文","perfect-body-rune":"完美肉體符文","perfect-mind-rune":"完美心靈符文","perfect-rebirth-rune":"完美重生符文","perfect-inspiration-rune":"完美啟發符文","perfect-stone-rune":"完美岩石符文","perfect-vision-rune":"完美遠見符文","perfect-robust-rune":"完美堅實符文","perfect-adept-rune":"完美嫻熟符文","perfect-resolve-rune":"完美決心符文","perfect-ward-rune":"完美保護符文","perfect-charging-rune":"完美充能符文","greater-rune-of-leadership":"高階領導符文","greater-rune-of-tithing":"高階奉獻符文","greater-rune-of-alacrity":"高階迅捷符文","greater-rune-of-nobility":"高階崇高符文","hedgewitch-assandras-rune-of-wisdom":"流浪女巫艾珊德菈的智慧符文","saqawals-rune-of-the-sky":"斯卡沃的天空符文","fenumus-rune-of-agony":"菲恩絲的苦痛符文","farruls-rune-of-grace":"費爾羅的優雅符文","farruls-rune-of-the-chase":"費爾羅的追擊符文","craiceanns-rune-of-warding":"奎爾珊的守護符文","saqawals-rune-of-memory":"斯卡沃的記憶符文","saqawals-rune-of-erosion":"斯卡沃的侵蝕符文","farruls-rune-of-the-hunt":"費爾羅的狩獵符文","craiceanns-rune-of-recovery":"奎爾珊的恢復符文","courtesan-mannans-rune-of-cruelty":"花魁蔓南的殘酷符文","thane-grannells-rune-of-mastery":"爵士格蘭內爾的專精符文","fenumus-rune-of-spinning":"菲恩絲的轉動符文","countess-seskes-rune-of-archery":"伯爵夫人瑟絲可的箭術符文","thane-girts-rune-of-wildness":"爵士格特的野性符文","fenumus-rune-of-draining":"菲恩絲的流失符文","thane-myrks-rune-of-summer":"爵士邁爾克的盛夏符文","lady-hestras-rune-of-winter":"赫絲緹菈女士的寒冬符文","thane-lelds-rune-of-spring":"爵士勒爾德的暖春符文","the-greatwolfs-rune-of-claws":"巨狼之爪符文","the-greatwolfs-rune-of-willpower":"巨狼意志符文","rune-of-vitality":"崇敬活力符文","rune-of-the-hunt":"崇敬狩獵符文","rune-of-acrobatics":"崇敬巧技符文","rune-of-culmination":"崇敬終點符文","rune-of-renown":"崇敬聲望符文","rune-of-accumulation":"崇敬積累符文","rune-of-foundations":"崇敬基準符文","rune-of-the-prism":"崇敬稜鏡符文","rune-of-the-blossom":"崇敬精通符文","rune-of-consistency":"崇敬連貫符文","rune-of-reach":"崇敬觸及符文","rune-of-vital-flame":"崇敬生命火焰符文","rune-of-confrontation":"崇敬對峙符文","masterwork-rune":"匠鍛符文","passion-of-aldur":"阿德爾的熱情","breath-of-aldur":"阿德爾的吐息","ire-of-aldur":"阿德爾的聖怒","betrayal-of-aldur":"阿德爾的背叛","serles-triumph":"瑟雷的凱旋","cadigans-epiphany":"卡迪根的頓悟","astrids-creativity":"阿斯垂德的創造","uhtreds-sidereus":"烏特雷的星空","kolrs-hunt":"克洛爾的狩獵","voranas-carnage":"沃拉娜的殘殺","thruds-might":"索魯德的強權","medveds-tending":"梅德偉的照料","katlas-gloom":"卡特拉的愁悵","aldurs-legacy":"阿德爾的傳承","warding-rune-of-reinforcement":"增援保護符文","warding-rune-of-protection":"護佑保護符文","warding-rune-of-disintegration":"崩解保護符文","warding-rune-of-desperation":"絕望保護符文","warding-rune-of-symbiosis":"共生保護符文","warding-rune-of-courage":"勇氣保護符文","warding-rune-of-stability":"穩定保護符文","warding-rune-of-glancing":"斜擦保護符文","warding-rune-of-heart":"心源保護符文","warding-rune-of-nourishment":"滋養保護符文","warding-rune-of-annihilation":"殲滅保護符文","warding-rune-of-armature":"鎧甲保護符文","warding-rune-of-obsession":"執念保護符文","warding-rune-of-equinox":"均衡保護符文","warding-rune-of-salvaging":"救援保護符文","warding-rune-of-bodyguards":"護衛保護符文","warding-rune-of-hollowing":"空蝕保護符文","ancient-rune-of-splinters":"遠古分裂符文","ancient-rune-of-dueling":"遠古決鬥符文","ancient-rune-of-the-titan":"遠古泰坦符文","ancient-rune-of-shattering":"遠古粉碎符文","ancient-rune-of-prowess":"遠古卓越符文","ancient-rune-of-control":"遠古控制符文","ancient-rune-of-discovery":"遠古探索符文","ancient-rune-of-decay":"遠古腐朽符文","ancient-rune-of-witchcraft":"遠古巫術符文","ancient-rune-of-the-horde":"遠古部族符文","ancient-rune-of-animosity":"遠古敵意符文","ancient-rune-of-detonation":"遠古引爆符文","ancient-rune-of-retaliation":"遠古復仇符文","legacy-of-bramblejack":"傳承．刺棘寶甲","legacy-of-blackbraid":"傳承．黑辮","legacy-of-edyrns-tusks":"傳承．埃狄恩的曲牙","legacy-of-kingsguard":"傳承．王衛","legacy-of-bristleboar":"傳承．鬃豬","legacy-of-foxshade":"傳承．狐毛鎧","legacy-of-ashrend":"傳承．拂燼","legacy-of-briskwrap":"傳承．荒途","legacy-of-the-unleashed":"傳承．束縛","legacy-of-horns-of-bynden":"傳承．賓登之角","legacy-of-wings-of-caelyn":"傳承．凱林之翼","legacy-of-ezomyte-peak":"傳承．艾茲麥的榮光","legacy-of-deidbell":"傳承．喪鐘","legacy-of-elevore":"傳承．愛勒弗","legacy-of-starkonjas-head":"傳承．斯塔空加之首","legacy-of-crown-of-thorns":"傳承．刺棘之冠","legacy-of-greymake":"傳承．灰製","legacy-of-erians-cobble":"傳承．埃里安的鵝卵石","legacy-of-the-smiling-knight":"傳承．微笑騎士","legacy-of-the-vile-knight":"傳承．惡劣騎士","legacy-of-northpaw":"傳承．北方之爪","legacy-of-candlemaker":"傳承．製燭者","legacy-of-deathblow":"傳承．致命一擊","legacy-of-legionstride":"傳承．帝國之靴","legacy-of-trampletoe":"傳承．踐踏之鞋","legacy-of-briarpatch":"傳承．薔薇眼罩","legacy-of-bushwhack":"傳承．突襲","legacy-of-wanderlust":"傳承．苦行之履","legacy-of-the-knight-errant":"傳承．漂泊騎士","legacy-of-oberns-bastion":"傳承．歐伯恩的壁壘","legacy-of-dionadair":"傳承．捍衛者","legacy-of-wulfsbane":"傳承．狼之禍","legacy-of-chernobogs-pillar":"傳承．五芒屏障","legacy-of-alkem-eira":"傳承．神諭","legacy-of-oaksworn":"傳承．橡誓者","legacy-of-dunkelhalt":"傳承．唐克哈特","legacy-of-rondel-de-ezo":"傳承．隆德爾．德．艾佐","legacy-of-brynhands-mark":"傳承．布林漢的印記","legacy-of-trenchtimbre":"傳承．壕溝之音","legacy-of-mjölner":"傳承．沉默之雷","legacy-of-twisted-empyrean":"傳承．畸變星穹","legacy-of-hoghunt":"傳承．獵豬","legacy-of-hrimnors-hymn":"傳承．雷姆諾的奪命樂具","legacy-of-brain-rattler":"傳承．腦亂者","legacy-of-lifesprig":"傳承．生機之記","legacy-of-duality":"傳承．二元性","legacy-of-tyrannys-grip":"傳承．暴政之握","legacy-of-the-sentry":"傳承．哨兵","legacy-of-adonias-ego":"傳承．艾多尼亞的自負","legacy-of-cursecarver":"傳承．咒刻者","legacy-of-dusk-vigil":"傳承．暗暮守夜","legacy-of-the-blood-thorn":"傳承．血棘","legacy-of-quill-rain":"傳承．驟雨之弦","legacy-of-ironbound":"傳承．鐵縛者","legacy-of-amor-mandragora":"傳承．阿莫爾．曼德拉戈拉","legacy-of-spiteful-floret":"傳承．怨毒花蕊","legacy-of-svalinn":"傳承．史瓦林","legacy-of-keeper-of-the-arc":"傳承．電弧守護者","legacy-of-olrovasara":"傳承．歐洛瓦沙拉","legacy-of-a-worthy-foe":"傳承．崇敬之敵","legacy-of-serles-grit":"傳承．瑟雷之握","legacy-of-runeseekers-call":"傳承．符文探求者之喚","legacy-of-facebreaker":"傳承．毀面者","expedition-logbook":"探險日誌","aldurs-saga":"阿德爾的傳奇","medveds-saga":"梅德偉的傳奇","voranas-saga":"沃拉娜的傳奇","uhtreds-saga":"烏特雷的傳奇","olroths-saga":"奧爾羅斯的傳奇","blazing-flux":"烈火熔劑","chilling-flux":"冰寒熔劑","crackling-flux":"碎雷熔劑","void-flux":"虛空熔劑","thaumaturgic-flux-2":"奇術熔劑（等級2）","thaumaturgic-flux-3":"奇術熔劑（等級3）","thaumaturgic-flux-4":"奇術熔劑（等級4）","thaumaturgic-flux-5":"奇術熔劑（等級5）","thaumaturgic-flux-6":"奇術熔劑（等級6）","thaumaturgic-flux-7":"奇術熔劑（等級7）","thaumaturgic-flux-8":"奇術熔劑（等級8）","thaumaturgic-flux-9":"奇術熔劑（等級9）","thaumaturgic-flux-10":"奇術熔劑（等級10）","thaumaturgic-flux-11":"奇術熔劑（等級11）","thaumaturgic-flux-12":"奇術熔劑（等級12）","thaumaturgic-flux-13":"奇術熔劑（等級13）","thaumaturgic-flux-14":"奇術熔劑（等級14）","thaumaturgic-flux-15":"奇術熔劑（等級15）","thaumaturgic-flux-16":"奇術熔劑（等級16）","thaumaturgic-flux-17":"奇術熔劑（等級17）","thaumaturgic-flux-18":"奇術熔劑（等級18）","thaumaturgic-flux-19":"奇術熔劑（等級19）","thaumaturgic-flux-20":"奇術熔劑（等級20）","perfect-flux":"完美熔劑","emergent-vigour":"活力湧現","emergent-possibility":"潛能湧現","emergent-protection":"護佑湧現","emergent-instinct":"直覺湧現","carved-cunning":"雕紋狡詰","carved-majesty":"雕紋威嚴","carved-mischief":"雕紋惡戲","carved-tenacity":"雕紋堅韌","architects-orb":"策匠石","crystallised-corruption":"結晶腐化","core-destabiliser":"核心擾亂器","ancient-infuser":"遠古灌注器","vaal-cultivation-orb":"瓦爾栽培寶珠","yaomacs-orb-of-sacrifice":"殘酷奉獻寶珠","kopecs-orb-of-sacrifice":"堅韌奉獻寶珠","kamasas-orb-of-sacrifice":"瀆神奉獻寶珠","yuguls-orb-of-sacrifice":"皇家奉獻寶珠","vaal-armourers-infuser":"瓦爾護甲鍛造師的灌注器","vaal-blacksmiths-infuser":"瓦爾鐵匠的灌注器","vaal-arcanists-infuser":"瓦爾奧術師的灌注器","vaal-catalysing-infuser":"瓦爾催化灌注器","orb-of-extraction":"萃取石","vaal-siphoner":"瓦爾虹吸器","guatelitzis-thesis":"瓜特利斯的假說","citaqualotls-thesis":"希特克拉多的假說","jiquanis-thesis":"吉卡尼的假說","quipolatls-thesis":"克特帕托的假說","soul-core-of-tacati":"特卡蒂靈魂核心","soul-core-of-opiloti":"歐派理堤靈魂核心","soul-core-of-jiquani":"吉卡尼靈魂核心","soul-core-of-zalatl":"札爾特靈魂核心","soul-core-of-citaqualotl":"希特克拉多靈魂核心","soul-core-of-puhuarte":"普希瓦爾靈魂核心","soul-core-of-tzamoto":"薩摩特靈魂核心","soul-core-of-xopec":"柔派克靈魂核心","soul-core-of-azcapa":"艾斯卡巴靈魂核心","soul-core-of-topotante":"塔普塔特靈魂核心","soul-core-of-quipolatl":"克特帕托靈魂核心","soul-core-of-ticaba":"堤卡巴靈魂核心","soul-core-of-atmohua":"艾特瑪哈靈魂核心","soul-core-of-cholotl":"斯拉托靈魂核心","soul-core-of-zantipi":"善堤比靈魂核心","hayoxis-soul-core-of-heatproofing":"荷霖蔡的隔熱靈魂核心","zalatls-soul-core-of-insulation":"札爾特的絕緣靈魂核心","topotantes-soul-core-of-dampening":"托波譚提的阻挫靈魂核心","atmohuas-soul-core-of-retreat":"艾特瑪哈的撤退靈魂核心","quipolatls-soul-core-of-flow":"克特帕托的流動靈魂核心","tzamotos-soul-core-of-ferocity":"薩摩特的狂暴靈魂核心","uromotis-soul-core-of-attenuation":"烏爾摩堤的消減靈魂核心","opilotis-soul-core-of-assault":"歐派理堤的攻擊靈魂核心","guatelitzis-soul-core-of-endurance":"瓜特利斯的的耐久靈魂核心","xopecs-soul-core-of-power":"柔派克的力量靈魂核心","estazuntis-soul-core-of-convalescence":"艾斯祖太的康復靈魂核心","tacatis-soul-core-of-affliction":"特卡蒂的苦痛靈魂核心","cholotls-soul-core-of-war":"斯拉托的戰爭靈魂核心","citaqualotls-soul-core-of-foulness":"希特克拉多的腐壞靈魂核心","xipocados-soul-core-of-dominion":"賽匹卡托的支配靈魂核心","simulacrum-splinter":"幻像斷片","simulacrum":"幻像異界","diluted-liquid-ire":"稀釋的液態憤怒","diluted-liquid-guilt":"稀釋的液態罪惡","diluted-liquid-greed":"稀釋的液態貪婪","liquid-paranoia":"液態偏執","liquid-envy":"液態忌妒","liquid-disgust":"液態厭惡","liquid-despair":"液態絕望","concentrated-liquid-fear":"濃縮液態恐懼","concentrated-liquid-suffering":"濃縮液態苦難","concentrated-liquid-isolation":"濃縮液態孤立","potent-liquid-melancholy":"增幅液態憂鬱","potent-liquid-ferocity":"增幅液態蔑視","potent-liquid-contempt":"增幅液態怨恨","ancient-potent-liquid-melancholy":"遠古增幅液態憂鬱","ancient-potent-liquid-ferocity":"遠古增幅液態蔑視","ancient-potent-liquid-contempt":"遠古增幅液態怨恨","ancient-diluted-liquid-ire":"遠古稀釋的液態憤怒","ancient-diluted-liquid-guilt":"遠古稀釋的液態罪惡","ancient-diluted-liquid-greed":"遠古稀釋的液態貪婪","ancient-liquid-paranoia":"遠古液態偏執","ancient-liquid-envy":"遠古液態忌妒","ancient-liquid-disgust":"遠古液態厭惡","ancient-liquid-despair":"遠古液態絕望","ancient-concentrated-liquid-fear":"遠古濃縮液態恐懼","ancient-concentrated-liquid-suffering":"遠古濃縮液態苦難","ancient-concentrated-liquid-isolation":"遠古濃縮液態孤立","breach-splinter":"裂痕斷片","breachstone":"裂痕石","lavish-wombgift":"奢華之胎贈","ornate-wombgift":"華麗之胎贈","banded-wombgift":"捆扎之胎贈","signet-wombgift":"圖章之胎贈","revelatory-wombgift":"啟示之胎贈","flesh-catalyst":"血肉催化劑","neural-catalyst":"神經催化劑","carapace-catalyst":"甲殼催化劑","uul-netols-catalyst":"烏爾尼多的催化劑","xophs-catalyst":"索伏的催化劑","tuls-catalyst":"托沃的催化劑","eshs-catalyst":"艾許的催化劑","chayulas-catalyst":"夏烏拉的催化劑","reaver-catalyst":"掠奪催化劑","sibilant-catalyst":"嘶鳴催化劑","skittering-catalyst":"飛掠催化劑","adaptive-catalyst":"適性催化劑","necrotic-catalyst":"死靈催化劑","refined-flesh-catalyst":"精製血肉催化劑","refined-neural-catalyst":"精製神經催化劑","refined-carapace-catalyst":"精製甲殼催化劑","refined-uul-netols-catalyst":"精製烏爾尼多的催化劑","refined-xophs-catalyst":"精製索伏的催化劑","refined-tuls-catalyst":"精製托沃的催化劑","refined-eshs-catalyst":"精製艾許的催化劑","refined-chayulas-catalyst":"精製夏烏拉的催化劑","refined-reaver-catalyst":"精製掠奪催化劑","refined-sibilant-catalyst":"精製嘶鳴催化劑","refined-skittering-catalyst":"精製飛掠催化劑","refined-adaptive-catalyst":"精製適性催化劑","refined-necrotic-catalyst":"精製死靈催化劑","petition-splinter":"願力斷片","an-audience-with-the-king":"覲見國王","call-of-the-shadows":"闇影呼喚","head-of-the-king":"國王首級","omen-of-refreshment":"刷新之兆","omen-of-resurgence":"復興之兆","omen-of-amelioration":"改善之兆","omen-of-whittling":"削切之兆","omen-of-sinistral-erasure":"左旋抺除之兆","omen-of-dextral-erasure":"右旋抺除之兆","omen-of-corruption":"腐化之兆","omen-of-greater-exaltation":"大幅提升之兆","omen-of-sinistral-exaltation":"左旋提升之兆","omen-of-dextral-exaltation":"右旋提升之兆","omen-of-sinistral-annulment":"左旋廢止之兆","omen-of-dextral-annulment":"右旋廢止之兆","omen-of-answered-prayers":"回應祈禱之兆","omen-of-the-hunt":"狩獵之兆","omen-of-reinforcements":"增援之兆","omen-of-secret-compartments":"密室之兆","omen-of-homogenising-exaltation":"均勻喜悅之兆","omen-of-homogenising-coronation":"均勻加冕之兆","omen-of-gambling":"博弈之兆","omen-of-bartering":"還價之兆","omen-of-the-blessed":"祝福之兆","omen-of-chaotic-rarity":"混沌稀有度之兆","omen-of-chaotic-quantity":"混沌數量之兆","omen-of-chaotic-monsters":"混沌怪物之兆","omen-of-chaotic-effectiveness":"混沌效用之兆","omen-of-chance":"機會之兆","omen-of-the-ancients":"遠古之兆","omen-of-sanctification":"聖化之兆","omen-of-dextral-crystallisation":"右旋結晶之兆","omen-of-sinistral-crystallisation":"左旋結晶之兆","omen-of-catalysing-exaltation":"催化喜悅之兆","omen-of-abyssal-echoes":"深淵迴響之兆","omen-of-the-sovereign":"領主之兆","omen-of-the-liege":"諸侯之兆","omen-of-the-blackblooded":"黑血者之兆","omen-of-putrefaction":"腐敗之兆","omen-of-light":"光明之兆","omen-of-sinistral-necromancy":"左旋死靈術之兆","omen-of-dextral-necromancy":"右旋死靈術之兆","raven-touched-shard":"渡鴉碎片","bear-idol":"巨熊魔偶","primate-idol":"靈長魔偶","stag-idol":"雄鹿魔偶","boar-idol":"野豬魔偶","snake-idol":"蝮蛇魔偶","wolf-idol":"野狼魔偶","cat-idol":"靈貓魔偶","owl-idol":"夜梟魔偶","ox-idol":"公牛魔偶","fox-idol":"狐狸魔偶","rabbit-idol":"狡兔魔偶","idol-of-sirrius":"席里斯魔偶","idol-of-thruldana":"特盧達納魔偶","idol-of-grold":"格羅德魔偶","idol-of-eeshta":"義許塔魔偶","idol-of-egrin":"埃格林魔偶","idol-of-maxarius":"馬薩里斯魔偶","idol-of-ralakesh":"芮勒蓋許魔偶","idol-of-the-sycophant":"奉承魔偶","idol-of-the-martyr":"烈士魔偶","idol-of-the-pharisee":"偽善魔偶","idol-of-greust":"古斯特魔偶","idol-of-yeena":"伊娜魔偶","idol-of-eramir":"艾米爾魔偶","idol-of-oak":"歐克魔偶","idol-of-alira":"阿莉亞魔偶","idol-of-kraityn":"克雷頓魔偶","idol-of-silk":"斯克魔偶","gnawed-jawbone":"破碎的顎骨","preserved-jawbone":"保存良好的顎骨","ancient-jawbone":"古老的顎骨","gnawed-rib":"破碎的肋骨","preserved-rib":"保存良好的肋骨","ancient-rib":"古老的肋骨","gnawed-collarbone":"破碎的鎖骨","preserved-collarbone":"保存良好的鎖骨","ancient-collarbone":"古老的鎖骨","altered-collarbone":"畸變的鎖骨","preserved-cranium":"保存良好的顱骨","preserved-vertebrae":"保存良好的脊椎","amanamus-gaze":"阿姆那姆的邪眼","tecrods-gaze":"特克羅德的邪眼","kurgals-gaze":"柯戈的邪眼","ulamans-gaze":"烏拉曼的邪眼","lesser-essence-of-the-body":"低階肉體精髓","lesser-essence-of-the-mind":"低階心智精髓","lesser-essence-of-enhancement":"低階強化精髓","lesser-essence-of-abrasion":"低階磨礪精髓","lesser-essence-of-flames":"低階烈焰精髓","lesser-essence-of-insulation":"低階隔絕精髓","lesser-essence-of-ice":"低階寒冰精髓","lesser-essence-of-thawing":"低階解凍精髓","lesser-essence-of-electricity":"低階電能精髓","lesser-essence-of-grounding":"低階接地精髓","lesser-essence-of-ruin":"低階毀滅精髓","lesser-essence-of-command":"低階命令精髓","lesser-essence-of-battle":"低階戰鬥精髓","lesser-essence-of-sorcery":"低階巫術精髓","lesser-essence-of-haste":"低階迅捷精髓","lesser-essence-of-alacrity":"低階輕快精髓","lesser-essence-of-the-infinite":"低階無限精髓","lesser-essence-of-seeking":"低階探尋精髓","lesser-essence-of-opulence":"低階豐裕精髓","essence-of-the-body":"肉體精髓","essence-of-the-mind":"心智精髓","essence-of-enhancement":"強化精髓","essence-of-abrasion":"磨礪精髓","essence-of-flames":"烈焰精髓","essence-of-insulation":"隔絕精髓","essence-of-ice":"寒冰精髓","essence-of-thawing":"解凍精髓","essence-of-electricity":"電能精髓","essence-of-grounding":"接地精髓","essence-of-ruin":"毀滅精髓","essence-of-command":"命令精髓","essence-of-battle":"戰鬥精髓","essence-of-sorcery":"巫術精髓","essence-of-haste":"迅捷精髓","essence-of-alacrity":"輕快精髓","essence-of-the-infinite":"無限精髓","essence-of-seeking":"探尋精髓","essence-of-opulence":"豐裕精髓","greater-essence-of-the-body":"高階肉體精髓","greater-essence-of-the-mind":"高階心智精髓","greater-essence-of-enhancement":"高階強化精髓","greater-essence-of-abrasion":"高階磨礪精髓","greater-essence-of-flames":"高階烈焰精髓","greater-essence-of-insulation":"高階隔絕精髓","greater-essence-of-ice":"高階寒冰精髓","greater-essence-of-thawing":"高階解凍精髓","greater-essence-of-electricity":"高階電能精髓","greater-essence-of-grounding":"高階接地精髓","greater-essence-of-ruin":"高階毀滅精髓","greater-essence-of-command":"高階命令精髓","greater-essence-of-battle":"高階戰鬥精髓","greater-essence-of-sorcery":"高階巫術精髓","greater-essence-of-haste":"高階迅捷精髓","greater-essence-of-alacrity":"高階輕快精髓","greater-essence-of-the-infinite":"高階無限精髓","greater-essence-of-seeking":"高階探尋精髓","greater-essence-of-opulence":"高階豐裕精髓","perfect-essence-of-the-body":"完美肉體精髓","perfect-essence-of-the-mind":"完美心智精髓","perfect-essence-of-enhancement":"完美強化精髓","perfect-essence-of-abrasion":"完美磨礪精髓","perfect-essence-of-flames":"完美烈焰精髓","perfect-essence-of-insulation":"完美隔絕精髓","perfect-essence-of-ice":"完美寒冰精髓","perfect-essence-of-thawing":"完美解凍精髓","perfect-essence-of-electricity":"完美電能精髓","perfect-essence-of-grounding":"完美接地精髓","perfect-essence-of-ruin":"完美毀滅精髓","perfect-essence-of-command":"完美命令精髓","perfect-essence-of-battle":"完美戰鬥精髓","perfect-essence-of-sorcery":"完美巫術精髓","perfect-essence-of-haste":"完美迅捷精髓","perfect-essence-of-alacrity":"完美輕快精髓","perfect-essence-of-the-infinite":"完美無限精髓","perfect-essence-of-seeking":"完美探尋精髓","perfect-essence-of-opulence":"完美豐裕精髓","essence-of-hysteria":"浮誇精髓","essence-of-delirium":"譫妄精髓","essence-of-horror":"極恐精髓","essence-of-insanity":"錯亂精髓","essence-of-the-abyss":"深淵精髓","essence-of-the-breach":"裂痕精髓","uncut-support-gem-1":"未切割的輔助寶石（等級 1）","uncut-support-gem-2":"未切割的輔助寶石（等級 2）","uncut-support-gem-3":"未切割的輔助寶石（等級 3）","uncut-support-gem-4":"未切割的輔助寶石（等級 4）","uncut-support-gem-5":"未切割的輔助寶石（等級 5）","uncut-spirit-gem-4":"未切割的精魂寶石（等級 4）","uncut-spirit-gem-5":"未切割的精魂寶石（等級 5）","uncut-spirit-gem-6":"未切割的精魂寶石（等級 6）","uncut-spirit-gem-7":"未切割的精魂寶石（等級 7）","uncut-spirit-gem-8":"未切割的精魂寶石（等級 8）","uncut-spirit-gem-9":"未切割的精魂寶石（等級 9）","uncut-spirit-gem-10":"未切割的精魂寶石（等級 10）","uncut-spirit-gem-11":"未切割的精魂寶石（等級 11）","uncut-spirit-gem-12":"未切割的精魂寶石（等級 12）","uncut-spirit-gem-13":"未切割的精魂寶石（等級 13）","uncut-spirit-gem-14":"未切割的精魂寶石（等級 14）","uncut-spirit-gem-15":"未切割的精魂寶石（等級 15）","uncut-spirit-gem-16":"未切割的精魂寶石（等級 16）","uncut-spirit-gem-17":"未切割的精魂寶石（等級 17）","uncut-spirit-gem-18":"未切割的精魂寶石（等級 18）","uncut-spirit-gem-19":"未切割的精魂寶石（等級 19）","uncut-spirit-gem-20":"未切割的精魂寶石（等級 20）","uncut-skill-gem-1":"未切割的技能寶石（等級 1）","uncut-skill-gem-2":"未切割的技能寶石（等級 2）","uncut-skill-gem-3":"未切割的技能寶石（等級 3）","uncut-skill-gem-4":"未切割的技能寶石（等級 4）","uncut-skill-gem-5":"未切割的技能寶石（等級 5）","uncut-skill-gem-6":"未切割的技能寶石（等級 6）","uncut-skill-gem-7":"未切割的技能寶石（等級 7）","uncut-skill-gem-8":"未切割的技能寶石（等級 8）","uncut-skill-gem-9":"未切割的技能寶石（等級 9）","uncut-skill-gem-10":"未切割的技能寶石（等級 10）","uncut-skill-gem-11":"未切割的技能寶石（等級 11）","uncut-skill-gem-12":"未切割的技能寶石（等級 12）","uncut-skill-gem-13":"未切割的技能寶石（等級 13）","uncut-skill-gem-14":"未切割的技能寶石（等級 14）","uncut-skill-gem-15":"未切割的技能寶石（等級 15）","uncut-skill-gem-16":"未切割的技能寶石（等級 16）","uncut-skill-gem-17":"未切割的技能寶石（等級 17）","uncut-skill-gem-18":"未切割的技能寶石（等級 18）","uncut-skill-gem-19":"未切割的技能寶石（等級 19）","uncut-skill-gem-20":"未切割的技能寶石（等級 20）","ataluis-bloodletting":"阿特路伊的出血","einhars-beastrite":"埃哈的野獸儀式","brutus-brain":"布魯特斯的腦","uruks-smelting":"厄羅克的鍛鍊","paquates-pact":"帕科特的協議","vilentas-propulsion":"范尼達的奮進","ailiths-chimes":"艾里絲的管鐘","tecrods-revenge":"特克羅德的復仇","doedres-undoing":"德瑞的毀滅","rathas-assault":"菈妲的強襲","arjuns-medal":"亞瓊的獎章","kaoms-madness":"岡姆的癲狂","siones-temper":"西奧妮的鍛鍊","ixchels-torment":"薩雷許的折磨","romiras-requital":"羅米拉的報復","tawhoas-tending":"塔赫亞的照顧","dominus-grasp":"神主的掌握","diallas-desire":"達拉的渴望","kalisas-crescendo":"卡莉莎的漸強","kulemaks-dominion":"骷髏馬克的支配","amanamus-tithe":"阿姆那姆的稅賦","xophs-pyre":"索伏的燃焰","eshs-radiance":"艾許的光芒","tuls-stillness":"托沃的寧靜","uul-netols-embrace":"烏爾尼多的擁抱","rakiatas-flow":"萊基亞塔的流動","garukhans-resolve":"卡洛翰的決心","tasalios-rhythm":"塔薩里奧的律動","tacatis-ire":"特卡蒂的憤怒","rigwalds-ferocity":"瑞佛的狂暴","khatals-rejuvenation":"卡塔爾的恢復","bhatairs-vengeance":"瓦特爾的復仇","uhtreds-exodus":"烏特雷的出走","uhtreds-omen":"烏特雷的徵兆","uhtreds-augury":"烏特雷的占卜術","daressos-passion":"德瑞索的熱情","ahns-citadel":"漢恩的城塞","atziris-allure":"阿茲里的魅惑","hayoxis-fulmination":"荷霖蔡的轟鳴","zarokhs-refrain":"澤洛克的克制","kurgals-leash":"柯戈的繩索","varashtas-blessing":"瓦拉什塔的祝福","arbiters-ignition":"仲裁者的燃灼","arakaalis-lust":"艾爾卡莉之慾","xibaquas-rending":"賽巴昆的撕裂","guatelitzis-ablation":"瓜特利斯的消融","atziris-communion":"阿茲里的共融","atziris-impatience":"阿茲里的不耐","zerphis-infamy":"澤佛伊的惡名","zarokhs-revolt":"澤洛克的反叛","oisins-oath":"歐辛的誓言","cirels-cultivation":"西瑞爾的耕植","morganas-tempest":"魔甘娜的風暴","her-declaration":"她的宣告","prototype-seventeen":"十七號原型機","seraphs-heart":"神使之心","uhtreds-rite":"烏特雷的儀式","tricksters-shard":"欺詐者的碎片","arbiters-reach":"仲裁者的延伸","tangmazus-thurible":"湯馬祖的提爐","eshs-prowess":"艾許的威能","breachlords-rift":"裂痕領主的裂隙","breachlords-amalgam":"裂痕領主的融合","vruuns-aftermath":"弗倫的餘波","vruuns-inevitability":"弗倫的必然","uhtreds-constellation":"烏特雷的星座","medveds-felling":"梅德偉的殞落","voranas-siege":"沃拉娜的圍攻","styrns-mountain":"斯塔恩的山巔","styrns-ferocity":"斯塔恩的暴行","styrns-anthem":"斯塔恩的贊歌","cathas-brilliance":"凱莎的輝煌","mórrigans-insight":"莫里根的洞察","tuls-avalanche":"托沃的雪崩","olroths-hubris":"奧爾羅斯的傲慢","olroths-conviction":"奧爾羅斯的信念","waystone-1":"換界石（階級 1）","waystone-2":"換界石（階級 2）","waystone-3":"換界石（階級 3）","waystone-4":"換界石（階級 4）","waystone-5":"換界石（階級 5）","waystone-6":"換界石（階級 6）","waystone-7":"換界石（階級 7）","waystone-8":"換界石（階級 8）","waystone-9":"換界石（階級 9）","waystone-10":"換界石（階級 10）","waystone-11":"換界石（階級 11）","waystone-12":"換界石（階級 12）","waystone-13":"換界石（階級 13）","waystone-14":"換界石（階級 14）","waystone-15":"換界石（階級 15）","waystone-16":"換界石（階級 16）","explicit.stat_2771095426":"每擁有1%格擋率，獲得等同於#%傷害的火焰傷害","explicit.stat_3937291366":"有#%機率為地圖新增一名瓦爾烽塔傳奇怪物","explicit.stat_3520418269":"增加#%維里西姆遺物怪物掉落的維里西姆","explicit.stat_3039133122":"#% increased Expedition Explosive Area of Effect in Map","explicit.stat_779964546":"探險擁有+#%滿溢機率複製地圖中的符文怪物","explicit.stat_181823691":"地圖中的探險含有1個埋藏的保險箱","explicit.stat_1183698646":"地圖中的探險含有1個額外封存於冰霜中的頭目","explicit.stat_3871299443":"地圖中的維里西姆遺物擁有+#%機率添加一條額外符文詞綴","explicit.stat_3653794255":"探險擁有+#%滿溢機率含有額外一個維里西姆遺物","explicit.stat_1109460697":"地圖中的探險含有1個額外維里西姆守望","explicit.stat_2852112245":"Expeditions contain 1 Vaal Relic in Map","explicit.stat_3963944561":"地圖中首名出土的符文怪物會是稀有怪物","explicit.stat_2905096233":"增加#%地圖中的探險怪物稀有度","fractured.stat_239367161":"增加#%暈眩累積","fractured.stat_2250681686":"擲彈技能有+#次冷卻使用次數","fractured.stat_1484026495":"+#最大魁儡大師層數","rune.stat_2139847597":"汙染的結果總會是改變","rune.stat_4169430079":"每一個已裝備的已汙染物品，增加#%最大生命","rune.stat_1195319608":"增加#%已裝備身體護甲的能量護盾","rune.stat_2487305362":"增加#%你所施加之中毒的幅度","rune.stat_3148103963":"#全部新星技能寶石等級","rune.stat_3174700878":"增加#%來自已裝備法器的能量護盾","rune.stat_3268281424":"#全部擲彈技能寶石等級","rune.stat_1519474779":"增加#%你身上的非傷害型異常狀態效果","rune.stat_653358410":"#全部疾風技能寶石等級","rune.stat_2247017114":"每裝備一件已汙染物品，即增加#%精魂","rune.stat_2336703514":"#全部圖騰技能寶石的等級","rune.stat_2148999925":"#全部戰吼技能寶石等級","desecrated.stat_2912416697":"範圍內核心天賦也會賦予 增加#%致盲效果"};
  Object.assign(TWMAP, {
    // ✅ v4.21 詞綴缺口補譯（175 筆）：fractured/crafted/enchant/augment/desecrated 變體
    //   其底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像（同文本保證翻譯正確，無臆測）。
    //   來源：intl_stats.json 授權詞綴清單比對；底層 TW 模板取自現有 TWMAP。
    "fractured.stat_3182714256": "允許前綴#",
    "fractured.stat_3973629633": "增加#%凋零幅度",
    "fractured.stat_1992191903": "#所有印記技能等級",
    "fractured.stat_1892122971": "範圍內小型天賦也會賦予 若你近期消耗過屍體，增加#%傷害",
    "fractured.stat_1585769763": "增加#%致盲效果",
    "fractured.stat_718638445": "允許後綴#",
    "fractured.stat_2481353198": "增加#%格擋率 (部分)",
    "fractured.stat_2653955271": "傷害穿透#%火焰抗性",
    "fractured.stat_2720982137": "鬥旗技能增加#%持續時間",
    "fractured.stat_1846980580": "範圍內核心天賦也會賦予 #層最大盛怒",
    "fractured.stat_1911237468": "招架期間增加#%暈眩門檻",
    "fractured.stat_4159248054": "增加#%戰吼冷卻時間恢復率",
    "fractured.stat_3590792340": "增加#%魔力藥劑充能獲取",
    "fractured.stat_1337740333": "範圍內小型天賦也會賦予 增加#%近戰傷害",
    "fractured.stat_1569101201": "增加#%強化攻擊造成的傷害",
    "fractured.stat_1776411443": "增加#%護甲值破壞",
    "fractured.stat_378796798": "範圍內小型天賦也會賦予 召喚物增加#%最大生命",
    "fractured.stat_1335369947": "增加#%變動物理詞綴的大小",
    "fractured.stat_2301718443": "增加#%對完全破甲敵人造成的傷害",
    "fractured.stat_3821543413": "範圍內核心天賦也會賦予 增加#%格擋機率",
    "fractured.stat_3169585282": "處於你存在範圍中的友方命中值#",
    "fractured.stat_2393315299": "增加#%變動暴擊詞綴的大小",
    "fractured.stat_1040141381": "當你使用戰吼時恢復#%生命",
    "fractured.stat_1417267954": "範圍內小型天賦也會賦予 增加#%全域物理傷害",
    "fractured.stat_2969557004": "範圍內核心天賦也會賦予 近戰擊中時，獲得#層盛怒",
    "fractured.stat_484792219": "範圍內小型天賦也會賦予 增加#%暈眩門檻",
    "fractured.stat_442393998": "範圍內小型天賦也會賦予 增加#%圖騰生命",
    "fractured.stat_1978899297": "#%最大全元素抗性",
    "fractured.stat_3574578302": "增加#%變動火焰詞綴的大小",
    "fractured.stat_2131720304": "範圍內核心天賦也會賦予 遭敵人擊中時，獲得#層盛怒",
    "fractured.stat_2897413282": "#點全部能力值",
    "fractured.stat_3624940721": "增加#%變動閃電詞綴的大小",
    "fractured.stat_1014398896": "在任意藥劑效果期間增加#%法術傷害",
    "fractured.stat_944643028": "範圍內小型天賦也會賦予 擊中時有#%機率造成流血",
    "fractured.stat_2416650879": "增加#%盛怒消耗效用",
    "fractured.stat_1185341308": "範圍內核心天賦也會賦予 增加#%生命回復率",
    "fractured.stat_1718147982": "增加#%召喚物命中值",
    "fractured.stat_2663359259": "增加#%戰吼計算的總強度",
    "fractured.stat_2637470878": "增加#%護甲破壞持續時間",
    "fractured.stat_3243034867": "範圍內核心天賦也會賦予 光環技能增加#%幅度",
    "fractured.stat_3175163625": "增加#%殺死敵人時掉落的金幣數量",
    "fractured.stat_1493485657": "法術增加#%冷卻時間恢復率",
    "fractured.stat_4215035940": "物品受腐化時，獲得兩個附魔",
    "fractured.stat_2101383955": "傷害穿透#%元素抗性",
    "fractured.stat_4258524206": "擊中時有#%機率額外累積一個連擊",
    "fractured.stat_1570501432": "加快#%生命偷取速度",
    "fractured.stat_1514844108": "範圍內核心天賦也會賦予 增加#%受招架減益效果持續時間",
    "fractured.stat_793875384": "範圍內小型天賦也會賦予 增加#%召喚物命中值",
    "fractured.stat_2534359663": "範圍內核心天賦也會賦予 增加#%召喚物的範圍效果",
    "fractured.stat_1320662475": "範圍內小型天賦也會賦予 增加#%荊棘傷害",
    "fractured.stat_555706343": "法術獲得等同於傷害#%的額外混沌傷害",
    "fractured.stat_3143918757": "增加#%生成的榮耀",
    "fractured.stat_1544773869": "增加#%擲彈技能冷卻時間恢復率",
    "fractured.stat_1160637284": "範圍內小型天賦也會賦予 增加#%戰吼傷害",
    "fractured.stat_231689132": "增加#%變動元素傷害詞綴的大小",
    "fractured.stat_300723956": "攻擊擊中時會施加切割",
    "fractured.stat_145581225": "在任何藥劑效果期間，增加#%施放速度",
    "fractured.stat_1834658952": "範圍內小型天賦也會賦予 增加#%對完全破甲敵人造成的傷害",
    "fractured.stat_1805633363": "召喚物技能增加#%保留效用",
    "fractured.stat_3749502527": "擊殺時有#%機率獲得易爆",
    "fractured.stat_971590056": "擊中時施加缺血\n缺血允許敵人被施加#層腐化之血減益",
    "fractured.stat_323800555": "法術獲得等同於傷害#%的額外閃電傷害",
    "fractured.stat_4097212302": "#最大元素灌注數量",
    "fractured.stat_3422093970": "你拾起痕跡時，有#%機率視為拾起額外一個痕跡",
    "fractured.stat_3987691524": "盛怒的固有損失延後1秒開始",
    "fractured.stat_1840985759": "攻擊增加#%範圍效果",
    "fractured.stat_2970621759": "所承受閃電傷害的#%補償為生命",
    "fractured.stat_2158617060": "增加#%統治者持續時間",
    "fractured.stat_54812069": "被擊中時，生命值所受的#%傷害由你的幽魂扣除",
    "fractured.stat_589361270": "當你損失符文保護時，獲得#%傷害的額外火焰傷害",
    "fractured.stat_1180552088": "增加#%你的統治者增益效果",
    "fractured.stat_825116955": "法術獲得等同於傷害#%的額外冰冷傷害",
    "fractured.stat_318092306": "範圍內小型天賦也會賦予 攻擊擊中時會施加切割",
    "fractured.stat_3398787959": "獲得等同於傷害#%的額外混沌傷害",
    "fractured.stat_504915064": "範圍內核心天賦也會賦予 增加#%護甲破壞持續時間",
    "fractured.stat_1129429646": "範圍內小型天賦也會賦予 增加#%武器切換速度",
    "fractured.stat_3518449420": "當你的植物過度生長時有#%機率獲得自然統治者",
    "fractured.stat_1823942939": "召喚砲塔圖騰最大數量#",
    "fractured.stat_1505023559": "範圍內核心天賦也會賦予 增加#%流血持續時間",
    "fractured.stat_325171970": "當擁有失去的符文保護時增加#%攻擊速度",
    "fractured.stat_3336230913": "#最大符文保護",
    "fractured.stat_2951965588": "若插槽中的鑲嵌紅寶石和綠寶石，擊中時施加元素曝曬",
    "fractured.stat_1265767008": "若你的召喚物近期被復甦，則為極大狀態",
    "fractured.stat_3477720557": "區域會有多塊感電地面",
    "fractured.stat_4225700219": "範圍內核心天賦也會賦予 擊殺時有#%機率獲得易爆",
    "fractured.stat_512071314": "怪物造成等同於傷害#%的額外閃電傷害",
    "fractured.stat_2223678961": "附加#至#混沌傷害",
    "fractured.stat_73032170": "增加#%召喚物的號令技能速度",
    "fractured.stat_2539290279": "怪物為裝甲的",
    "fractured.stat_115425161": "增加#%怪物的暈眩累積",
    "fractured.stat_3877264671": "怪物增加#%元素異常狀態施加",
    "fractured.stat_554690751": "玩家正在持續被元素要害詛咒",
    "fractured.stat_3679418014": "承受的#%冰冷傷害補償為生命",
    "fractured.stat_1321054058": "法術獲得等同於傷害#%的額外火焰傷害",
    "fractured.stat_933355817": "當你創造一個奉獻時，有#%機率獲得亡靈統治者",
    "fractured.stat_1028592286": "有#%機率額外連鎖一次",
    "fractured.stat_4147510958": "被封印技能擁有#最大封印",
    "fractured.stat_1797815732": "召喚物擁有#%機率發射一個額外投射物",
    "fractured.stat_350598685": "#武器距離",
    "fractured.stat_1276056105": "增加#%地圖內所獲取的金幣數量（金幣堆）",
    "fractured.stat_3909654181": "怪物增加#%攻擊、施放、移動速度",
    "fractured.stat_57326096": "#%怪物暴擊傷害加成",
    "fractured.stat_2753083623": "增加#%怪物的暴擊率",
    "fractured.stat_941368244": "玩家有#%更多冷卻時間恢復率",
    "fractured.stat_3376488707": "玩家#%最大抗性",
    "fractured.stat_92381065": "怪物造成等同於傷害#%的額外火焰傷害",
    "fractured.stat_1994551050": "增加#%怪物異常狀態門檻",
    "fractured.stat_3587953142": "若插槽中的鑲嵌紅寶石和藍寶石，擊中時致盲敵人",
    "fractured.stat_3858572996": "若你在過去8秒內拾起了火焰灌注，增加#%火焰傷害",
    "fractured.stat_1629357380": "玩家正在持續被時空鎖鏈詛咒",
    "fractured.stat_1879340377": "怪物破壞的護甲值等同於造成的#%物理傷害",
    "fractured.stat_95221307": "怪物有#%機率在擊中時造成中毒",
    "fractured.stat_1890519597": "增加#%怪物傷害",
    "fractured.stat_248192092": "範圍內核心天賦也會賦予 #%混沌抗性",
    "fractured.stat_2200661314": "怪物造成等同於傷害#%的額外混沌傷害",
    "fractured.stat_95249895": "#%更多怪物生命",
    "fractured.stat_2508044078": "增加#%怪物造成的易燃幅度",
    "fractured.stat_1984618452": "增加#%怪物的感電機率",
    "fractured.stat_541021467": "若插槽中的鑲嵌碧綠翠雲和藍寶石，擊中時虛弱敵人",
    "fractured.stat_3998863698": "增加#%怪物的冰凍累積",
    "fractured.stat_2306522833": "增加#%怪物移動速度",
    "fractured.stat_3233599707": "增加#%武器切換速度",
    "fractured.stat_3793155082": "增加#%地圖含有的稀有怪物數量",
    "fractured.stat_1713927892": "元素技能的上限#",
    "fractured.stat_4181072906": "玩家擁有#%更少生命和能量護盾恢復率",
    "fractured.stat_349586058": "區域會有多塊冰緩地面",
    "fractured.stat_1898978455": "怪物傷害穿透#%元素抗性",
    "fractured.stat_1588049749": "怪物增加#%命中值",
    "fractured.stat_133340941": "區域中有多個點燃地面",
    "fractured.stat_57434274": "增加#%地圖內所獲取的經驗量",
    "fractured.stat_2549889921": "減少#%玩家獲得的藥劑充能",
    "fractured.stat_3796523155": "怪物身上的詛咒具有#%更少效果",
    "fractured.stat_2570249991": "怪物為閃避的",
    "fractured.stat_3873704640": "增加#%地圖含有的魔法怪物",
    "fractured.stat_2029171424": "玩家正在持續被衰弱詛咒",
    "fractured.stat_1058934731": "暫時召喚物技能具有 # 召出召喚物上限",
    "fractured.stat_2550456553": "稀有怪物有#個額外詞綴",
    "fractured.stat_2887760183": "怪物獲得等同於最大生命#%的額外最大能量護盾",
    "fractured.stat_1913583994": "增加#%怪物攻擊速度",
    "fractured.stat_3191479793": "增加#%奉獻效果",
    "fractured.stat_2949706590": "區域含有額外#群鍛鐵守衛",
    "fractured.stat_1714706956": "增加#%魔法怪物群大小",
    "fractured.stat_3222482040": "怪物擊中時有#%機率偷取暴擊、狂怒和耐力球",
    "fractured.stat_2488361432": "增加#%怪物施法速度",
    "fractured.stat_2506820610": "怪物有#%機率在擊中時引起流血",
    "fractured.stat_211727": "怪物造成等同於傷害#%的額外冰冷傷害",
    "fractured.stat_1742651309": "承受的#%火焰傷害補償為生命",
    "fractured.stat_337935900": "怪物遭暴擊時，減少#%承受的額外傷害",
    "fractured.stat_4101943684": "增加#%怪物的暈眩門檻",
    "fractured.stat_1054098949": "+#%怪物元素抗性",
    "crafted.stat_797289402": "若你在過去8秒內拾起了閃電灌注，增加#%閃電傷害",
    "crafted.stat_1615901249": "增加#%祈願技能的最大能量",
    "crafted.stat_3386297724": "範圍內核心天賦也會賦予 #%技能魔力消耗轉換為生命消耗",
    "crafted.stat_4095671657": "#%最大火焰抗性",
    "crafted.stat_3384867265": "增加#%被封印的技能獲取封印的頻率",
    "crafted.stat_2223678961": "附加#至#混沌傷害",
    "crafted.stat_915769802": "暈眩門檻#",
    "crafted.stat_2881298780": "#至#點物理荊棘傷害",
    "crafted.stat_3398787959": "獲得等同於傷害#%的額外混沌傷害",
    "enchant.stat_2527686725": "增加#%你所施加之感電的幅度",
    "enchant.stat_3791899485": "增加#%點燃幅度",
    "desecrated.stat_3429148113": "範圍內核心天賦也會賦予 增加#%來自裝備盾牌的護甲、閃避與能量護盾",
    "desecrated.stat_442393998": "範圍內小型天賦也會賦予 增加#%圖騰生命",
    "desecrated.stat_3624940721": "增加#%變動閃電詞綴的大小",
    "desecrated.stat_548070846": "增加#%你身上的異常狀態持續時間",
    "desecrated.stat_1320662475": "範圍內小型天賦也會賦予 增加#%荊棘傷害",
    "desecrated.stat_318092306": "範圍內小型天賦也會賦予 攻擊擊中時會施加切割",
    "desecrated.stat_3909654181": "怪物增加#%攻擊、施放、移動速度",
    "desecrated.stat_3811191316": "增加#%召喚物的範圍效果",
    "desecrated.stat_3877264671": "怪物增加#%元素異常狀態施加",
    "desecrated.stat_2534359663": "範圍內核心天賦也會賦予 增加#%召喚物的範圍效果",
    "desecrated.stat_3196512240": "增加#%變動混沌詞綴的大小",
    "desecrated.stat_3376488707": "玩家#%最大抗性",
    "desecrated.stat_262946222": "處於你存在範圍中的友方造成#至#附加攻擊混沌傷害",
    "desecrated.stat_3309089125": "區域含有額外#群刺荊怪物",
  });
  Object.assign(TWMAP, {
    // ✅ v4.22 詞綴缺口補譯（528 筆）：剩餘可安全鏡像的 fractured/crafted/enchant/rune/desecrated 變體。
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP（GGG 官方 TW 翻譯），直接鏡像，無臆測。
    //   剩餘約 1631 筆為 GGG 官方 TW 交易站未本地化詞綴（explicit/implicit 基底 + 其變體無 TW 來源），恕不臆測。
    "fractured.stat_2954116742|57388": "配置鎮壓打擊",
    "fractured.stat_2954116742|44566": "配置雷霆之杖",
    "fractured.stat_2954116742|39881": "配置撼敵之掌",
    "fractured.stat_2954116742|55193": "配置欺詐面具",
    "fractured.stat_2954116742|38535": "配置雷霆充能",
    "fractured.stat_2954116742|32976": "配置寶石愛好者",
    "fractured.stat_2954116742|19955": "配置無盡暴雪",
    "fractured.stat_2954116742|22864": "配置汙染打擊",
    "fractured.stat_2954116742|1546": "配置陷入憂鬱",
    "fractured.stat_2954116742|19044": "配置秘能強化",
    "fractured.stat_2954116742|55149": "配置全然混沌",
    "fractured.stat_2954116742|17854": "配置逃逸速度",
    "fractured.stat_2954116742|15083": "配置能量傳導",
    "fractured.stat_2954116742|41580": "配置癱瘓打擊",
    "fractured.stat_2954116742|20677": "配置直擊要害",
    "fractured.stat_2954116742|46060": "配置貪婪",
    "fractured.stat_2954116742|40990": "配置暴露於風暴",
    "fractured.stat_2954116742|18505": "配置毀滅裁決",
    "fractured.stat_2954116742|46365": "配置巨大追隨者",
    "fractured.stat_2954116742|34473": "配置麵條化",
    "fractured.stat_2954116742|46197": "配置謹慎的刺客",
    "fractured.stat_2954116742|28267": "配置暴擊傷害核心",
    "fractured.stat_2954116742|5802": "配置攔路搶劫",
    "fractured.stat_2954116742|5703": "配置迴盪雷電",
    "fractured.stat_2954116742|29527": "配置初次嘗試",
    "fractured.stat_2954116742|64240": "配置戰鬥狂熱",
    "fractured.stat_2954116742|6178": "配置強擊矢",
    "fractured.stat_2954116742|8531": "配置跳躍伏擊",
    "fractured.stat_2954116742|36085": "配置鋸齒刀鋒",
    "fractured.stat_2954116742|12611": "配置駕馭元素",
    "fractured.stat_2954116742|14934": "配置狂熱漩渦",
    "fractured.stat_2954116742|58939": "配置抹殺敵人",
    "fractured.stat_2954116742|3894": "配置異能之志",
    "fractured.stat_2954116742|39369": "配置擊穿防禦",
    "fractured.stat_2954116742|64119": "配置疾速裝填",
    "fractured.stat_2954116742|6229": "配置乘勝追擊",
    "fractured.stat_2954116742|2511": "配置崩裂",
    "fractured.stat_2954116742|4238": "配置萬能雙手",
    "fractured.stat_2954116742|29372": "配置突發暴怒",
    "fractured.stat_2954116742|16618": "配置萬事通",
    "fractured.stat_2954116742|55708": "配置閃電增幅",
    "fractured.stat_2954116742|34531": "配置聖潔",
    "fractured.stat_2954116742|51707": "配置強化反應",
    "fractured.stat_2954116742|10612": "配置寒霜化身",
    "fractured.stat_2954116742|9472": "配置投石車",
    "fractured.stat_2954116742|8904": "配置遠迎死劫",
    "fractured.stat_2954116742|5332": "配置水晶化免疫",
    "fractured.stat_2954116742|21537": "配置激情",
    "fractured.stat_2954116742|52971": "配置靈魂經脈",
    "fractured.stat_2954116742|40480": "配置和諧發電",
    "fractured.stat_2954116742|16816": "配置精確射擊",
    "fractured.stat_2954116742|54814": "配置草根指揮官",
    "fractured.stat_2954116742|53853": "配置備案",
    "fractured.stat_2954116742|27491": "配置重裝緩衝",
    "fractured.stat_2954116742|8273": "配置無限循環",
    "fractured.stat_2954116742|35739": "配置粉碎審判",
    "fractured.stat_2954116742|4716": "配置殘像",
    "fractured.stat_2954116742|31773": "配置復行統治者",
    "fractured.stat_2954116742|29514": "配置團簇炸彈",
    "fractured.stat_2954116742|32951": "配置保存實力",
    "fractured.stat_2954116742|10998": "配置強力下顎",
    "fractured.stat_2954116742|52392": "配置目標明確",
    "fractured.stat_2954116742|30562": "配置內在信仰",
    "fractured.stat_2954116742|56806": "配置快速阻斷",
    "fractured.stat_2954116742|62609": "配置先祖同心",
    "fractured.stat_2954116742|60764": "配置羽毛箭羽",
    "fractured.stat_2954116742|37514": "配置迴旋擊",
    "fractured.stat_2954116742|7338": "配置貶抑",
    "fractured.stat_2954116742|23939": "配置琉璃血肉",
    "fractured.stat_2954116742|47635": "配置過載",
    "fractured.stat_2954116742|35966": "配置心臟疾病",
    "fractured.stat_2954116742|21206": "配置暴烈衝擊",
    "fractured.stat_2954116742|38459": "配置混亂攻擊",
    "fractured.stat_2954116742|52191": "配置事件視界",
    "fractured.stat_2954116742|11376": "配置亡者之觸",
    "fractured.stat_2954116742|43139": "配置風暴破壞者",
    "fractured.stat_2954116742|22811": "配置野貓",
    "fractured.stat_2954116742|48617": "配置獵手",
    "fractured.stat_2954116742|2999": "配置終極彈幕",
    "fractured.stat_2954116742|51867": "配置終結",
    "fractured.stat_2954116742|56997": "配置激烈碰撞",
    "fractured.stat_2954116742|2645": "配置碎顱者",
    "fractured.stat_2954116742|22967": "配置警覺",
    "fractured.stat_2954116742|59303": "配置幸運兔腳",
    "fractured.stat_2954116742|8831": "配置冶鍊之意",
    "fractured.stat_2954116742|61338": "配置閃電之息",
    "fractured.stat_2954116742|4709": "配置近距離射手",
    "fractured.stat_2954116742|53823": "配置高聳之盾",
    "fractured.stat_2954116742|17330": "配置穿孔",
    "fractured.stat_2954116742|40270": "配置狂熱",
    "fractured.stat_2954116742|23244": "配置賞金獵人",
    "fractured.stat_2954116742|45599": "配置圍城",
    "fractured.stat_2954116742|12822": "配置可適應攻擊",
    "fractured.stat_2954116742|8881": "配置嚴苛",
    "fractured.stat_2954116742|46224": "配置秘能鍊金術",
    "fractured.stat_2954116742|65204": "配置力量滿溢",
    "fractured.stat_2954116742|42302": "配置分裂射擊",
    "fractured.stat_2954116742|11392": "配置熔火生命體",
    "fractured.stat_2954116742|65243": "配置無微不至",
    "fractured.stat_2954116742|38342": "配置麻木",
    "fractured.stat_2954116742|28963": "配置韻律脈輪",
    "fractured.stat_2954116742|62185": "配置驚慌失措",
    "fractured.stat_2954116742|58714": "配置擲彈手",
    "fractured.stat_2954116742|27513": "配置物質固化",
    "fractured.stat_2954116742|4031": "配置破冰者",
    "fractured.stat_2954116742|42245": "配置高效銘文",
    "fractured.stat_2954116742|55": "配置速效毒素",
    "fractured.stat_2954116742|53935": "配置鹹水甲殼",
    "fractured.stat_2954116742|10681": "配置防禦姿態",
    "fractured.stat_2954116742|9323": "配置渴望屠殺",
    "fractured.stat_2954116742|62963": "配置火焰行者",
    "fractured.stat_2954116742|54031": "配置大野豬",
    "fractured.stat_2954116742|19337": "配置精準齊射",
    "fractured.stat_2954116742|29762": "配置喉鳴咆哮",
    "fractured.stat_2954116742|31175": "配置惡靈之握",
    "fractured.stat_2954116742|3921": "配置命運探尋",
    "fractured.stat_2954116742|61112": "配置翻滾突擊",
    "fractured.stat_2954116742|7651": "配置一箭穿心",
    "fractured.stat_2954116742|7341": "配置無視疼痛",
    "fractured.stat_2954116742|15374": "配置心心向榮",
    "fractured.stat_2954116742|38895": "配置水晶靈藥",
    "fractured.stat_2954116742|11774": "配置春兔",
    "fractured.stat_2954116742|19442": "配置持久攻擊",
    "fractured.stat_2954116742|52199": "配置過度曝曬",
    "fractured.stat_2954116742|53566": "配置打帶跑",
    "fractured.stat_2954116742|45244": "配置補滿",
    "fractured.stat_2954116742|30341": "配置箭矢大師",
    "fractured.stat_2954116742|14211": "配置粉碎裝置",
    "fractured.stat_2954116742|60404": "配置絕佳機會",
    "fractured.stat_2954116742|20414": "配置反擊",
    "fractured.stat_2954116742|39347": "配置粉碎之擊",
    "fractured.stat_2954116742|51394": "配置暢通無阻",
    "fractured.stat_2954116742|53030": "配置焚化",
    "fractured.stat_2954116742|58215": "配置血咒儀式",
    "fractured.stat_2954116742|30392": "配置救援",
    "fractured.stat_2954116742|45013": "配置終結之擊",
    "fractured.stat_2954116742|65468": "配置連續爆炸",
    "fractured.stat_2954116742|17762": "配置復仇",
    "fractured.stat_2954116742|58397": "配置熟能生巧",
    "fractured.stat_2954116742|5284": "配置粉碎之力",
    "fractured.stat_2954116742|40292": "配置敏捷之力",
    "fractured.stat_2954116742|21453": "配置破裂",
    "fractured.stat_2954116742|40213": "配置血味",
    "fractured.stat_2954116742|38537": "配置心寒",
    "fractured.stat_2954116742|39083": "配置鮮血狂襲",
    "fractured.stat_2954116742|4627": "配置氣候變遷",
    "fractured.stat_2954116742|42177": "配置無影行蹤",
    "fractured.stat_2954116742|61444": "配置懸念",
    "fractured.stat_2954116742|27626": "配置秘能之觸",
    "fractured.stat_2954116742|35560": "配置任你指揮",
    "fractured.stat_2954116742|39567": "配置獨創",
    "fractured.stat_2954116742|64543": "配置無縛之力",
    "fractured.stat_2954116742|10295": "配置過度狂熱",
    "fractured.stat_2954116742|28329": "配置壓力點",
    "fractured.stat_2954116742|13542": "配置鬆散肌肉",
    "fractured.stat_2954116742|8660": "配置回響",
    "fractured.stat_2954116742|23738": "配置滲骨瘋狂",
    "fractured.stat_2954116742|46024": "配置雷電符印",
    "fractured.stat_2954116742|51891": "配置夢醒",
    "fractured.stat_2954116742|24087": "配置永恆灌注",
    "fractured.stat_2954116742|40073": "配置濕透",
    "fractured.stat_2954116742|53150": "配置銳利目光",
    "fractured.stat_2954116742|62887": "配置行屍走肉",
    "fractured.stat_2954116742|57047": "配置博學的",
    "fractured.stat_2954116742|63579": "配置氣勢",
    "fractured.stat_2954116742|50687": "配置奔流能量",
    "fractured.stat_2954116742|40687": "配置以身作則",
    "fractured.stat_2954116742|35809": "配置重新振作",
    "fractured.stat_2954116742|7847": "配置傳說公鹿",
    "fractured.stat_2954116742|5410": "配置引導傳承",
    "fractured.stat_2954116742|50673": "配置避免偏斜",
    "fractured.stat_2954116742|1169": "配置緊急呼喚",
    "fractured.stat_2954116742|25619": "配置飛沙入眼",
    "fractured.stat_2954116742|48014": "配置毫無榮譽",
    "fractured.stat_2954116742|4959": "配置厚重冰霜",
    "fractured.stat_2954116742|40325": "配置決意",
    "fractured.stat_2954116742|8791": "配置強健的盟友",
    "fractured.stat_2954116742|2863": "配置永恆冰凍",
    "fractured.stat_2954116742|9535": "配置海盜兇殘",
    "fractured.stat_2954116742|2397": "配置最後一博",
    "fractured.stat_2954116742|5335": "配置閃亮幻象",
    "fractured.stat_2954116742|8397": "配置賦能遺軍",
    "fractured.stat_2954116742|20416": "配置毅力",
    "fractured.stat_2954116742|52245": "配置遙遠幻夢者",
    "fractured.stat_2954116742|8957": "配置暗黑右手",
    "fractured.stat_2954116742|60692": "配置迴盪餘焰",
    "fractured.stat_2954116742|25362": "配置衝擊脈輪",
    "fractured.stat_2954116742|45612": "配置防禦反應",
    "fractured.stat_2954116742|20251": "配置分裂地面",
    "fractured.stat_2954116742|53921": "配置堅不可摧",
    "fractured.stat_2954116742|41033": "配置至高奉獻",
    "fractured.stat_2954116742|36507": "配置惡毒療癒",
    "fractured.stat_2954116742|12998": "配置暖心",
    "fractured.stat_2954116742|56063": "配置殘留恐懼",
    "fractured.stat_2954116742|42813": "配置變革浪潮",
    "fractured.stat_2954116742|24240": "配置時間操縱",
    "fractured.stat_2954116742|56112": "配置熄滅吐息",
    "fractured.stat_2954116742|12412": "配置時間專精",
    "fractured.stat_2954116742|47420": "配置消耗軍團",
    "fractured.stat_2954116742|8607": "配置拉維安加之酒",
    "fractured.stat_2954116742|56488": "配置斜擦偏斜",
    "fractured.stat_2954116742|4810": "配置腥紅堅毅",
    "fractured.stat_2954116742|47782": "配置穩固立足",
    "fractured.stat_2954116742|9736": "配置絕緣步伐",
    "fractured.stat_2954116742|5257": "配置迴盪寒霜",
    "fractured.stat_2954116742|57785": "配置受訓哨戒塔",
    "fractured.stat_2954116742|51606": "配置解放行動",
    "fractured.stat_2954116742|16150": "配置鼓舞人心的盟友",
    "fractured.stat_2954116742|24491": "配置祈願迴響",
    "fractured.stat_2954116742|37266": "配置滋養的盟友",
    "fractured.stat_2954116742|44952": "配置經久耐用",
    "fractured.stat_2954116742|28441": "配置狂亂揮擊",
    "fractured.stat_2954116742|11578": "配置擴散感電",
    "fractured.stat_2954116742|42036": "配置側身擊中",
    "fractured.stat_2954116742|5191": "配置狼之羈絆",
    "fractured.stat_2954116742|23362": "配置滑冰",
    "fractured.stat_2954116742|36931": "配置連續攻擊",
    "fractured.stat_2954116742|15986": "配置蓄積毒素",
    "fractured.stat_2954116742|48103": "配置力量震波",
    "fractured.stat_2954116742|27108": "配置群體癲狂",
    "fractured.stat_2954116742|50912": "配置吸收之力",
    "fractured.stat_2954116742|14383": "配置瀰漫的",
    "fractured.stat_2954116742|56616": "配置絕望時刻",
    "fractured.stat_2954116742|20388": "配置再生血肉",
    "fractured.stat_2954116742|24764": "配置灌注力量",
    "fractured.stat_2954116742|2335": "配置時光前推",
    "fractured.stat_2954116742|24483": "配置直球進攻",
    "fractured.stat_2954116742|19722": "配置如履薄冰",
    "fractured.stat_2954116742|14343": "配置惡化",
    "fractured.stat_2954116742|60464": "配置搧風點火",
    "fractured.stat_2954116742|20916": "配置致盲打擊",
    "fractured.stat_2954116742|63400": "配置元素脈輪",
    "fractured.stat_2954116742|7668": "配置內出血",
    "fractured.stat_2954116742|7302": "配置迴盪脈衝",
    "fractured.stat_2954116742|51169": "配置靈魂綻放",
    "fractured.stat_2954116742|65016": "配置熊熊烈火",
    "fractured.stat_2954116742|14945": "配置人海戰術",
    "fractured.stat_2954116742|41811": "配置粉碎之掌",
    "crafted.stat_2954116742|57388": "配置鎮壓打擊",
    "crafted.stat_2954116742|2511": "配置崩裂",
    "crafted.stat_2954116742|1546": "配置陷入憂鬱",
    "crafted.stat_2954116742|56776": "配置熟透",
    "crafted.stat_2954116742|32976": "配置寶石愛好者",
    "crafted.stat_2954116742|58016": "配置純然天性",
    "crafted.stat_2954116742|5802": "配置攔路搶劫",
    "crafted.stat_2954116742|14934": "配置狂熱漩渦",
    "crafted.stat_2954116742|46197": "配置謹慎的刺客",
    "crafted.stat_2954116742|30132": "配置纏繞箭袋",
    "crafted.stat_2954116742|42103": "配置恆久偏斜",
    "crafted.stat_2954116742|46365": "配置巨大追隨者",
    "crafted.stat_2954116742|5332": "配置水晶化免疫",
    "crafted.stat_2954116742|55193": "配置欺詐面具",
    "crafted.stat_2954116742|19955": "配置無盡暴雪",
    "crafted.stat_2954116742|22864": "配置汙染打擊",
    "crafted.stat_2954116742|19722": "配置如履薄冰",
    "crafted.stat_2954116742|52971": "配置靈魂經脈",
    "crafted.stat_2954116742|2999": "配置終極彈幕",
    "crafted.stat_2954116742|28267": "配置暴擊傷害核心",
    "crafted.stat_2954116742|64240": "配置戰鬥狂熱",
    "crafted.stat_2954116742|6229": "配置乘勝追擊",
    "crafted.stat_2954116742|17854": "配置逃逸速度",
    "crafted.stat_2954116742|65016": "配置熊熊烈火",
    "crafted.stat_2954116742|20916": "配置致盲打擊",
    "crafted.stat_2954116742|16618": "配置萬事通",
    "crafted.stat_2954116742|41811": "配置粉碎之掌",
    "crafted.stat_2954116742|34473": "配置麵條化",
    "crafted.stat_2954116742|28963": "配置韻律脈輪",
    "crafted.stat_2954116742|12611": "配置駕馭元素",
    "crafted.stat_2954116742|58714": "配置擲彈手",
    "crafted.stat_2954116742|44566": "配置雷霆之杖",
    "crafted.stat_2954116742|4534": "配置穿射箭矢",
    "crafted.stat_2954116742|11392": "配置熔火生命體",
    "crafted.stat_2954116742|14945": "配置人海戰術",
    "crafted.stat_2954116742|47635": "配置過載",
    "crafted.stat_2954116742|3894": "配置異能之志",
    "crafted.stat_2954116742|35809": "配置重新振作",
    "crafted.stat_2954116742|8881": "配置嚴苛",
    "crafted.stat_2954116742|53853": "配置備案",
    "crafted.stat_2954116742|31773": "配置復行統治者",
    "crafted.stat_2954116742|31175": "配置惡靈之握",
    "crafted.stat_2954116742|62609": "配置先祖同心",
    "crafted.stat_2954116742|53566": "配置打帶跑",
    "crafted.stat_2954116742|30562": "配置內在信仰",
    "crafted.stat_2954116742|20008": "配置釋放火焰",
    "crafted.stat_2954116742|40480": "配置和諧發電",
    "crafted.stat_2954116742|19044": "配置秘能強化",
    "crafted.stat_2954116742|46024": "配置雷電符印",
    "crafted.stat_2954116742|34531": "配置聖潔",
    "crafted.stat_2954116742|38537": "配置心寒",
    "crafted.stat_2954116742|38342": "配置麻木",
    "crafted.stat_2954116742|5284": "配置粉碎之力",
    "crafted.stat_2954116742|23939": "配置琉璃血肉",
    "crafted.stat_2954116742|22811": "配置野貓",
    "crafted.stat_2954116742|20677": "配置直擊要害",
    "crafted.stat_2954116742|25362": "配置衝擊脈輪",
    "crafted.stat_2954116742|8660": "配置回響",
    "crafted.stat_2954116742|56806": "配置快速阻斷",
    "crafted.stat_2954116742|2335": "配置時光前推",
    "crafted.stat_2954116742|56997": "配置激烈碰撞",
    "crafted.stat_2954116742|55": "配置速效毒素",
    "crafted.stat_2954116742|11366": "配置火山皮膚",
    "crafted.stat_2954116742|11578": "配置擴散感電",
    "crafted.stat_2954116742|26339": "配置先祖詭計",
    "crafted.stat_2954116742|5703": "配置迴盪雷電",
    "crafted.stat_2954116742|23738": "配置滲骨瘋狂",
    "crafted.stat_2954116742|48617": "配置獵手",
    "crafted.stat_2954116742|21206": "配置暴烈衝擊",
    "crafted.stat_2954116742|54814": "配置草根指揮官",
    "crafted.stat_2954116742|19337": "配置精準齊射",
    "crafted.stat_2954116742|36085": "配置鋸齒刀鋒",
    "crafted.stat_2954116742|8904": "配置遠迎死劫",
    "crafted.stat_2954116742|61112": "配置翻滾突擊",
    "crafted.stat_2954116742|42813": "配置變革浪潮",
    "crafted.stat_2954116742|27108": "配置群體癲狂",
    "crafted.stat_2954116742|29527": "配置初次嘗試",
    "crafted.stat_2954116742|53823": "配置高聳之盾",
    "crafted.stat_2954116742|30341": "配置箭矢大師",
    "crafted.stat_2954116742|63031": "配置榮耀期盼",
    "crafted.stat_2954116742|50673": "配置避免偏斜",
    "crafted.stat_2954116742|27491": "配置重裝緩衝",
    "crafted.stat_2954116742|3921": "配置命運探尋",
    "crafted.stat_2954116742|25619": "配置飛沙入眼",
    "crafted.stat_2954116742|63400": "配置元素脈輪",
    "crafted.stat_2954116742|55149": "配置全然混沌",
    "crafted.stat_2954116742|46499": "配置膽量",
    "crafted.stat_2954116742|53131": "配置圖克哈瑪之酒",
    "crafted.stat_2954116742|14343": "配置惡化",
    "crafted.stat_2954116742|51394": "配置暢通無阻",
    "crafted.stat_2954116742|9290": "配置生鏽鐵釘",
    "crafted.stat_2954116742|42245": "配置高效銘文",
    "crafted.stat_2954116742|14383": "配置瀰漫的",
    "crafted.stat_2954116742|40687": "配置以身作則",
    "crafted.stat_2954116742|58939": "配置抹殺敵人",
    "crafted.stat_2954116742|10612": "配置寒霜化身",
    "crafted.stat_2954116742|4238": "配置萬能雙手",
    "crafted.stat_2954116742|32799": "配置迷人陪伴",
    "crafted.stat_2954116742|15083": "配置能量傳導",
    "crafted.stat_2954116742|35564": "配置時光倒流",
    "crafted.stat_2954116742|31925": "配置守護神器",
    "crafted.stat_2954116742|40073": "配置濕透",
    "crafted.stat_2954116742|57047": "配置博學的",
    "crafted.stat_2954116742|37266": "配置滋養的盟友",
    "crafted.stat_2954116742|4709": "配置近距離射手",
    "crafted.stat_2954116742|56063": "配置殘留恐懼",
    "crafted.stat_2954116742|41033": "配置至高奉獻",
    "crafted.stat_2954116742|9472": "配置投石車",
    "crafted.stat_2954116742|65204": "配置力量滿溢",
    "crafted.stat_2954116742|51891": "配置夢醒",
    "crafted.stat_2954116742|20416": "配置毅力",
    "crafted.stat_2954116742|36507": "配置惡毒療癒",
    "crafted.stat_2954116742|48014": "配置毫無榮譽",
    "crafted.stat_2954116742|56616": "配置絕望時刻",
    "crafted.stat_2954116742|51868": "配置熔岩魔甲",
    "crafted.stat_2954116742|15374": "配置心心向榮",
    "crafted.stat_2954116742|24062": "配置不朽惡名",
    "crafted.stat_2954116742|27513": "配置物質固化",
    "crafted.stat_2954116742|10295": "配置過度狂熱",
    "crafted.stat_2954116742|20251": "配置分裂地面",
    "crafted.stat_2954116742|58215": "配置血咒儀式",
    "crafted.stat_2954116742|52199": "配置過度曝曬",
    "crafted.stat_2954116742|46060": "配置貪婪",
    "crafted.stat_2954116742|24483": "配置直球進攻",
    "crafted.stat_2954116742|12998": "配置暖心",
    "crafted.stat_2954116742|52191": "配置事件視界",
    "crafted.stat_2954116742|7341": "配置無視疼痛",
    "crafted.stat_2954116742|16150": "配置鼓舞人心的盟友",
    "crafted.stat_2954116742|42177": "配置無影行蹤",
    "crafted.stat_2954116742|12412": "配置時間專精",
    "crafted.stat_2954116742|42302": "配置分裂射擊",
    "crafted.stat_2954116742|36931": "配置連續攻擊",
    "crafted.stat_2954116742|39881": "配置撼敵之掌",
    "crafted.stat_2954116742|38895": "配置水晶靈藥",
    "crafted.stat_2954116742|48649": "配置絕緣獸皮",
    "crafted.stat_2954116742|43139": "配置風暴破壞者",
    "crafted.stat_2954116742|52257": "配置擁抱導電",
    "crafted.stat_2954116742|47782": "配置穩固立足",
    "crafted.stat_2954116742|24087": "配置永恆灌注",
    "crafted.stat_2954116742|63451": "配置顱骨衝擊",
    "crafted.stat_2954116742|8791": "配置強健的盟友",
    "crafted.stat_2954116742|35739": "配置粉碎審判",
    "crafted.stat_2954116742|37244": "配置盾牌專精",
    "crafted.stat_2954116742|10998": "配置強力下顎",
    "crafted.stat_2954116742|64659": "配置持續恩惠",
    "crafted.stat_2954116742|29372": "配置突發暴怒",
    "crafted.stat_2954116742|8397": "配置賦能遺軍",
    "crafted.stat_2954116742|48240": "配置快速回復",
    "crafted.stat_2954116742|50687": "配置奔流能量",
    "crafted.stat_2954116742|35966": "配置心臟疾病",
    "crafted.stat_2954116742|8957": "配置暗黑右手",
    "crafted.stat_2954116742|41580": "配置癱瘓打擊",
    "crafted.stat_2954116742|21537": "配置激情",
    "crafted.stat_2954116742|52392": "配置目標明確",
    "crafted.stat_2954116742|52245": "配置遙遠幻夢者",
    "crafted.stat_2954116742|60764": "配置羽毛箭羽",
    "crafted.stat_2954116742|40213": "配置血味",
    "crafted.stat_2954116742|39567": "配置獨創",
    "crafted.stat_2954116742|27626": "配置秘能之觸",
    "crafted.stat_2954116742|35560": "配置任你指揮",
    "crafted.stat_2954116742|5663": "配置耐力",
    "crafted.stat_2954116742|9736": "配置絕緣步伐",
    "crafted.stat_2954116742|21453": "配置破裂",
    "crafted.stat_2954116742|51169": "配置靈魂綻放",
    "crafted.stat_2954116742|63579": "配置氣勢",
    "crafted.stat_2954116742|28441": "配置狂亂揮擊",
    "crafted.stat_2954116742|51606": "配置解放行動",
    "crafted.stat_2954116742|51213": "配置虛耗",
    "crafted.stat_2954116742|7651": "配置一箭穿心",
    "crafted.stat_2954116742|29762": "配置喉鳴咆哮",
    "crafted.stat_2954116742|7668": "配置內出血",
    "crafted.stat_2954116742|10499": "配置靈能保護",
    "crafted.stat_2954116742|8831": "配置冶鍊之意",
    "crafted.stat_2954116742|40325": "配置決意",
    "crafted.stat_2954116742|13542": "配置鬆散肌肉",
    "crafted.stat_2954116742|47420": "配置消耗軍團",
    "crafted.stat_2954116742|52618": "配置野獸之賜",
    "crafted.stat_2954116742|28329": "配置壓力點",
    "crafted.stat_2954116742|35324": "配置燃盡",
    "crafted.stat_2954116742|10500": "配置目眩格擋",
    "crafted.stat_2954116742|47514": "配置暈眩之擊",
    "crafted.stat_2954116742|40270": "配置狂熱",
    "crafted.stat_2954116742|39083": "配置鮮血狂襲",
    "crafted.stat_2954116742|4959": "配置厚重冰霜",
    "crafted.stat_2954116742|61444": "配置懸念",
    "crafted.stat_2954116742|64119": "配置疾速裝填",
    "crafted.stat_2954116742|1169": "配置緊急呼喚",
    "crafted.stat_2954116742|62963": "配置火焰行者",
    "crafted.stat_2954116742|20511": "配置火化嚎叫",
    "crafted.stat_2954116742|53935": "配置鹹水甲殼",
    "crafted.stat_2954116742|50253": "配置餘震",
    "crafted.stat_2954116742|5594": "配置衰老詛咒",
    "crafted.stat_2954116742|53921": "配置堅不可摧",
    "crafted.stat_2954116742|11774": "配置春兔",
    "crafted.stat_2954116742|50485": "配置區域控制",
    "crafted.stat_2954116742|2863": "配置永恆冰凍",
    "crafted.stat_2954116742|54031": "配置大野豬",
    "crafted.stat_2954116742|39347": "配置粉碎之擊",
    "crafted.stat_2954116742|4716": "配置殘像",
    "crafted.stat_2954116742|261": "配置劇毒泥漿",
    "crafted.stat_2954116742|23362": "配置滑冰",
    "crafted.stat_2954116742|62185": "配置驚慌失措",
    "crafted.stat_2954116742|16816": "配置精確射擊",
    "crafted.stat_2954116742|42760": "配置穩定脈輪",
    "crafted.stat_2954116742|19442": "配置持久攻擊",
    "crafted.stat_2954116742|13457": "配置影之舞",
    "crafted.stat_2954116742|56488": "配置斜擦偏斜",
    "crafted.stat_2954116742|4810": "配置腥紅堅毅",
    "crafted.stat_2954116742|38535": "配置雷霆充能",
    "crafted.stat_2954116742|13708": "配置彎曲武器",
    "crafted.stat_2954116742|61338": "配置閃電之息",
    "crafted.stat_2954116742|7302": "配置迴盪脈衝",
    "crafted.stat_2954116742|31129": "配置一生之友",
    "crafted.stat_2954116742|46224": "配置秘能鍊金術",
    "crafted.stat_2954116742|41905": "配置掘墓者",
    "crafted.stat_2954116742|60404": "配置絕佳機會",
    "crafted.stat_2954116742|45244": "配置補滿",
    "crafted.stat_2954116742|5410": "配置引導傳承",
    "crafted.stat_2954116742|7847": "配置傳說公鹿",
    "crafted.stat_2954116742|10772": "配置嗜血的",
    "crafted.stat_2954116742|20388": "配置再生血肉",
    "crafted.stat_2954116742|43854": "配置萬眾歸一",
    "crafted.stat_2954116742|55708": "配置閃電增幅",
    "crafted.stat_2954116742|8607": "配置拉維安加之酒",
    "crafted.stat_2954116742|33099": "配置狩獵者巫符",
    "crafted.stat_2954116742|23244": "配置賞金獵人",
    "crafted.stat_2954116742|58397": "配置熟能生巧",
    "crafted.stat_2954116742|4447": "配置鎖定動機",
    "crafted.stat_2954116742|45599": "配置圍城",
    "crafted.stat_2954116742|8273": "配置無限循環",
    "crafted.stat_2954116742|4031": "配置破冰者",
    "crafted.stat_2954116742|62887": "配置行屍走肉",
    "crafted.stat_2954116742|45612": "配置防禦反應",
    "crafted.stat_2954116742|14777": "配置雙刃之力",
    "crafted.stat_2954116742|15986": "配置蓄積毒素",
    "crafted.stat_2954116742|27950": "配置拋光之鋼",
    "crafted.stat_2954116742|42036": "配置側身擊中",
    "crafted.stat_2954116742|22967": "配置警覺",
    "crafted.stat_2954116742|14211": "配置粉碎裝置",
    "crafted.stat_2954116742|46182": "配置劇烈劑量",
    "crafted.stat_2954116742|2645": "配置碎顱者",
    "crafted.stat_2954116742|7338": "配置貶抑",
    "crafted.stat_2954116742|10681": "配置防禦姿態",
    "crafted.stat_2954116742|4627": "配置氣候變遷",
    "crafted.stat_2954116742|44952": "配置經久耐用",
    "crafted.stat_2954116742|63541": "配置輕易擺脫",
    "crafted.stat_2954116742|44753": "配置和火合一",
    "crafted.stat_2954116742|17330": "配置穿孔",
    "crafted.stat_2954116742|32951": "配置保存實力",
    "rune.stat_227523295": "#最大暴擊球數量",
    "rune.stat_2895144208": "暴擊時癱瘓",
    "rune.stat_518292764": "#%暴擊率",
    "rune.stat_1311130924": "若能量護盾低於一半，承受擊中傷害的#%會穿透能量護盾",
    "rune.stat_3962278098": "增加#%火焰傷害",
    "rune.stat_1540254896": "易燃幅度加倍",
    "rune.stat_1273508088": "每消耗20點盛怒，獲得1德魯伊之賦",
    "rune.stat_2036307261": "每擁有1%格擋機率，以此武器造成的擊中即附加#至#物理傷害",
    "rune.stat_2995914769": "每層盛怒增加#%護甲",
    "rune.stat_2174054121": "擊中時有#%機率造成流血",
    "rune.stat_2905515354": "你受到來自格擋擊中的#%傷害",
    "rune.stat_258955603": "每隔5秒替換：\n承受#%更多擊中傷害\n承受#%更多持續傷害",
    "rune.stat_2957287092": "傷害格擋率會帶來幸運",
    "rune.stat_2715190555": "#%荊棘的暴擊率",
    "rune.stat_1683578560": "烈士意志",
    "rune.stat_4258409981": "當稀有和傳奇敵人處於你的存在範圍，每秒增加#%對其造成的擊中傷害，上限為200%",
    "rune.stat_1092987622": "反射#%受到的近戰物理傷害給攻擊者",
    "rune.stat_3538915253": "擊中敵人時，在20秒內獲得等同於敵人強度的最大附加閃電傷害，最高總計#",
    "rune.stat_326965591": "霸體",
    "rune.stat_1573130764": "攻擊附加#至#火焰傷害",
    "rune.stat_44972811": "增加#%生命回復率",
    "rune.stat_2875218423": "格擋的傷害補償為魔力",
    "rune.stat_1940865751": "附加#至#物理傷害",
    "rune.stat_1291132817": "每1力量+1護甲值",
    "rune.stat_3292710273": "遭敵人擊中時，獲得#層盛怒",
    "rune.stat_939832726": "每消耗一顆耐力球，恢復#%生命",
    "rune.stat_2511217560": "增加#%暈眩恢復",
    "rune.stat_2091621414": "擊中時會造成流血",
    "rune.stat_275498888": "最大品質為#%",
    "rune.stat_1466716929": "遭敵人暴擊時，獲得#層盛怒",
    "rune.stat_3675300253": "打擊造成擴散傷害",
    "rune.stat_2041668411": "物理傷害造成釘身",
    "rune.stat_1910743684": "此武器造成的所有傷害都會累積觸電",
    "rune.stat_11014011": "戰吼引爆附近屍體，造成等同於其#%生命的物理傷害",
    "rune.stat_769129523": "造成雙倍暈眩累積",
    "rune.stat_352044736": "每一層盛怒也會增加#%暈眩門檻",
    "rune.stat_3686997387": "舉起盾牌時，暈眩門檻加倍",
    "rune.stat_1702195217": "#%至格擋率",
    "rune.stat_185580205": "護符每秒獲得#充能",
    "rune.stat_2438634449": "你的攻擊暴擊時，有#%機率加劇目標身上的流血",
    "rune.stat_2443032293": "使用技能時每消耗一個連擊可獲得#守護，持續0.5秒",
  });
  Object.assign(TWMAP, {
    // 🤖 AUTO v4.23 自動鏡像（4 筆）：由 GGG 線上 EN 資料比對發現的新變體，
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP（GGG 官方 TW 翻譯），直接鏡像，零臆測。
    //   剩餘無 TW 來源者見 pending_tw_gaps.json。
    "rune.stat_3791899485": "增加#%點燃幅度",
    "rune.stat_4081947835": "投射物有#%機率從地形額外連鎖一次",
    "rune.stat_2527686725": "增加#%你所施加之感電的幅度",
    "rune.stat_1992191903": "#所有印記技能等級",
  });



  // ===== A. 物品/介面 文字替換（MutationObserver 監聽動態內容）=====
  // 1b) 物品屬性 / 需求 / 地圖(換界石) 屬性標籤 EN->TW
  // GGG 在屬性名會夾標記：[Mace|One Hand Mace] -> 顯示 "One Hand Mace"；[Physical] Damage -> "Physical Damage"
  // 這些字串出現在搜尋結果的 item.properties[].name / requirements[].name，
  // 一律先清標記再對照；同時併入 DICT 讓 DOM 走查也能兜住。
    Object.assign(TWMAP, {
    // —— 週例行同步 2026-09-21 (pathofexile.tw /data/stats，新增 12 / 覆寫 5) ——
    "crafted.stat_2954116742|2745": "配置高貴之狼",
    "crafted.stat_2954116742|43939": "配置融化烈焰",
    "crafted.stat_2954116742|65023": "配置無敵甲殼",
    "desecrated.stat_3514984677": "增加#%變動魔力詞綴的大小",
    "explicit.stat_2954116742|2745": "配置高貴之狼",
    "explicit.stat_2954116742|43939": "配置融化烈焰",
    "explicit.stat_2954116742|65023": "配置無敵甲殼",
    "explicit.stat_3514984677": "增加#%變動魔力詞綴的大小",
    "rune.stat_138373935": "每一裝備的已汙染物品#%混沌抗性",
    "rune.stat_2203195791": "每裝備一件已汙染物品，即增加#%技能速度",
    "rune.stat_2296009672": "#全部植物技能寶石等級",
    "rune.stat_2305301734": "#全部風暴技能寶石等級",
    "crafted.stat_541021467": "若你的天賦樹中鑲嵌了一顆綠寶石和藍寶石，擊中時虛弱敵人",
    "explicit.stat_2852112245": "地圖中的探險含有1個瓦爾遺物",
    "explicit.stat_3039133122": "增加#%地圖中探險炸藥的範圍效果",
    "explicit.stat_3598729471": "你只能在這件物品上鑲嵌綠寶石",
    "explicit.stat_541021467": "若你的天賦樹中鑲嵌了一顆綠寶石和藍寶石，擊中時虛弱敵人",
  });
  Object.assign(TWMAP, {
    // 🤖 AUTO v4.25 自動鏡像（1 筆）：由 GGG 線上 EN 資料比對發現的新變體，
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP（GGG 官方 TW 翻譯），直接鏡像，零臆測。
    //   剩餘無 TW 來源者見 pending_tw_gaps.json。
    "fractured.stat_2954116742|24062": "配置不朽惡名",
  });

  Object.assign(TWMAP, {
    // ✅ v4.26 詞綴缺口補譯（1 筆）：fractured 變體，底層 explicit.stat_3514984677 同文本模板
    //   已存在於 TWMAP（GGG 官方 TW 翻譯「增加#%變動魔力詞綴的大小」），直接鏡像，零臆測。
    //   來源：intl_stats.json 比對；EN 文本 fractured/explicit 皆為
    //   "#% increased Explicit Mana Modifier magnitudes" → 同文本保證翻譯正確。
    "fractured.stat_3514984677": "增加#%變動魔力詞綴的大小",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.27 詞綴自動同步（10 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，靠 stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_4259875040": "增加#%法術所造成之穿刺的幅度",
    "explicit.stat_2954116742|51602": "配置隱蔽",
    "explicit.stat_2954116742|56666": "配置奇術發動機",
    "explicit.stat_2954116742|61309": "配置紅刃紀律",
    "implicit.stat_1451444093": "暴擊擊中會二分",
    "crafted.stat_2954116742|61309": "配置紅刃紀律",
    "crafted.stat_2954116742|56666": "配置奇術發動機",
    "crafted.stat_2954116742|51602": "配置隱蔽",
    "rune.stat_3985867204": "增加#%釘身持續時間",
    "desecrated.stat_4259875040": "增加#%法術所造成之穿刺的幅度",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.28 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "crafted.stat_4259875040": "增加#%法術所造成之穿刺的幅度",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.33 詞綴自動同步（2 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_3206904707": "增加#%變動冰冷詞綴的大小",
    "rune.stat_119336587": "鬥旗同時賦予被其影響的目標#%每秒生命回復",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.34 變體詞綴安全鏡像（2 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_3206904707": "增加#%變動冰冷詞綴的大小",
    "desecrated.stat_3206904707": "增加#%變動冰冷詞綴的大小",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.41 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_731781020": "藥劑每秒獲得#充能",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.44 詞綴自動同步（1 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "rune.stat_841463428": "命定: 增加#%你所施加之流血的幅度",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.47 詞綴自動同步（1 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "rune.stat_776287420": "#全部捷光環技能寶石等級",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.58 詞綴自動同步（2 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2954116742|33585": "配置不可言喻的連結",
    "crafted.stat_2954116742|33585": "配置不可言喻的連結",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.60 詞綴自動同步（3 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "rune.stat_3814102597": "所有受到的傷害穿透符文保護",
    "rune.stat_3634438849": "命定: 增加#%最大符文保護",
    "rune.stat_2579974553": "符文保護回復率翻倍",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.61 詞綴自動同步（9 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "enchant.stat_2954116742|37688": "配置破壞裝置",
    "enchant.stat_2954116742|27417": "配置普洛斯彼羅的協議",
    "enchant.stat_2954116742|59263": "配置撕裂之刃",
    "enchant.stat_2954116742|46565": "配置德瑞索之靈",
    "enchant.stat_2954116742|63659": "配置巧妙構築",
    "enchant.stat_2954116742|62001": "配置鋒銳風暴",
    "enchant.stat_2954116742|27290": "配置沉重之刃",
    "enchant.stat_2954116742|4423": "配置凋落之刃",
    "enchant.stat_2954116742|56366": "配置普蘭德斯傳家寶",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.61 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "rune.stat_2881298780": "#至#點物理荊棘傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.62 詞綴自動同步（428 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_239953100": "全部陷阱技能寶石的等級#",
    "explicit.stat_2053574682": "魔力不足仍然可以使用劍技能",
    "explicit.stat_3217704906": "#%更多法術傷害",
    "explicit.stat_4245807640": "增加#%伏擊技能的傷害",
    "explicit.stat_2614054500": "對照亮範圍的增減同時\n套用至點燃幅度",
    "explicit.stat_3127297696": "增加#%碎片技能的傷害",
    "explicit.stat_4014597130": "你的圖騰會點燃範圍2公尺內的敵人，視同造成等同於其#%最大生命的基礎火焰傷害",
    "explicit.stat_2831903641": "每一不死召喚物#護甲",
    "explicit.stat_3076544644": "#%更多來自藥劑的魔力恢復",
    "explicit.stat_2577026752": "若你近期施放過一個法術，每秒回復#生命",
    "explicit.stat_2624631072": "#秒法術總施法時間",
    "explicit.stat_277471322": "會創造鐘的技能擁有#上限",
    "explicit.stat_3102607795": "增加等同於你#%最大能量護盾的暈眩門檻",
    "explicit.stat_1482170859": "貧魔時增加#%傷害",
    "explicit.stat_2830644599": "增加#%撲殺門檻",
    "explicit.stat_3248607513": "增加等同於你#%最大能量護盾的異常狀態門檻",
    "explicit.stat_513139186": "當你施加受招架時獲得1魔法護盾",
    "explicit.stat_1953405407": "#最大黑暗",
    "explicit.stat_3633615598": "每移動1公尺，即獲得#英勇",
    "explicit.stat_2945444968": "增加#%詛咒的魔力消耗效用",
    "explicit.stat_1637915465": "在施加總數為#的疾風刀刃後，獲得沙埋",
    "explicit.stat_1066797965": "若一名召喚物以此方式被擊殺，則觸發喚醒軀殼",
    "explicit.stat_2069915863": "伏擊技能增加#%暴擊率",
    "explicit.stat_3031500682": "當你使用藥劑時觸發噴泉技能",
    "explicit.stat_889764165": "致命一擊時會偷取等同於#%敵人失血量的生命",
    "explicit.stat_4193188499": "消耗狂怒球使你的技能獲得的增益有#%機率加倍",
    "explicit.stat_2375316951": "增加#%暴擊率",
    "explicit.stat_3342989455": "承受的#%擊中物理傷害視為火焰傷害",
    "explicit.stat_2886964002": "#%更多法術傷害",
    "explicit.stat_3194290915": "你所施加的凋零同時會增加承受的火焰擊中傷害",
    "explicit.stat_4085211790": "#幽影上限",
    "explicit.stat_3239849486": "增加#%衝刺時的格擋機率",
    "explicit.stat_1702986429": "當你擊殺一名敵人時生成#榮耀",
    "explicit.stat_3659499601": "增加#%施加的腐蝕",
    "explicit.stat_202130147": "#%滿溢機率創造一個額外裂縫",
    "explicit.stat_1228682002": "當你獲得一顆耐力球時，有#%機率獲得一顆額外的耐力球",
    "explicit.stat_1555892157": "可以被元素地面強化的疾風技能有#%機率\n視為受到點燃地面強化",
    "explicit.stat_2949855061": "當你的戰吼視為擁有至少#強度時，獲得紅刃殘惡，持續#秒",
    "explicit.stat_2280697754": "對敵人消耗印記時，施加#層暴擊弱點",
    "explicit.stat_2239359438": "起手打擊會沉重暈眩目標",
    "explicit.stat_876831634": "無法被冰凍",
    "explicit.stat_586295982": "#%更多法術傷害",
    "explicit.stat_1993713050": "對被擊殺敵人2公尺內的敵人造成等同於溢出傷害#%的傷害",
    "explicit.stat_3571024603": "暴擊時穿刺",
    "explicit.stat_1589610893": "當你以暴擊擊殺一名敵人時，恢復#魔力",
    "explicit.stat_973826230": "擊中會使滿血的敵人目眩",
    "explicit.stat_2288454660": "潛行時增加#%移動速度",
    "explicit.stat_3041288981": "當你格擋時，你恢復#%最大魔力",
    "explicit.stat_1811098987": "在副手時，無畏突刺在擊中時會施加受招架\n在主手時，擊中不會移除受招架減益效果\n在主手時，所有擊中皆視為消耗受招架減益效果",
    "explicit.stat_400688688": "你每擁有10%最大魔力，即#%格擋率",
    "explicit.stat_1513447578": "貧血狀態時增加#%傷害",
    "explicit.stat_2808883319": "若你在過去#秒內達到貧血狀態，你視為處於貧血狀態",
    "explicit.stat_3559798747": "會躍至空中的技能會於落地時賦予你靈敏",
    "explicit.stat_990861711": "每一盛怒同時會賦予#每秒生命回復",
    "explicit.stat_4185805262": "花費200魔力後，你的下一個植物技能會過度生長",
    "explicit.stat_1854619184": "你近期內每施加一個點燃，你所施加的點燃\n造成傷害的速度便加快 #%，最多加快 200%",
    "explicit.stat_300027826": "衝刺時無法被沉重暈眩",
    "explicit.stat_3417757416": "增加#%投擲陷阱的 冷卻時間恢復率",
    "explicit.stat_3712175671": "受到野豬之魂附身",
    "explicit.stat_1876670776": "沙盤增加#%範圍效果",
    "explicit.stat_3459470913": "危險有#%滿溢機率再次武裝",
    "explicit.stat_1356652854": "會創造鐘的打擊技能會被先祖強化",
    "explicit.stat_175767143": "每4秒，根據每#每秒回復的生命恢復4生命",
    "explicit.stat_3983164891": "你無法被施加易燃",
    "explicit.stat_3445551832": "當你使用一個魔力藥劑時獲得秘能波動",
    "explicit.stat_2244366478": "判定穿刺幅度時會將冰冷傷害視同為物理",
    "explicit.stat_3563595647": "不死召喚物每失去5%最大生命，即造成#%更多傷害",
    "explicit.stat_2380815789": "以此武器所造成的擊中會穿刺冰凍敵人",
    "explicit.stat_183811881": "#暈眩和異常狀態門檻",
    "explicit.stat_2401517567": "增加#%幽影持續時間",
    "explicit.stat_3013194536": "衝刺時閃避值會加倍",
    "explicit.stat_3686924792": "每5秒，於以下兩者切換：\n增加#%護甲\n增加#%閃避值",
    "explicit.stat_2745872050": "增加#%沙盤的移動距離",
    "explicit.stat_2941585404": "增加#%陷阱傷害",
    "explicit.stat_3896179999": "#%更多作用於敵人的冰凍持續時間",
    "explicit.stat_4029077262": "起手打擊目標時造成冰凍",
    "explicit.stat_2158964500": "#%滿溢機率穿刺可以被額外抽取一次",
    "explicit.stat_3725547027": "增加#%幽影最大生命",
    "explicit.stat_1687516250": "不死召喚物無法被擊殺",
    "explicit.stat_2544310707": "以擊中使敵人流血時，有#%機率擊退敵人",
    "explicit.stat_3586984690": "增加#%匕首傷害",
    "explicit.stat_3000747923": "以此武器造成的擊中不會被記入鐘被摧毀所需的擊中次數",
    "explicit.stat_3379340589": "#你可以在目標身上施加的最大穿刺數量",
    "explicit.stat_3268291281": "你所創造的鐘免疫元素異常狀態",
    "explicit.stat_1270348759": "消耗屍體時獲得#魔力藥劑充能",
    "explicit.stat_1499447468": "每#秒消耗你存在範圍的一具屍體",
    "explicit.stat_1752964332": "消耗屍體時有#%機率獲得一顆狂怒球",
    "explicit.stat_2143941402": "消耗屍體時獲得#生命藥劑充能",
    "explicit.stat_2314406354": "所有由召喚物造成的傷害都會貢獻至冰凍累積",
    "explicit.stat_2468063514": "當你的召喚物復甦時，獲得不潔之力，持續#秒",
    "explicit.stat_2689440364": "當你的召喚物復甦時獲得不潔之力，持續#秒",
    "explicit.stat_3231324164": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的暈眩門檻",
    "explicit.stat_859094198": "增加#%穿刺幅度",
    "explicit.stat_1350284505": "你施放的法術會從附近一個召喚物身上移除\n等同於你最大生命 #% 的生命，使該法術造成 #% 更多傷害",
    "explicit.stat_153446468": "施放掩體爆彈時-#秒復甦召喚物的倒數",
    "explicit.stat_1188823771": "每一護符#最大生命",
    "explicit.stat_83050999": "增加#%劍的傷害",
    "explicit.stat_1527117256": "對被點燃敵人偷取#%物理攻擊傷害為生命",
    "explicit.stat_2725099819": "滿魔力時增加#%技能速度",
    "explicit.stat_1010044143": "#陷阱上限",
    "explicit.stat_964605491": "格擋時施加等同於你#%最大生命的腐化之血",
    "explicit.stat_4015291326": "可爆發的法術有#%機率迴響",
    "explicit.stat_1908417550": "當你擁有耐力球時，偏斜所有你承受的擊中",
    "explicit.stat_2819922232": "#%更多法術火焰傷害",
    "explicit.stat_502237650": "當你承受一次偏斜的擊中時，失去#個耐力球",
    "explicit.stat_1390227996": "你沙盤的擊中會施加#疾風刀刃",
    "explicit.stat_1549929584": "會施加疾風刀刃的擊中會為傳奇目標施加#把疾風刀刃",
    "explicit.stat_3427544844": "當你擁有魔法護盾時，避免來自承受偏斜擊中的#%傷害",
    "explicit.stat_2127869466": "當你釘身一名目標時觸發永恆尖嘯",
    "explicit.stat_485544159": "被你釘身的敵人會被平靜",
    "explicit.stat_2781016368": "擊殺的稀有或傳奇敵人每1強度獲得#死神之觸",
    "explicit.stat_453218056": "你近期每以擊中移除10腐化之血，即每秒回復#生命",
    "explicit.stat_969736502": "來自匕首技能的投射物可以從任意數量的流血目標連鎖",
    "explicit.stat_1207517985": "當你偏斜一次擊中使用一個隨機護符",
    "explicit.stat_2736592050": "增加#%生命和魔力回復率",
    "explicit.stat_3849554033": "滅世之語",
    "explicit.stat_1024202721": "使用戰吼時失去所有盛怒，每失去 # 點盛怒便額外賦能 1 次攻擊",
    "explicit.stat_3265772980": "偷取恢復量會基於你的火焰和物理傷害",
    "explicit.stat_3004635554": "蠻野",
    "explicit.stat_1742371845": "殭屍復甦不會消耗屍體或暴擊球",
    "explicit.stat_2111569791": "殭屍復甦擁有無限的持續時間",
    "explicit.stat_2353271269": "當你復甦一名殭屍時，承受等同於你#%最大生命和最大能量護盾的物理傷害",
    "explicit.stat_3973628518": "殭屍復甦總是會被強化",
    "explicit.stat_2519878906": "增加#%危險暴擊率",
    "explicit.stat_3434405819": "絕對暴擊",
    "explicit.stat_69016033": "增加#%危險暴擊傷害加成",
    "explicit.stat_931878318": "每一不死召喚物#%格擋機率",
    "explicit.stat_93265040": "範圍內核心天賦也會賦予 增加#%投擲陷阱的 冷卻時間恢復率",
    "explicit.stat_1745542449": "增加#%在型態之間變形所獲得的加成",
    "explicit.stat_1885303552": "以此武器造成的投射物攻擊會推進冥使和弦",
    "explicit.stat_2940260479": "你自身使用的重擊技能會造成額外一次餘震",
    "explicit.stat_207478342": "當你於滿盛怒時戰吼時，會於4秒內根據每1最大盛怒恢復#%最大生命",
    "explicit.stat_4042144317": "範圍內小型天賦也會賦予 增加#%幽影持續時間",
    "explicit.stat_836472423": "範圍內小型天賦也會賦予 增加#%陷阱傷害",
    "explicit.stat_316295639": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的異常狀態門檻",
    "explicit.stat_672677301": "圖騰獲得等同於其#%最大生命的火焰荊棘傷害",
    "explicit.stat_1538237135": "沒有精魂",
    "explicit.stat_1264234372": "增加#%對遭沉重暈眩的敵人的傷害",
    "explicit.stat_2839577586": "擊中有#%機率無視敵人的物理傷害減免",
    "explicit.stat_3919642001": "投射物有#%額外機率連鎖",
    "explicit.stat_4097623660": "投射物對最初3.5公尺內目標造成0%更多擊中傷害，隨飛行距離增加，在7公尺後為#%",
    "explicit.stat_785351631": "#%更少中毒持續時間",
    "explicit.stat_939568070": "你擊殺的受詛咒敵人有#%機率爆炸，造成等同於其最大生命四分之一的混沌傷害",
    "explicit.stat_2601181360": "從準備姿態下使用技能後獲得沙埋",
    "explicit.forgemarked|18": "升階熔爐標記 (護甲)",
    "explicit.stat_177874018": "無視主手武器的裝備力量需求",
    "explicit.stat_4174155542": "盟群領袖",
    "explicit.stat_113503923": "增加#%近戰技能的引爆時間",
    "explicit.stat_3375859421": "承受#%的擊中閃電傷害視為火焰傷害",
    "explicit.stat_2287006936": "重擊技能的餘震有#%機率創造碎裂地面",
    "explicit.forgemarked|17": "升階熔爐標記 (武器)",
    "explicit.stat_2916861134": "當你獲得一顆狂怒球時，有#%機率獲得一顆額外的狂怒球",
    "explicit.stat_3645995347": "擊殺時有#%機率威嚇處於你存在範圍中的敵人",
    "explicit.stat_1909899819": "#%的閃避值同時會賦予混沌傷害減免",
    "explicit.stat_3220658658": "若你近期使用過生命藥劑，\n需求榮耀的技能會每秒生成#榮耀",
    "explicit.stat_3342433734": "若你擁有至少200力量，任意生命藥劑效果結束時獲得#盛怒",
    "explicit.stat_1948890843": "你視為貧血",
    "explicit.stat_2177148618": "你受到絕望詛咒",
    "explicit.stat_4236459278": "你所使用的重擊技能增加#%餘震範圍效果",
    "explicit.stat_3986672321": "當你沉重暈眩稀有和傳奇敵人時，觸發錨落技能",
    "explicit.stat_1524607418": "額外鮮血",
    "explicit.stat_3679978192": "被你詛咒的目標增加#%生命回復率",
    "explicit.stat_755071031": "攻擊獲得等同於#%其生命消耗的附加物理傷害",
    "explicit.stat_1545988421": "#%更多法術冰冷傷害",
    "explicit.stat_3867813601": "會於擊中一名流血和冰凍的目標時觸發血月結晶",
    "explicit.stat_4290456298": "技能上限+#",
    "explicit.stat_458230294": "以法術暴擊時有#%機率施加流血",
    "explicit.stat_727004782": "冰冷傷害同時會貢獻至流血幅度",
    "explicit.stat_77150784": "使你冰凍目標身上的流血加劇",
    "explicit.stat_1888494262": "擊中造成的冰冷傷害也會貢獻至易燃和點燃幅度",
    "explicit.stat_992803088": "你存在範圍內的敵人混沌抗性為0",
    "explicit.stat_1181142821": "你承受的擊中會破壞等同於#%物理傷害的護甲",
    "explicit.stat_1240366329": "獲得等同於#%失去護甲的偏斜值",
    "explicit.stat_1428343098": "獲得等同於已裝備身體護甲的物品能量護盾#%的額外最大生命",
    "explicit.stat_3708215182": "當你的護甲被完全破壞時擁有神聖打擊",
    "explicit.stat_3845528966": "造成擊中時破壞你自身的護甲，效果等同於#%物理傷害",
    "explicit.stat_997712883": "增加#%觸電累積",
    "explicit.stat_1893592604": "每一玩家等級，以此武器造成的擊中即擁有#至#附加冰冷傷害",
    "explicit.stat_2578739902": "生命偷取的恢復同時會基於你的冰冷和物理傷害",
    "explicit.stat_4154621190": "以此武器對冰凍目標造成的擊中會穿透#%冰冷抗性",
    "explicit.stat_433306972": "擊退帶有護甲被完全破壞的敵人時\n會施加破碎護甲",
    "explicit.stat_265561984": "處於你存在範圍中的敵人視為擁有兩倍強度",
    "explicit.stat_3867758038": "你貧能量護盾狀態時擁有#%更多能量護盾充能率",
    "explicit.stat_3985867204": "增加#%釘身持續時間",
    "explicit.stat_915546383": "獲得等同於#%物理傷害的隨機元素額外傷害",
    "explicit.stat_130984807": "每一適應賦予#%更少相應元素傷害類型的承受傷害",
    "explicit.stat_1435748744": "增加#%詛咒技能的技能效果持續時間",
    "explicit.stat_1875900720": "增加#%觸電持續時間",
    "explicit.stat_2004772241": "增加#%施加的暴擊弱點幅度",
    "explicit.stat_2459521163": "賦能攻擊的擊中會穿刺",
    "explicit.stat_2530234429": "伏擊擊中為腐化",
    "explicit.stat_3117350999": "引導施放時增加#%傷害",
    "explicit.stat_3559405923": "來自藥劑#%的魔力恢復同時套用至生命",
    "explicit.stat_356428267": "根據承受的每一擊中適應最高的元素傷害種類",
    "explicit.stat_3846708615": "獲得等同於#%閃避值的額外異常狀態門檻",
    "explicit.stat_49738426": "裝備中每擁有一個魔偶，即增加#%保留效用",
    "explicit.stat_1559012627": "來自藥劑#%的生命恢復同時套用至魔力",
    "explicit.stat_543290148": "當你生成痕跡時有#%機率會使其\n改為暴擊球痕跡",
    "explicit.stat_890105549": "#閃電技能上限",
    "explicit.stat_218095694": "增加#%幽影所造成的傷害",
    "explicit.stat_221714616": "你在過去 8 秒內每消耗一名敵人的冰凍一次，即增加#%其承受的冰冷傷害",
    "explicit.stat_3148791135": "當你進入潛行時，消耗所有暴擊球以獲得等量的死神之觸",
    "explicit.stat_3560171665": "混沌化身",
    "explicit.stat_4253949808": "增加#%以此武器施加的點燃幅度",
    "explicit.stat_2759547262": "每有5%偏斜該擊中的機率，#%護甲同時會套用至元素傷害",
    "explicit.stat_3140122343": "當你承受擊中傷害時，失去#德瑞索之舞",
    "explicit.stat_985081054": "當你消耗一顆狂怒球時，獲得#德瑞索之舞",
    "explicit.stat_1156833964": "受招架減益會額外#秒持續時間",
    "explicit.stat_1799386149": "投射物對最初3.5公尺內目標造成#%更多擊中傷害，隨飛行距離減少，在7公尺後為0%",
    "explicit.stat_2037855018": "增加#%空手攻擊傷害",
    "explicit.stat_4231559485": "基礎能量護盾回復延遲-#秒",
    "explicit.stat_1572579203": "處於最大獻祭之火層數時，每#秒獲得1顆狂怒球",
    "explicit.stat_157422034": "以此武器造成的擊中總是會點燃滿血的目標",
    "explicit.stat_3197803470": "每層獻祭之火會獲得等同於#%傷害的額外火焰傷害",
    "explicit.stat_1417549986": "範圍內小型天賦也會賦予 增加#%劍的傷害",
    "explicit.stat_283649372": "不能被冰緩",
    "explicit.stat_3578019404": "感電中的敵人有#%機率產生感電地面",
    "explicit.stat_1903717236": "被你阻礙的敵人會目眩",
    "explicit.stat_519646095": "增加#%圖騰使用技能的魔力消耗效用",
    "explicit.stat_2087242495": "範圍內核心天賦也會賦予 沙盤增加#%範圍效果",
    "explicit.stat_2443492284": "加快#%你造成的點燃造成傷害的速度",
    "explicit.stat_2473123772": "使點燃更快造成傷害的詞綴同時會影響其擴散的速度",
    "explicit.stat_2619717864": "由此武器施加的點燃會擴散至在2 公尺內停留\n0.5 秒的其他敵人",
    "explicit.stat_346029096": "火之化身",
    "explicit.stat_1202697865": "範圍內小型天賦也會賦予 增加#%伏擊技能的傷害",
    "explicit.forgemarked|1": "熔爐標記 (武器)",
    "explicit.stat_2166516938": "你擁有處刑者",
    "explicit.stat_3868419741": "你存在範圍內的友方獲得等同於\n你主手武器傷害#%的附加攻擊傷害",
    "explicit.stat_934192761": "獲得等同於#%已格擋傷害的守護，持續4秒",
    "explicit.stat_22175330": "暴擊會破壞#護甲",
    "explicit.stat_2472650718": "裝備中每擁有一個魔偶，即增加#%盟友造成的傷害",
    "explicit.stat_62819277": "被你完全破壞護甲的敵人視為滿血",
    "explicit.stat_1189760108": "承受#%的擊中冰冷傷害視為火焰傷害",
    "explicit.forgemarked|7": "熔爐標記 (飾品)",
    "explicit.stat_1365966703": "伏擊技能增加#%禁錮累積",
    "explicit.stat_151300265": "弓攻擊會獻祭一名隨機的復甦召喚物以發射#枚額外箭矢",
    "explicit.stat_2070767599": "獻祭了一名召喚物的弓攻擊會施加釘身",
    "explicit.stat_696675164": "獻祭了一名召喚物的弓攻擊會獲得等同於#%傷害的額外物理傷害",
    "explicit.stat_1015911408": "原先不會消耗耐力球的傷害性攻擊若允許，則會消耗1顆耐力球以獲得等同於#%傷害的混沌傷害",
    "explicit.stat_4149302743": "鬥旗每秒獲得#榮耀",
    "explicit.stat_4128314868": "每#秒獲得1層利維坦鱗片",
    "explicit.stat_59125586": "每消耗一顆耐力球，獲得#層利維坦鱗片",
    "explicit.stat_821104260": "你沒有閃電抗性",
    "explicit.stat_2069349537": "魔力暴風賦予的加成同時會套用至攻擊",
    "explicit.stat_3597004637": "魔幻賦予的加成同時會套用至攻擊",
    "explicit.stat_3809218322": "魔力偷取恢復同時會基於閃電和物理傷害",
    "explicit.stat_1943936136": "增加#%每個連接的綠色輔助寶石使技能技能速度",
    "explicit.stat_1614925008": "增加#%施加於被招架目標的冰凍累積",
    "explicit.stat_3248534916": "被先祖強化的攻擊增加#%傷害",
    "explicit.stat_2952321065": "範圍內小型天賦也會賦予 增加#%幽影最大生命",
    "explicit.stat_3255641592": "被你沉重暈眩的敵人會被永久壓碎",
    "explicit.stat_3353271318": "#%更多法術物理傷害",
    "explicit.stat_4227400694": "引導期間無法被輕微暈眩",
    "explicit.stat_2091914619": "當你脫離潛行時使你存在範圍內的敵人驚嚇",
    "explicit.stat_2337511657": "當你的印記啟動時觸發終章謝幕",
    "explicit.stat_3544019921": "若你近期脫離了潛行狀態，你偏斜擊中的機率很幸運",
    "explicit.stat_4088220207": "處於靜止狀態時，每#秒獲得1層猛碎壓迫，最多15層",
    "explicit.stat_4212255859": "不能被擊退",
    "explicit.stat_544018851": "移動時每#秒消耗1層猛碎壓迫以觸發山巔甦醒",
    "explicit.stat_998711981": "符文湧動",
    "explicit.stat_2439995214": "裂縫會額外分支一次",
    "explicit.stat_2550130596": "暴擊無視敵方怪物的非負值元素抗性",
    "explicit.stat_2679696726": "對冰凍目標獲得等同於#%傷害的額外冰冷傷害",
    "explicit.stat_881917501": "你擊中擊殺流血的敵人會粉碎",
    "explicit.forgemarked|16": "升階熔爐標記",
    "explicit.stat_3011624672": "施加受招架時造成等同於#%目標腐化之血的物理傷害",
    "explicit.stat_446715255": "你每擁有10失血，會消耗血浸的攻擊\n即造成#至#附加物理傷害",
    "explicit.stat_3895681968": "當你使用攻擊時，承受等同於你最大生命 #% 的物理傷害\n以此方式承受的物理傷害會造成失血",
    "explicit.stat_2366265328": "你被血浸",
    "explicit.stat_3897831687": "#%的護甲值也會套用至火焰傷害",
    "implicit.stat_2041668411": "物理傷害造成釘身",
    "implicit.stat_1544773869": "增加#%擲彈技能冷卻時間恢復率",
    "implicit.stat_3182919012": "可重複攻擊有#%機率額外重複一次",
    "implicit.stat_3421276212": "擊中有#% 機率刷新流血持續時間",
    "implicit.stat_3695891184": "每個被擊殺的敵人，獲得#生命",
    "implicit.stat_1004011302": "增加#%冷卻時間恢復率",
    "implicit.stat_962347445": "#最大插槽",
    "implicit.stat_1847989409": "被一名敵人擊中時生成#榮耀",
    "implicit.stat_4097212302": "#最大元素灌注數量",
    "implicit.stat_1058934731": "暫時召喚物技能具有 # 召出召喚物上限",
    "implicit.stat_2163604775": "威嚇擊中你的敵人",
    "implicit.stat_3587689189": "物理擊中傷害很幸運",
    "implicit.stat_2439995214": "裂縫會額外分支一次",
    "implicit.stat_3776010149": "滿飾",
    "implicit.stat_1978912280": "以此武器施加的穿刺為觸電穿刺",
    "implicit.stat_3314057862": "你施加的點燃會擴散至在 1.5 公尺\n內停留 0.5 秒的其他敵人",
    "implicit.stat_55876295": "以#%物理傷害偷取生命",
    "implicit.stat_30642521": "你可以施加#個額外的詛咒",
    "implicit.stat_850366087": "弩箭會額外穿透#名目標",
    "implicit.stat_374638744": "以此武器造成的穿刺擊中會#穿刺次數",
    "implicit.stat_586872261": "#%更多點燃持續時間",
    "implicit.stat_2674287432": "被敵人擊中時獲得#層清算",
    "implicit.stat_1946176676": "重擊技能有#%機率創造碎裂地面",
    "implicit.stat_3461972910": "擊中時誘捕目標",
    "implicit.stat_1000739259": "不會被輕微暈眩",
    "implicit.stat_1953405407": "#最大黑暗",
    "implicit.stat_3950762415": "你的打擊每#秒會被吸血強化一次",
    "implicit.stat_2794334449": "賦能重擊有#%滿溢機率造成餘震",
    "implicit.stat_1870821854": "獲得等同於你的智慧的命中值",
    "implicit.stat_2523260499": "#% chance to double Projectiles of Merging Skills",
    "implicit.stat_1755296234": "目標可同時受到你的#個中毒影響",
    "implicit.stat_1311723478": "無視穿著護甲所帶來的護甲移動懲罰",
    "implicit.stat_1811733220": "以此武器造成的伏擊擊中有+#%機率會施加流血",
    "implicit.stat_1353356489": "伏擊打擊會受到月影強化",
    "implicit.stat_1415421363": "賦予處於你存在範圍中的友方此物品#%的護甲值",
    "implicit.stat_1197524343": "埋藏之刃會受到先祖強化",
    "implicit.stat_349309988": "雨技能會額外發射一個投射物",
    "implicit.stat_435806025": "以此武器造成的伏擊擊中會視為腐化",
    "implicit.stat_1453687670": "+#印記技能上限",
    "implicit.stat_1725749947": "擊中時獲得#層盛怒",
    "implicit.stat_2880620593": "最終打擊可以被連續施展兩次",
    "implicit.stat_3645995347": "擊殺時有#%機率威嚇處於你存在範圍中的敵人",
    "implicit.stat_4001105802": "投擲陷阱的技能+#冷卻使用次數",
    "implicit.stat_1823942939": "#個砲塔圖騰上限",
    "implicit.stat_889764165": "致命一擊時會偷取等同於#%敵人失血量的生命",
    "implicit.stat_2995685461": "擊中時有#%機率破碎完全破壞的護甲",
    "implicit.stat_3397399321": "每1盛怒獲得#至#附加混沌傷害",
    "implicit.stat_515817883": "打擊會受到先祖強化，每 # 秒最多一次",
    "implicit.stat_2729804981": "鬥旗技能增加#%光環幅度",
    "implicit.stat_1010044143": "#陷阱上限",
    "implicit.stat_289086688": "擊中時破壞#護甲",
    "implicit.stat_3480095574": "增加#%對你生效的護符效果",
    "implicit.stat_2177210146": "撲殺傳奇敵人",
    "implicit.stat_2427429583": "受招架持續額外#秒",
    "implicit.stat_138409382": "陷阱有#%滿溢機率會於觸發後再次武裝",
    "implicit.stat_3868391335": "以此武器造成的伏擊擊中傷害很幸運",
    "implicit.stat_530097047": "增加#%你在準備時所使用技能的範圍效果",
    "implicit.stat_712554801": "增加#%你的印記技能效果",
    "implicit.stat_1510714129": "攻擊擊中時有#%機率造成癱瘓",
    "implicit.stat_1702986429": "當你擊殺一名敵人時生成#榮耀",
    "implicit.stat_3596849253": "準備姿態擁有#%更多移動速度懲罰",
    "implicit.stat_1531223780": "範圍內的敵人每有5強度，戰吼即賦予#盛怒",
    "implicit.stat_518587835": "在消耗#連擊後獲得1層流順之風",
    "implicit.stat_2487305362": "增加#%你所施加之中毒的幅度",
    "implicit.stat_4264461288": "當你戰吼時技能會生成#榮耀",
    "implicit.stat_824444452": "致命一擊時淨化",
    "implicit.stat_2115536152": "增加#%卸防姿態幅度",
    "implicit.stat_3394747091": "陷阱再次武裝時間為#秒",
    "implicit.stat_1964837119": "以此武器造成的伏擊擊中會破壞#護甲",
    "implicit.stat_1416406066": "增加#%精魂",
    "implicit.stat_2415342869": "你的打擊每#秒會受到聖焰強化",
    "implicit.stat_1546604934": "獲得等同於#%閃避值的額外護甲值",
    "implicit.stat_815981827": "瞄準射擊",
    "implicit.stat_1133045724": "免疫流血",
    "implicit.stat_4196525409": "號召#%武器傷害",
    "implicit.stat_3191479793": "增加#%奉獻效果",
    "implicit.stat_1540359657": "擊中時額外抽取一層穿刺",
    "implicit.stat_1799735797": "你所施加的冰凍可以於移除之前被消耗#次",
    "implicit.stat_625824234": "弓雨技能發射的投射物數量增加#%",
    "implicit.stat_1156833964": "受招架減益會額外#秒持續時間",
    "implicit.stat_116621037": "免疫詛咒",
    "implicit.stat_3863309166": "當你進入潛行時獲得#層流順之風",
    "implicit.stat_3033371881": "獲得等同#%閃避值的偏斜值",
    "fractured.stat_2886964002": "#%更多法術傷害",
    "fractured.stat_239953100": "全部陷阱技能寶石的等級#",
    "fractured.stat_2375316951": "增加#%暴擊率",
    "crafted.stat_2375316951": "增加#%暴擊率",
    "crafted.stat_3217704906": "#%更多法術傷害",
    "crafted.stat_2886964002": "#%更多法術傷害",
    "crafted.stat_586295982": "#%更多法術傷害",
    "enchant.stat_2954116742|25823": "配置隆格庫萊的優雅",
    "rune.stat_3177172878": "鑲嵌在此物品中的其他魔偶會獲得其命定詞綴的加成",
    "rune.stat_4185805262": "花費200魔力後，你的下一個植物技能會過度生長",
    "rune.stat_183811881": "#暈眩和異常狀態門檻",
    "desecrated.stat_316295639": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的異常狀態門檻",
    "desecrated.stat_2830644599": "增加#%撲殺門檻",
    "desecrated.stat_3248607513": "增加等同於你#%最大能量護盾的異常狀態門檻",
    "desecrated.stat_239953100": "全部陷阱技能寶石的等級#",
    "desecrated.stat_2375316951": "增加#%暴擊率",
    "desecrated.stat_1365966703": "伏擊技能增加#%禁錮累積",
    "desecrated.stat_3231324164": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的暈眩門檻",
    "desecrated.stat_3102607795": "增加等同於你#%最大能量護盾的暈眩門檻",
    "desecrated.stat_2886964002": "#%更多法術傷害",
    "skill.trap_lightning_beam": "賦予技能: 等級 # 導雷",
    "skill.flame_effigy": "賦予技能: 等級 # 燃燒密偶",
    "skill.release_toxins": "賦予技能: 等級 # 毒素釋放",
    "skill.blessing_of_lunaris": "賦予技能: 等級 # 月影祝福",
    "skill.eternal_screams": "賦予技能: 等級 # 永恆尖嘯",
    "skill.stone_ward": "賦予技能: 等級 # 堅石守護",
    "skill.sand_blink": "賦予技能: 等級 # 沙影之瞬",
    "skill.dancing_mirages": "賦予技能: 等級 # 舞砂影",
    "skill.raise_husk": "賦予技能: 等級 # 喚醒軀殼",
    "skill.infernal_step": "賦予技能: 等級 # 煉獄步伐",
    "skill.fungal_terrain": "賦予技能: 等級 # 真菌領域",
    "skill.curtain_call": "賦予技能: 等級 # 終章謝幕",
    "skill.bear_maul": "賦予技能: 等級 # 爪擊",
    "skill.arctic_cyclone": "賦予技能: 等級 # 極地冰旋",
    "skill.geyser": "賦予技能: 等級 # 寒澈噴泉",
    "skill.poison_coating": "賦予技能: 等級 # DNT Poison Coating",
    "skill.warmth": "賦予技能: 等級 # 溫暖",
    "skill.arohongui_blood_moon": "賦予技能: 等級 # 艾蘿紅薇的血月",
    "skill.byrnabas_tornado_lightning": "賦予技能: 等級 # 風暴施法",
    "skill.triggered_blood_moon_crystal": "賦予技能: 等級 # 血月結晶",
    "skill.frostflame_reservation": "賦予技能: 等級 # 冰炎",
    "skill.bonespear_field": "賦予技能: 等級 # 骨矛陣",
    "skill.shadowstep": "賦予技能: 等級 # 潛影步伐",
    "skill.blazing_vortex": "賦予技能: 等級 # 燃焰漩渦",
    "skill.mana_tempest": "賦予技能: 等級 # 魔力暴風",
    "skill.serpent_bearer": "賦予技能: 等級 # 懷蛇之難",
    "skill.candlemakers_incinerate_player": "賦予技能: 等級 # 製燭者的焚炎",
    "skill.guillotine_drop": "賦予技能: 等級 # 斷頭台",
    "skill.tear_through_reality": "賦予技能: 等級 # 撕裂現實",
    "skill.shard_of_winter": "賦予技能: 等級 # 凜冬裂片",
    "skill.blood_sacrifice": "賦予技能: 等級 # 鮮血獻祭",
    "skill.bastion_of_light": "賦予技能: 等級 # 光輝壁壘",
    "skill.byrnabas_tornado_cold": "賦予技能: 等級 # 風暴施法",
    "skill.soulrend": "賦予技能: 等級 # 靈體撕裂",
    "skill.idle_hands": "賦予技能: 等級 # 兩手空空",
    "skill.self_sacrifice": "賦予技能: 等級 # 自我獻祭",
    "skill.bunkerbuster": "賦予技能: 等級 # 掩體爆彈",
    "skill.anchor_drop": "賦予技能: 等級 # 錨落",
    "skill.arctic_tomb": "賦予技能: 等級 # 極寒墓守",
    "skill.chayulas_grasp": "賦予技能: 等級 # 夏烏拉之握",
    "skill.triggered_mountains_wake": "賦予技能: 等級 # 山嶺復甦",
    "skill.werewolf_pack": "賦予技能: 等級 # 狼人群",
    "skill.sirens_scales": "賦予技能: 等級 # 海妖之鱗",
    "skill.power_leylines": "賦予技能: 等級 # 注能靈脈",
    "skill.transience": "賦予技能: 等級 # 瞬息",
    "skill.flamewalker": "賦予技能: 等級 # 火焰行者",
    "skill.fangs_of_agnar": "賦予技能: 等級 # 艾格納之牙",
    "skill.shadow_illusion": "賦予技能: 等級 # 暗影幻象",
    "skill.siege_of_sands": "賦予技能: 等級 # 群沙狂襲",
    "skill.tasalios_charge": "賦予技能: 等級 # 塔薩里奧的衝鋒",
    "skill.crushing_earth": "賦予技能: 等級 # 破碎大地",
    "skill.beetle_swarm": "賦予技能: 等級 # 甲蟲潮群",
    "skill.empowered_medallion": "賦予技能: 等級 # 強化聖徽",
    "skill.radiance": "賦予技能: 等級 # 輝耀",
    "skill.oaksworn_flame": "賦予技能: 等級 # 橡木炎道",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.62 變體詞綴安全鏡像（14 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_1381474422": "增加#%你所施加之傷害型異常狀態的幅度",
    "fractured.stat_3954735777": "攻擊有#%機率在擊中時造成中毒",
    "fractured.stat_1434716233": "戰吼強化額外1次攻擊",
    "fractured.stat_2590797182": "增加#%在移動時使用技能的移動速度懲罰",
    "fractured.stat_1228337241": "獲得等同於最大生命#%的額外最大能量護盾",
    "fractured.stat_1658498488": "無法對你造成腐化之血",
    "fractured.stat_2910761524": "法術技能有#%機率發射額外2個投射物",
    "crafted.stat_1060572482": "增加#%範圍內小型天賦的效果",
    "crafted.stat_2359002191": "範圍內核心天賦也會賦予 增加#%暴擊傷害加成",
    "desecrated.stat_909236563": "增加#%被包圍的範圍效果",
    "desecrated.stat_2879725899": "被包圍時，增加#%攻擊傷害",
    "desecrated.stat_3537994888": "當你獲得一顆暴擊球時，有#%機率獲得一顆額外的暴擊球",
    "desecrated.stat_731781020": "藥劑每秒獲得#充能",
    "desecrated.stat_2045949233": "你自身使用的重擊技能有#%機率造成額外一次餘震",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.63 詞綴自動同步（165 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2446730294": "你每有一個已召喚的拿馬乎之魂，即增加#%作用於你技能的先祖強化效果",
    "explicit.stat_3626423489": "#%更多生命回復率",
    "explicit.stat_3403461239": "更多鮮血",
    "explicit.stat_70236565": "每點盛怒也會使你增加#%承受物理傷害",
    "explicit.stat_4025030804": "你每擁有一道幽影，即增加#%你施加的中毒幅度",
    "explicit.stat_468239242": "你存在範圍內的敵人擁有等同於其#%物理傷害的額外火焰傷害",
    "explicit.stat_2568794419": "衝刺期間每#秒獲得一顆暴擊球",
    "explicit.stat_964903593": "來自已裝備的身體護甲有#%更多護甲值",
    "explicit.stat_2850904452": "你所創造的幽影會對3公尺內的敵人施加#暴擊弱點",
    "explicit.stat_493812998": "#全部具有智慧需求的技能等級",
    "explicit.stat_3129377932": "增加#%自已裝備戒指和項鍊獲得的加成",
    "explicit.stat_189682386": "以此武器所造成的擊中會穿透冰緩怪物無限的冰冷抗性",
    "explicit.stat_2339012908": "#全部具有力量需求的技能等級",
    "explicit.stat_1574714713": "當你格擋時，在4秒內恢復等同於#%護甲的能量護盾",
    "explicit.stat_993866933": "你不能增加掉落物品稀有度",
    "explicit.stat_3850797892|24": "賦予Moderate Sanguimancy Affinity",
    "explicit.stat_605045744": "#火焰技能上限",
    "explicit.stat_138409382": "陷阱有#%滿溢機率會於觸發後再次武裝",
    "explicit.stat_2694936384": "避免承受擊中傷害的#%生命損失，改為在4秒內逐漸被扣除",
    "explicit.stat_2733285506": "引導技能增加#%傷害",
    "explicit.stat_3850797892|18": "賦予Moderate Horde Affinity",
    "explicit.stat_1853099731": "法術的最大基礎暴擊機率為15%",
    "explicit.stat_1867001943|12": "賦予Lesser Menace Affinity",
    "explicit.stat_3614871769": "DNT-UNUSED Life Recovery from Flasks applies to Runic Ward instead during Effect",
    "explicit.stat_1867001943|13": "賦予Lesser Agility Affinity",
    "explicit.stat_555644318": "當效果結束時，失去等同於當前符文保護的#%，\n以獲得等同於該數值#%的守護，持續#秒",
    "explicit.stat_791835907": "#%法術暴擊率",
    "explicit.stat_1953229354": "#%更多點燃持續時間",
    "explicit.stat_3634268666": "若你所有的召喚物皆為盟友，則召喚物復活速度加快#%",
    "explicit.stat_187400278": "每個空的護符欄位#精魂",
    "explicit.forgemarked|4": "熔爐標記 (護甲)",
    "explicit.stat_610095670": "增加#%每個連接的藍色輔助寶石使技能暴擊率",
    "explicit.stat_1867001943|18": "賦予Lesser Wasting Affinity",
    "explicit.stat_3850797892|39": "賦予Moderate Vigour Affinity",
    "explicit.stat_2733471571": "閃避值的#%也會賦予元素傷害減免",
    "explicit.stat_3193713651": "每損失5%未保留生命，增加#%生命回復率",
    "explicit.stat_3882978883": "擊中冰凍敵人時視怪物元素抗性數值為顛倒",
    "explicit.stat_3322550838": "當你判定來自護甲的物理傷害減免時\n將你當前的能量護盾加入護甲值進行計算",
    "explicit.stat_2293903600": "#埋藏之刃的上限",
    "explicit.stat_451088309": "被釘身的敵人無法行動",
    "explicit.stat_3850797892|19": "賦予Moderate Bond Affinity",
    "explicit.stat_179271999": "增加#%引導技能的魔力消耗效用",
    "explicit.stat_1441232665": "範圍內小型天賦也會賦予 增加#%匕首傷害",
    "explicit.stat_3013347982": "以此武器造成的擊中會穿透感電怪物無限的閃電抗性",
    "explicit.stat_4122972282": "增加#%危險的禁錮累積",
    "explicit.stat_1857497347": "每8秒消耗所有暴擊球，以使所有魔力藥劑根據每一消耗的暴擊球獲得#藥劑充能",
    "explicit.stat_619764700": "當你施放法術時，將一個當前充能大於50%最大充能量的魔力藥劑充能設為50%\n該法術會根據每1以此方式移除的藥劑充能，而造成#%更多混沌持續傷害",
    "explicit.stat_1867001943|19": "賦予Lesser Bewitchment Affinity",
    "explicit.stat_1311723478": "無視穿著護甲所帶來的護甲移動懲罰",
    "explicit.stat_251272389": "拾取元素灌注時，有#%機率獲得另一個不同的元素灌注",
    "explicit.stat_817816863": "你的護甲無法被破壞",
    "explicit.stat_1465017524": "每5玩家等級，即增加#%經驗值獲取",
    "explicit.stat_3332968253": "根據你的護符獲得荒林強化",
    "explicit.stat_2762445213": "擊中傷害在扣除你的生命前，其#%傷害先從距離你最近的圖騰扣除生命",
    "explicit.stat_1672384027": "主要技能增加#%保留效用",
    "explicit.stat_266106022": "不能造成禁錮累積",
    "explicit.stat_3850797892|15": "賦予Moderate Osteomancy Affinity",
    "explicit.forgemarked|5": "高階熔爐標記 (護甲)",
    "explicit.stat_1669696904": "從準備姿態下使用的劍技能有#%機率會被迴響",
    "explicit.stat_2796170852": "旅行者",
    "explicit.stat_2473828449": "消耗生命的法術會造成#%更多法術傷害",
    "explicit.stat_3850797892|12": "賦予Moderate Lancing Affinity",
    "explicit.stat_331546874": "你舉盾期間格擋擊中時獲得護體",
    "explicit.stat_919602716": "#冰冷技能上限",
    "explicit.stat_1631992509": "當你處於由你親自使用的風暴技能中時，增加#%技能速度",
    "explicit.stat_3326644072": "範圍內核心天賦也會賦予 危險有#%滿溢機率再次武裝",
    "explicit.stat_782230869": "增加#%你所施加之非傷害型異常狀態的幅度",
    "explicit.stat_774600046": "每一靈魂增加#%生命回復率",
    "explicit.stat_1867001943|1": "賦予Lesser Molten Affinity",
    "explicit.stat_2658030522": "生命回復可以溢出最大生命",
    "explicit.stat_2880337602": "危險增加#%範圍效果",
    "explicit.stat_1921812304": "當你擁有一個靈魂時每秒失去#%最大生命",
    "explicit.stat_3848047105": "擊中的物理傷害也會貢獻至感電機率",
    "explicit.stat_4228756144": "#%物理傷害承受為混沌傷害",
    "explicit.stat_2996445420": "暴擊打擊具有撲殺",
    "explicit.stat_2504304878": "若你的存在範圍內至少有5把埋藏之刃，增加#%傷害",
    "explicit.stat_967627487": "增加#%持續傷害",
    "explicit.stat_3121643068": "範圍內核心天賦也會賦予 #%滿溢機率穿刺可以被額外抽取一次",
    "explicit.stat_1727490735": "#%更多法術火焰傷害",
    "explicit.stat_2869634113": "#%的非火焰傷害承受為火焰傷害",
    "explicit.stat_4223521575": "無法使用護符",
    "explicit.stat_787297801": "範圍內小型天賦也會賦予 增加#%碎片技能的傷害",
    "explicit.stat_4260011184": "範圍內核心天賦也會賦予 增加#%沙盤的移動距離",
    "explicit.stat_4122481434": "範圍內小型天賦也會賦予 增加#%穿刺幅度",
    "explicit.stat_888649875": "使用你的武器攻擊會附加等同於\n武器#%命中值的物理傷害",
    "explicit.stat_517280174": "擊殺一名稀有怪物時，一名隨機的已連結召喚物會獲得其詞綴，持續#秒",
    "explicit.stat_2079437353": "你在獲得火焰灌注後接下來的#次火焰法術會被先祖強化",
    "explicit.stat_4145229342": "範圍內核心天賦也會賦予 #%滿溢機率創造一個額外裂縫",
    "explicit.stat_3587689189": "物理擊中傷害很幸運",
    "explicit.stat_3491867636": "若你近期從準備姿態下使用過技能，增加#%傷害",
    "explicit.stat_2528874562": "增加#%召喚物造成的暈眩累積",
    "explicit.stat_4166288804": "召喚物死亡時爆炸，對2公尺內的敵人造成等同於\n其#%最大生命的物理傷害",
    "explicit.stat_228082522": "被避免的#%火焰傷害會補償為生命",
    "explicit.stat_1936645603": "獲得等同於#%物理傷害的額外火焰傷害",
    "explicit.stat_631174205": "幽影擁有無限的持續時間",
    "explicit.stat_4025171873": "當你沒有裝備頭盔時，幽影無法受到敵人的傷害",
    "explicit.stat_3947148752": "增加#%每個連接的紅色輔助寶石使技能傷害",
    "explicit.stat_904670092": "+#最大火焰灌注",
    "explicit.stat_276836516": "每秒增加#%暴擊率，至多#%。以此方式獲得的暴擊率會於造成暴擊時失去",
    "explicit.stat_1861029758": "每一盛怒同時會增加#%冰凍累積",
    "explicit.stat_2227042420": "擊中的物理傷害也會貢獻至冰緩幅度",
    "explicit.stat_3305101652": "會冰凍目標的擊中總是會施加流血",
    "explicit.stat_2604813697": "每1盛怒同時會賦予擊殺敵人時獲得#生命",
    "explicit.stat_1867001943|7": "賦予Lesser Vitae Affinity",
    "explicit.stat_3850797892|44": "賦予Moderate Flow Affinity",
    "explicit.stat_1867001943|5": "賦予Lesser Impact Affinity",
    "explicit.stat_2760493352": "每1盛怒同時會賦予近戰攻擊附加#至#物理傷害",
    "explicit.stat_219621047": "處於你的存在範圍中的敵人會被減緩#%",
    "explicit.stat_445314012": "被你致盲的目標無法施加傷害型異常狀態",
    "explicit.stat_2799651041": "加快#%你施加於被致盲目標上的點燃造成傷害的速度",
    "explicit.stat_2136270435": "裝備中每擁有一個符文，即#%全元素抗性",
    "explicit.stat_630587372": "衝刺期間每秒獲得#盛怒",
    "explicit.stat_1004313259": "你存在範圍內的友方 獲得等同於#%總裝備護甲物品的護甲\n你存在範圍內的友方 獲得等同於#%總裝備護甲物品的閃避",
    "fractured.stat_1631992509": "當你處於由你親自使用的風暴技能中時，增加#%技能速度",
    "fractured.stat_3217704906": "#%更多法術傷害",
    "fractured.stat_586295982": "#%更多法術傷害",
    "fractured.stat_2996445420": "暴擊打擊具有撲殺",
    "fractured.stat_3885501357": "增加#%自已裝備右手戒指獲得的加成",
    "fractured.stat_2916861134": "當你獲得一顆狂怒球時，有#%機率獲得一顆額外的狂怒球",
    "enchant.stat_2954116742|2967": "配置永恆苦痛",
    "enchant.stat_2954116742|41601": "配置潰爛傷口",
    "enchant.stat_2954116742|29875": "配置護體藥劑",
    "enchant.stat_2954116742|24387": "配置部下迅捷",
    "enchant.stat_2954116742|15287": "配置葬骨禮堂之力",
    "enchant.stat_2954116742|26363": "配置疲憊旅者",
    "enchant.stat_2954116742|2226": "配置衰敗使徒",
    "enchant.stat_2954116742|55958": "配置腥紅腐化",
    "enchant.stat_2954116742|28272": "配置深秋密林",
    "enchant.stat_2954116742|18357": "配置拷問者的快感",
    "enchant.stat_2954116742|64321": "配置踐踏",
    "enchant.stat_2954116742|43370": "配置薩恩冠軍",
    "enchant.stat_2954116742|21816": "配置刀刃電容器",
    "enchant.stat_2954116742|27049": "配置先祖恩賜",
    "enchant.stat_2954116742|61197": "配置腥紅儀式",
    "rune.stat_3102607795": "增加等同於你#%最大能量護盾的暈眩門檻",
    "desecrated.stat_179271999": "增加#%引導技能的魔力消耗效用",
    "desecrated.stat_2733285506": "引導技能增加#%傷害",
    "desecrated.stat_138409382": "陷阱有#%滿溢機率會於觸發後再次武裝",
    "desecrated.stat_218095694": "增加#%幽影所造成的傷害",
    "desecrated.stat_4245807640": "增加#%伏擊技能的傷害",
    "desecrated.stat_2473828449": "消耗生命的法術會造成#%更多法術傷害",
    "desecrated.stat_3491867636": "若你近期從準備姿態下使用過技能，增加#%傷害",
    "desecrated.stat_1010044143": "#陷阱上限",
    "desecrated.stat_859094198": "增加#%穿刺幅度",
    "desecrated.stat_2158964500": "#%滿溢機率穿刺可以被額外抽取一次",
    "desecrated.stat_2504304878": "若你的存在範圍內至少有5把埋藏之刃，增加#%傷害",
    "desecrated.stat_2880337602": "危險增加#%範圍效果",
    "desecrated.stat_967627487": "增加#%持續傷害",
    "desecrated.stat_2069915863": "伏擊技能增加#%暴擊率",
    "desecrated.stat_4122972282": "增加#%危險的禁錮累積",
    "desecrated.stat_3379340589": "#你可以在目標身上施加的最大穿刺數量",
    "desecrated.stat_586295982": "#%更多法術傷害",
    "desecrated.stat_1669696904": "從準備姿態下使用的劍技能有#%機率會被迴響",
    "desecrated.stat_3417757416": "增加#%投擲陷阱的 冷卻時間恢復率",
    "desecrated.stat_2745872050": "增加#%沙盤的移動距離",
    "desecrated.stat_2293903600": "#埋藏之刃的上限",
    "skill.lightless_stalker": "賦予技能: 等級 # 黯光懼靈",
    "skill.abyssal_pact": "賦予技能: 等級 # 深淵冥約\r\r\n",
    "skill.holyflame_link": "賦予技能: 等級 # 連結：聖焰",
    "skill.shred": "賦予技能: 等級 # 裂碎",
    "skill.summon_spirit_of_ngamahu": "賦予技能: 等級 # 拿馬乎之魂",
    "skill.perfect_squall": "賦予技能: 等級 # 完美颮風",
    "skill.rend": "賦予技能: 等級 # 撕扯",
    "skill.enduring_legacy_reservation": "賦予技能: 等級 # 傳承堅決",
    "skill.blazing_glare": "賦予技能: 等級 # 怒炎之視",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.63 變體詞綴安全鏡像（82 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_3217704906": "#%更多法術傷害",
    "fractured.stat_586295982": "#%更多法術傷害",
    "fractured.stat_3231324164": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的暈眩門檻",
    "fractured.stat_316295639": "範圍內小型天賦也會賦予 增加等同於你#%最大能量護盾的異常狀態門檻",
    "fractured.stat_3248607513": "增加等同於你#%最大能量護盾的異常狀態門檻",
    "fractured.stat_4264461288": "當你戰吼時技能會生成#榮耀",
    "fractured.stat_3725547027": "增加#%幽影最大生命",
    "fractured.stat_3659499601": "增加#%施加的腐蝕",
    "fractured.stat_3417757416": "增加#%投擲陷阱的 冷卻時間恢復率",
    "fractured.stat_1228682002": "當你獲得一顆耐力球時，有#%機率獲得一顆額外的耐力球",
    "fractured.stat_1876670776": "沙盤增加#%範圍效果",
    "fractured.stat_2530234429": "伏擊擊中為腐化",
    "fractured.stat_3675300253": "打擊造成擴散傷害",
    "fractured.stat_3537994888": "當你獲得一顆暴擊球時，有#%機率獲得一顆額外的暴擊球",
    "fractured.stat_1953405407": "#最大黑暗",
    "fractured.stat_2523260499": "#% chance to double Projectiles of Merging Skills",
    "fractured.stat_4245807640": "增加#%伏擊技能的傷害",
    "fractured.stat_3459470913": "危險有#%滿溢機率再次武裝",
    "fractured.stat_4085211790": "#幽影上限",
    "fractured.stat_2745872050": "增加#%沙盤的移動距離",
    "fractured.stat_4042144317": "範圍內小型天賦也會賦予 增加#%幽影持續時間",
    "fractured.stat_3127297696": "增加#%碎片技能的傷害",
    "fractured.stat_3102607795": "增加等同於你#%最大能量護盾的暈眩門檻",
    "fractured.stat_1702986429": "當你擊殺一名敵人時生成#榮耀",
    "fractured.stat_3586984690": "增加#%匕首傷害",
    "fractured.stat_2544540062": "創造裂縫的技能有#%機率創造額外一道裂縫",
    "fractured.stat_1010044143": "#陷阱上限",
    "fractured.stat_554899692": "#護符欄位（全域）",
    "fractured.stat_859094198": "增加#%穿刺幅度",
    "fractured.stat_3182919012": "可重複攻擊有#%機率額外重複一次",
    "fractured.stat_2045949233": "你自身使用的重擊技能有#%機率造成額外一次餘震",
    "fractured.stat_1799735797": "你所施加的冰凍可以於移除之前被消耗#次",
    "fractured.stat_3885501357": "增加#%自已裝備右手戒指獲得的加成",
    "fractured.stat_1435748744": "增加#%詛咒技能的技能效果持續時間",
    "fractured.stat_2158964500": "#%滿溢機率穿刺可以被額外抽取一次",
    "fractured.stat_2941585404": "增加#%陷阱傷害",
    "fractured.stat_513747733": "增加#%自已裝備左手戒指獲得的加成",
    "fractured.stat_1202697865": "範圍內小型天賦也會賦予 增加#%伏擊技能的傷害",
    "fractured.stat_876831634": "無法被冰凍",
    "fractured.stat_3379340589": "#你可以在目標身上施加的最大穿刺數量",
    "fractured.stat_1745542449": "增加#%在型態之間變形所獲得的加成",
    "fractured.stat_2401517567": "增加#%幽影持續時間",
    "fractured.stat_2916861134": "當你獲得一顆狂怒球時，有#%機率獲得一顆額外的狂怒球",
    "fractured.stat_2952321065": "範圍內小型天賦也會賦予 增加#%幽影最大生命",
    "crafted.stat_1321104829": "範圍內核心天賦也會賦予 增加#%你所施加之異常狀態的幅度",
    "rune.stat_3102607795": "增加等同於你#%最大能量護盾的暈眩門檻",
    "rune.stat_1993713050": "對被擊殺敵人2公尺內的敵人造成等同於溢出傷害#%的傷害",
    "rune.stat_138409382": "陷阱有#%滿溢機率會於觸發後再次武裝",
    "rune.stat_2158964500": "#%滿溢機率穿刺可以被額外抽取一次",
    "desecrated.stat_3417757416": "增加#%投擲陷阱的 冷卻時間恢復率",
    "desecrated.stat_859094198": "增加#%穿刺幅度",
    "desecrated.stat_1010044143": "#陷阱上限",
    "desecrated.stat_4245807640": "增加#%伏擊技能的傷害",
    "desecrated.stat_3379340589": "#你可以在目標身上施加的最大穿刺數量",
    "desecrated.stat_530097047": "增加#%你在準備時所使用技能的範圍效果",
    "desecrated.stat_2158964500": "#%滿溢機率穿刺可以被額外抽取一次",
    "desecrated.stat_3659499601": "增加#%施加的腐蝕",
    "desecrated.stat_1953405407": "#最大黑暗",
    "desecrated.stat_2401517567": "增加#%幽影持續時間",
    "desecrated.stat_1702986429": "當你擊殺一名敵人時生成#榮耀",
    "desecrated.stat_2087242495": "範圍內核心天賦也會賦予 沙盤增加#%範圍效果",
    "desecrated.stat_836472423": "範圍內小型天賦也會賦予 增加#%陷阱傷害",
    "desecrated.stat_1745542449": "增加#%在型態之間變形所獲得的加成",
    "desecrated.stat_2069915863": "伏擊技能增加#%暴擊率",
    "desecrated.stat_93265040": "範圍內核心天賦也會賦予 增加#%投擲陷阱的 冷卻時間恢復率",
    "desecrated.stat_138409382": "陷阱有#%滿溢機率會於觸發後再次武裝",
    "desecrated.stat_4085211790": "#幽影上限",
    "desecrated.stat_2745872050": "增加#%沙盤的移動距離",
    "desecrated.stat_4042144317": "範圍內小型天賦也會賦予 增加#%幽影持續時間",
    "desecrated.stat_3725547027": "增加#%幽影最大生命",
    "desecrated.stat_3459470913": "危險有#%滿溢機率再次武裝",
    "desecrated.stat_586295982": "#%更多法術傷害",
    "desecrated.stat_1876670776": "沙盤增加#%範圍效果",
    "desecrated.stat_2952321065": "範圍內小型天賦也會賦予 增加#%幽影最大生命",
    "desecrated.stat_3217704906": "#%更多法術傷害",
    "desecrated.stat_3127297696": "增加#%碎片技能的傷害",
    "desecrated.stat_4001105802": "投擲陷阱的技能+#冷卻使用次數",
    "desecrated.stat_2941585404": "增加#%陷阱傷害",
    "desecrated.stat_2916861134": "當你獲得一顆狂怒球時，有#%機率獲得一顆額外的狂怒球",
    "desecrated.stat_3586984690": "增加#%匕首傷害",
    "desecrated.stat_1228682002": "當你獲得一顆耐力球時，有#%機率獲得一顆額外的耐力球",
    "desecrated.stat_218095694": "增加#%幽影所造成的傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.64 詞綴自動同步（155 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_530097047": "增加#%你在準備時所使用技能的範圍效果",
    "explicit.stat_3945050822": "賦予技能：分解",
    "explicit.stat_1867001943|9": "賦予Lesser Resilience Affinity",
    "explicit.stat_2746605664": "放置砲塔圖騰時會放置至你的圖騰上限",
    "explicit.stat_2606784727": "冰凍敵人時產生冰緩地面",
    "explicit.stat_1867001943|15": "賦予Lesser Assault Affinity",
    "explicit.stat_102379172": "#個已召喚使用近戰攻擊的圖騰上限",
    "explicit.stat_2587176568": "增加#%技能的保留效用",
    "explicit.stat_1441405520": "匕首技能有#%機率使發射的投射物數量加倍",
    "explicit.stat_1397301201": "增加#%由圖騰使用的技能消耗效用",
    "explicit.stat_3813829651": "可重複的法術有#%機率重複",
    "explicit.stat_1867001943|11": "賦予Lesser Aegis Affinity",
    "explicit.stat_3850797892|31": "賦予Moderate Initiative Affinity",
    "explicit.stat_3850797892|10": "賦予Moderate Entropy Affinity",
    "explicit.stat_2092597503": "你的沙盤會被吸血強化",
    "explicit.stat_4084872391": "當你的沙盤消逝時觸發血池",
    "explicit.stat_3850797892|59": "賦予Moderate Liturgy Affinity",
    "explicit.stat_2852392113": "重擊技能會於擊中時穿刺#次",
    "explicit.stat_1867001943|8": "賦予Lesser Anima Affinity",
    "explicit.stat_3850797892|28": "賦予Moderate Resilience Affinity",
    "explicit.stat_146924886": "#全部具有敏捷需求的技能等級",
    "explicit.stat_1523029617": "賦予技能：火焰淨化",
    "explicit.stat_1867001943|17": "賦予Lesser Defiance Affinity",
    "explicit.stat_2976823491": "致盲一名敵人時施加驚恐，持續#秒",
    "explicit.stat_3793216008": "你施加於稀有或傳奇目標的釘身可以在被移除前消耗#次",
    "explicit.stat_3850797892|45": "賦予Moderate Boast Affinity",
    "explicit.stat_3850797892|55": "賦予Moderate Virulence Affinity",
    "explicit.stat_3850797892|14": "賦予Moderate Crushing Affinity",
    "explicit.stat_1870879728": "若你近期沒有偏斜，偏斜時賦予一顆狂怒球",
    "explicit.stat_1574835914": "失去生命會使你獲得等量的腐化之血",
    "explicit.stat_482932755": "增加#%來自腐化之血的額外生命失去",
    "explicit.stat_3850797892|35": "賦予Moderate Agility Affinity",
    "explicit.stat_623135279": "當腐化之血抵達你最大生命的一半時，將其移除以獲得石化之血",
    "explicit.stat_3215540405": "賦予技能：閃電淨化",
    "explicit.stat_1867001943|16": "賦予Lesser Arcana Affinity",
    "explicit.stat_3850797892|33": "賦予Moderate Reaper Affinity",
    "explicit.stat_3850797892|42": "賦予Moderate Bastion Affinity",
    "explicit.stat_3850797892|11": "賦予Moderate Viscera Affinity",
    "explicit.stat_2880392358": "祈願法術增加#%造成的傷害",
    "explicit.stat_1355293865": "當你裝填空彈匣時，有#%機率使該十字弓技能在 4 秒內不消耗彈藥",
    "explicit.stat_1356088065": "#% 機率使補償的生命或魔力擁有增加 #% 補償速度",
    "explicit.stat_2648570028": "先祖魂約",
    "explicit.stat_1571939898": "使用技能時有#%機率不消耗其冷卻時間",
    "explicit.stat_2256799691": "使用此武器擊殺的敵人會爆炸，使 2 公尺內的目標每有一層穿刺，即造成等同於其#%最大生命的物理傷害",
    "explicit.stat_1482706356": "未啟用的彈藥技能會每秒過載裝填一發箭矢",
    "explicit.stat_1867001943|2": "賦予Lesser Glacial Affinity",
    "explicit.stat_1867001943|6": "賦予Lesser Leadership Affinity",
    "explicit.stat_1593330890": "以此武器造成的擊中每有10精魂，即擁有#至#附加物理傷害",
    "explicit.stat_763210054": "#護甲和閃避值",
    "explicit.stat_3850797892|5": "賦予Moderate Arctic Affinity",
    "explicit.stat_1867001943|3": "賦予Lesser Fulmination Affinity",
    "explicit.stat_3850797892|16": "賦予Moderate Root Affinity",
    "explicit.stat_2534271310": "#個已召喚施放法術的圖騰上限",
    "explicit.stat_3850797892|32": "賦予Moderate Marksman Affinity",
    "explicit.stat_2957328852": "你的打擊每6秒會被吸血強化一次",
    "explicit.stat_2541588780|1": "賦予Greater Molten Affinity",
    "explicit.stat_4155166839": "每插入一顆綠色輔助寶石，最大閃電抗性+1%",
    "explicit.stat_2422708892|55208": "範圍秘能箭術內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_3595175826": "十字弓的最後一發弩箭攻擊會於擊中時施加流血",
    "explicit.stat_3850797892|40": "賦予Moderate Morale Affinity",
    "explicit.stat_1867001943|4": "賦予Lesser Entropy Affinity",
    "explicit.stat_4154227677": "賦予技能：釋放",
    "explicit.stat_2422708892|59451": "範圍凋零衰解內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_4191110791": "盟友造成等同於#%你主手武器傷害的額外攻擊傷害",
    "explicit.stat_4191816293": "每10保留精魂，增加#%魔力回復率",
    "explicit.stat_3850797892|53": "賦予Moderate Conduction Affinity",
    "explicit.stat_3510243006": "免疫冰緩",
    "explicit.stat_3304468325": "增加#%圖騰技能的保留效用",
    "explicit.stat_3201613524": "賦予技能：凋零光環",
    "explicit.stat_2759282717": "賦予技能：冰霜淨化",
    "explicit.forgemarked|9": "完美熔爐標記 (飾品)",
    "explicit.stat_2075618365": "每10未保留的精魂，即增加#%法術傷害",
    "explicit.stat_3566888924": "當你沉重暈眩一名敵人時，觸發穿刺利刃",
    "explicit.stat_2340699696": "持有匕首時，近戰打擊範圍#公尺",
    "explicit.stat_960127487": "擊中的閃電傷害不會貢獻至感電幅度",
    "explicit.stat_469662523": "每秒回復等同於#%最大生命的魔力",
    "explicit.stat_3850797892|23": "賦予Moderate Hunger Affinity",
    "explicit.stat_3504276588": "在施放法術時觸發時禁凝滯",
    "explicit.stat_3850797892|49": "賦予Moderate Idolatry Affinity",
    "explicit.stat_3850797892|41": "賦予Moderate Enhancement Affinity",
    "explicit.stat_4001105802": "投擲陷阱的技能+#冷卻使用次數",
    "explicit.stat_3213228749": "當你使用技能時，其每有1%最大生命的前期消耗，即獲得#充能",
    "explicit.stat_4097332380": "以混沌技能擊中時會觸發沒於影中",
    "explicit.stat_3108160764": "使用時消耗所有充能以獲得鮮血之井，持續#秒",
    "explicit.stat_1057926091": "沒有魔力恢復",
    "explicit.stat_3863309166": "當你進入潛行時獲得#層流順之風",
    "explicit.stat_3850797892|20": "賦予Moderate Adjuration Affinity",
    "explicit.stat_239702896": "不需充能即可使用",
    "explicit.stat_3850797892|6": "賦予Moderate Gelid Affinity",
    "explicit.forgemarked|2": "高階熔爐標記 (武器)",
    "explicit.stat_420762674": "你存在範圍內的友方會每秒回復等同於你#%最大魔力的魔力",
    "explicit.stat_839061788": "你存在範圍內的友方會每秒回復等同於你#%最大生命的生命",
    "explicit.stat_2422708892|16498": "範圍不摧堅志內的天賦可以在沒有連結你的天賦樹下被配置",
    "implicit.stat_3722723498": "增加#%彈藥技能裝填的弩箭數量",
    "implicit.stat_2480498143": "#%技能魔力消耗轉換為生命消耗",
    "implicit.stat_2250681686": "擲彈技能有+#次冷卻使用次數",
    "fractured.forgemarked|2": "高階熔爐標記 (武器)",
    "fractured.stat_3793216008": "你施加於稀有或傳奇目標的釘身可以在被移除前消耗#次",
    "fractured.stat_3595175826": "十字弓的最後一發弩箭攻擊會於擊中時施加流血",
    "fractured.stat_2976823491": "致盲一名敵人時施加驚恐，持續#秒",
    "fractured.stat_1523029617": "賦予技能：火焰淨化",
    "fractured.stat_4084872391": "當你的沙盤消逝時觸發血池",
    "fractured.stat_2092597503": "你的沙盤會被吸血強化",
    "fractured.stat_4097332380": "以混沌技能擊中時會觸發沒於影中",
    "fractured.stat_3566888924": "當你沉重暈眩一名敵人時，觸發穿刺利刃",
    "fractured.stat_2852392113": "重擊技能會於擊中時穿刺#次",
    "fractured.stat_3215540405": "賦予技能：閃電淨化",
    "fractured.stat_4154227677": "賦予技能：釋放",
    "fractured.stat_3510243006": "免疫冰緩",
    "fractured.stat_3945050822": "賦予技能：分解",
    "fractured.stat_2759282717": "賦予技能：冰霜淨化",
    "fractured.stat_3201613524": "賦予技能：凋零光環",
    "enchant.stat_2954116742|16820": "配置勇敢之心",
    "enchant.stat_2954116742|20827": "配置全面反擊",
    "enchant.stat_2954116742|47569": "配置黑暗之債",
    "enchant.stat_2954116742|16981": "配置為了正義",
    "enchant.stat_2954116742|52308": "配置蓄勢待擊",
    "enchant.stat_2954116742|21877": "配置來自黑暗的低語",
    "enchant.stat_2954116742|63365": "配置無盡苦痛",
    "enchant.stat_2954116742|19391": "配置橫掃烈焰",
    "enchant.stat_2954116742|57538": "配置凋落尖刺",
    "enchant.stat_2954116742|19206": "配置詭詐硬幣",
    "enchant.stat_2954116742|14799": "配置瘟疫法師",
    "enchant.stat_2954116742|44424": "配置為了戰鬥",
    "enchant.stat_2954116742|64326": "配置危險近距",
    "enchant.stat_2954116742|11645": "配置冰封",
    "enchant.stat_2954116742|60955": "配置岡姆的咆哮",
    "enchant.stat_2954116742|53600": "配置刀刃王座",
    "enchant.stat_2954116742|15435": "配置永動機",
    "enchant.stat_2954116742|55114": "配置專業工兵",
    "enchant.stat_2954116742|53287": "配置工程謎團",
    "enchant.stat_2954116742|5660": "配置悉妮蔻拉的庇護",
    "enchant.stat_2954116742|35220": "配置崩壞",
    "enchant.stat_2954116742|35356": "配置巫術師催化劑",
    "enchant.stat_2954116742|7706": "配置地穴侍僧",
    "enchant.stat_2954116742|143": "配置黑炎密釀",
    "enchant.stat_2954116742|56156": "配置焠火聖杯",
    "enchant.stat_2954116742|19183": "配置打的好",
    "enchant.stat_2954116742|50362": "配置春之井",
    "enchant.stat_2954116742|23537": "配置費歐普羅斯冠軍",
    "rune.stat_1551750347": "命定: 增加#%施加的腐蝕",
    "rune.stat_2907156609": "你造成的中毒傷害加速#%",
    "rune.stat_503289274": "命定: 增加等同於你#%最大能量護盾的暈眩門檻",
    "rune.stat_2887309": "命定: 增加等同於你#%最大能量護盾的異常狀態門檻",
    "desecrated.stat_2534271310": "#個已召喚施放法術的圖騰上限",
    "desecrated.stat_2340699696": "持有匕首時，近戰打擊範圍#公尺",
    "desecrated.stat_102379172": "#個已召喚使用近戰攻擊的圖騰上限",
    "desecrated.stat_1441405520": "匕首技能有#%機率使發射的投射物數量加倍",
    "desecrated.stat_2880392358": "祈願法術增加#%造成的傷害",
    "skill.graven_stakes_ammo": "賦予技能: 等級 # 裝填銘文樁矢",
    "skill.triggered_sand_disk_blood_ground": "賦予技能: 等級 # 血池",
    "skill.engulfed_in_darkness": "賦予技能: 等級 # 黑暗抓握",
    "skill.triggered_impaling_blade_on_stun": "賦予技能: 等級 # 穿刺利刃",
    "skill.arcane_parry": "賦予技能: 等級 # 祕法招架",
    "skill.suspend_in_time": "賦予技能: 等級 # 時禁凝滯",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.64 變體詞綴安全鏡像（28 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_2733471571": "閃避值的#%也會賦予元素傷害減免",
    "fractured.stat_1441232665": "範圍內小型天賦也會賦予 增加#%匕首傷害",
    "fractured.stat_93265040": "範圍內核心天賦也會賦予 增加#%投擲陷阱的 冷卻時間恢復率",
    "fractured.stat_836472423": "範圍內小型天賦也會賦予 增加#%陷阱傷害",
    "fractured.stat_202130147": "#%滿溢機率創造一個額外裂縫",
    "fractured.stat_83050999": "增加#%劍的傷害",
    "fractured.stat_1417549986": "範圍內小型天賦也會賦予 增加#%劍的傷害",
    "fractured.stat_4122481434": "範圍內小型天賦也會賦予 增加#%穿刺幅度",
    "fractured.stat_4145229342": "範圍內核心天賦也會賦予 #%滿溢機率創造一個額外裂縫",
    "fractured.stat_2087242495": "範圍內核心天賦也會賦予 沙盤增加#%範圍效果",
    "fractured.stat_787297801": "範圍內小型天賦也會賦予 增加#%碎片技能的傷害",
    "fractured.stat_3121643068": "範圍內核心天賦也會賦予 #%滿溢機率穿刺可以被額外抽取一次",
    "fractured.stat_4260011184": "範圍內核心天賦也會賦予 增加#%沙盤的移動距離",
    "fractured.stat_3326644072": "範圍內核心天賦也會賦予 危險有#%滿溢機率再次武裝",
    "crafted.stat_3113764475": "範圍內核心天賦也會賦予 增加#%技能效果持續時間",
    "rune.stat_990861711": "每一盛怒同時會賦予#每秒生命回復",
    "rune.stat_1936645603": "獲得等同於#%物理傷害的額外火焰傷害",
    "rune.stat_2244366478": "判定穿刺幅度時會將冰冷傷害視同為物理",
    "desecrated.stat_1441232665": "範圍內小型天賦也會賦予 增加#%匕首傷害",
    "desecrated.stat_3121643068": "範圍內核心天賦也會賦予 #%滿溢機率穿刺可以被額外抽取一次",
    "desecrated.stat_4260011184": "範圍內核心天賦也會賦予 增加#%沙盤的移動距離",
    "desecrated.stat_4122481434": "範圍內小型天賦也會賦予 增加#%穿刺幅度",
    "desecrated.stat_1202697865": "範圍內小型天賦也會賦予 增加#%伏擊技能的傷害",
    "desecrated.stat_83050999": "增加#%劍的傷害",
    "desecrated.stat_3326644072": "範圍內核心天賦也會賦予 危險有#%滿溢機率再次武裝",
    "desecrated.stat_787297801": "範圍內小型天賦也會賦予 增加#%碎片技能的傷害",
    "desecrated.stat_202130147": "#%滿溢機率創造一個額外裂縫",
    "desecrated.stat_1417549986": "範圍內小型天賦也會賦予 增加#%劍的傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.65 詞綴自動同步（158 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_969061981": "賦予技能：不淨",
    "explicit.stat_448592698|298": "全部索拉萊之魂技能+#等級",
    "explicit.stat_784771706": "當你使一名敵人中毒時，觸發劇毒膿包",
    "explicit.stat_3850797892|51": "賦予Moderate Dispersion Affinity",
    "explicit.stat_448592698|285": "全部毒蛇噬咬技能+#等級",
    "explicit.stat_2316395378": "若你近期並未捕捉技能的完美時機，每#秒獲得1熵蝕",
    "explicit.stat_3850797892|29": "賦予Moderate Elusion Affinity",
    "explicit.stat_3710790978": "已祈求的法術會造成#%更多傷害",
    "explicit.stat_448592698|276": "全部夜刃技能+#等級",
    "explicit.stat_3850797892|56": "賦予Moderate Anemia Affinity",
    "explicit.stat_3850797892|47": "賦予Moderate Siege Affinity",
    "explicit.stat_1374233449": "當你使用生命藥劑時，觸發觸發鮮血新星",
    "explicit.stat_3828375170": "你造成的流血傷害加速#%",
    "explicit.stat_3850797892|1": "賦予Moderate Molten Affinity",
    "explicit.stat_3850797892|26": "賦予Moderate Welling Affinity",
    "explicit.stat_2541588780|2": "賦予Greater Glacial Affinity",
    "explicit.stat_1161309333": "劍技能會將#%的物理傷害轉換為混沌傷害",
    "explicit.stat_3850797892|25": "賦予Moderate Anima Affinity",
    "explicit.stat_1867001943|10": "賦予Lesser Elusion Affinity",
    "explicit.stat_3850797892|34": "賦予Moderate Skulking Affinity",
    "explicit.stat_448592698|249": "全部祕法招架技能+#等級",
    "explicit.stat_448592698|274": "全部虛空匕首技能+#等級",
    "explicit.stat_3114348029": "重擊一名敵人時若允許，則消耗一顆耐力球並觸發隕坑衝擊",
    "explicit.stat_448592698|264": "全部狂躁金屬技能+#等級",
    "explicit.stat_448592698|287": "全部碎屑回收技能+#等級",
    "explicit.stat_227374493": "增加#%在準備姿態下移動的移動速度懲罰",
    "explicit.stat_3481131474": "每插入一顆藍色輔助寶石，最大冰冷抗性+1%",
    "explicit.stat_2055963604": "增加#%偷取時攻擊速度",
    "explicit.stat_4224337800": "未保留的生命已滿時，生命偷取效果不會被移除",
    "explicit.stat_448592698|245": "全部靈魂抽取技能+#等級",
    "explicit.stat_448592698|284": "全部飛刃風暴技能+#等級",
    "explicit.stat_448592698|246": "全部毒蛇打擊技能+#等級",
    "explicit.stat_2853293879": "當你在完美時機下使用技能時，失去所有熵蝕",
    "explicit.stat_448592698|269": "全部震盪陷阱技能+#等級",
    "explicit.stat_608798325": "擊中一名敵人時若允許，則消耗一顆暴擊球並觸發映月光束",
    "explicit.stat_2684397842": "當你不為貧血時，每1熵蝕會使你每秒承受#混沌傷害",
    "explicit.stat_4101210464": "重擊會觸發飛掠之石",
    "explicit.stat_448592698|252": "全部旋風斬技能+#等級",
    "explicit.stat_3850797892|58": "賦予Moderate Ruination Affinity",
    "explicit.stat_3850797892|8": "賦予Moderate Static Affinity",
    "explicit.stat_3850797892|17": "賦予Moderate Leadership Affinity",
    "explicit.stat_448592698|299": "全部恐喙鳥坐騎技能+#等級",
    "explicit.stat_448592698|272": "全部鮮血狂怒技能+#等級",
    "explicit.stat_3850797892|48": "賦予Moderate Slinger Affinity",
    "explicit.stat_448592698|278": "全部潛影撤離技能+#等級",
    "explicit.stat_3850797892|37": "賦予Moderate Alacrity Affinity",
    "explicit.stat_448592698|275": "全部染疫齊射技能+#等級",
    "explicit.stat_2328443419": "有#%機率額外創造一道痕跡",
    "explicit.stat_448592698|286": "全部毒蛇鞭笞技能+#等級",
    "explicit.forgemarked|8": "高階熔爐標記 (飾品)",
    "explicit.stat_2422708892|33255": "範圍緊急援助內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_1427421137": "位於你風暴中的敵人會#%全元素抗性",
    "explicit.stat_3850797892|4": "賦予Moderate Glacial Affinity",
    "explicit.stat_1094683419": "可以被元素地面強化的技能\n同時可以被鮮血地面強化",
    "explicit.stat_3348123876": "承受的元素傷害的#%補償為生命",
    "explicit.stat_448592698|283": "全部應急計畫技能+#等級",
    "explicit.stat_3850797892|38": "賦予Moderate Influence Affinity",
    "explicit.stat_448592698|273": "全部引爆技能+#等級",
    "explicit.stat_2541588780|5": "賦予Greater Impact Affinity",
    "explicit.stat_2712223935": "減少#%承受的護甲破壞",
    "explicit.stat_2541588780|17": "賦予Greater Defiance Affinity",
    "explicit.stat_3850797892|46": "賦予Moderate Monument Affinity",
    "explicit.stat_448592698|292": "全部夢魘技能+#等級",
    "explicit.forgemarked|11": "科馬凱的鮮血標記",
    "explicit.stat_448592698|267": "全部劇毒陷阱技能+#等級",
    "explicit.stat_3850797892|36": "賦予Moderate Tumble Affinity",
    "explicit.stat_3850797892|50": "賦予Moderate Principle Affinity",
    "explicit.stat_3419511257": "對一個敵人造成沉重暈眩時，破壞其#%護甲值",
    "explicit.stat_448592698|270": "全部急凍陷阱技能+#等級",
    "explicit.stat_3850797892|13": "賦予Moderate Subdual Affinity",
    "explicit.stat_448592698|296": "全部雷霆震懾技能+#等級",
    "explicit.stat_3831171903|34": "不摧堅志",
    "explicit.stat_448592698|259": "全部滅世天切技能+#等級",
    "explicit.stat_2541588780|18": "賦予Greater Wasting Affinity",
    "explicit.stat_3850797892|22": "賦予Moderate Thirst Affinity",
    "explicit.stat_448592698|289": "全部Cloak of Darkness技能+#等級",
    "explicit.stat_1926991362": "戰吼施加致盲",
    "explicit.stat_3850797892|7": "賦予Moderate Fulmination Affinity",
    "explicit.stat_448592698|262": "全部鋼鐵暴雨技能+#等級",
    "explicit.stat_2523260499": "融合技能有#%機率會使投射物數量變為兩倍",
    "explicit.stat_448592698|255": "全部裂地刺穿技能+#等級",
    "explicit.stat_1610325947": "賦予技能：法術回音",
    "explicit.stat_3850797892|27": "賦予Moderate Satiety Affinity",
    "explicit.stat_448592698|277": "全部潛影突襲技能+#等級",
    "explicit.stat_448592698|251": "全部沙塵斬技能+#等級",
    "explicit.stat_3850797892|43": "賦予Moderate Berserk Affinity",
    "explicit.stat_448592698|294": "全部角鬥士之威技能+#等級",
    "explicit.stat_3182919012": "可重複攻擊有#%機率額外重複一次",
    "explicit.stat_448592698|261": "全部剔骨技能+#等級",
    "explicit.stat_448592698|247": "全部裂地斬技能+#等級",
    "explicit.stat_448592698|256": "全部充能斬技能+#等級",
    "explicit.stat_448592698|280": "全部空無陷阱技能+#等級",
    "explicit.stat_448592698|281": "全部集束陷阱技能+#等級",
    "explicit.stat_2541588780|14": "賦予Greater Influence Affinity",
    "explicit.stat_3850797892|57": "賦予Moderate Bewitchment Affinity",
    "explicit.stat_448592698|257": "全部弒血連斬技能+#等級",
    "explicit.stat_448592698|265": "全部雷刃聚導技能+#等級",
    "explicit.stat_2422708892|33420": "範圍特拉特斯獨創內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_448592698|250": "全部浴血之刃技能+#等級",
    "explicit.stat_3850797892|21": "賦予Moderate Vitae Affinity",
    "explicit.stat_2541588780|6": "賦予Greater Leadership Affinity",
    "explicit.stat_3386654651": "以此MartialWeapon造成的擊中會穿刺",
    "explicit.stat_1867001943|14": "賦予Lesser Influence Affinity",
    "explicit.stat_1929400924": "被你抽取穿刺的目標會再也無法恢復生命",
    "explicit.stat_4116806996": "抽取穿刺會使你在4秒內恢復等同於#%抽取傷害的生命",
    "explicit.stat_1549421412": "擊殺時觸發血肉塊",
    "implicit.stat_3324146951": "你的沙盤會對被冰凍的敵人造成#%更多傷害",
    "implicit.stat_818877178": "增加#%受招架減益效果的幅度",
    "fractured.stat_784771706": "當你使一名敵人中毒時，觸發劇毒膿包",
    "fractured.stat_1926991362": "戰吼施加致盲",
    "fractured.stat_2712223935": "減少#%承受的護甲破壞",
    "fractured.stat_608798325": "擊中一名敵人時若允許，則消耗一顆暴擊球並觸發映月光束",
    "fractured.stat_1549421412": "擊殺時觸發血肉塊",
    "fractured.forgemarked|11": "科馬凱的鮮血標記",
    "fractured.stat_4101210464": "重擊會觸發飛掠之石",
    "fractured.stat_3419511257": "對一個敵人造成沉重暈眩時，破壞其#%護甲值",
    "fractured.forgemarked|8": "高階熔爐標記 (飾品)",
    "fractured.stat_1374233449": "當你使用生命藥劑時，觸發觸發鮮血新星",
    "fractured.stat_264262054|2": "堅岩之遺",
    "fractured.stat_1610325947": "賦予技能：法術回音",
    "fractured.stat_3348123876": "承受的元素傷害的#%補償為生命",
    "fractured.stat_3114348029": "重擊一名敵人時若允許，則消耗一顆耐力球並觸發隕坑衝擊",
    "fractured.stat_969061981": "賦予技能：不淨",
    "fractured.stat_1094683419": "可以被元素地面強化的技能\n同時可以被鮮血地面強化",
    "fractured.stat_1427421137": "位於你風暴中的敵人會#%全元素抗性",
    "enchant.stat_2954116742|23685": "配置緊急堵漏",
    "enchant.stat_2954116742|1155": "配置毀滅",
    "enchant.stat_2954116742|19195": "配置埋藏聖杯",
    "enchant.stat_2954116742|36776": "配置死亡彼端之幕",
    "enchant.stat_2954116742|47994": "配置審慎計畫",
    "enchant.stat_2954116742|10048": "配置宏偉巨劍",
    "enchant.stat_2954116742|6681": "配置先祖壁壘",
    "enchant.stat_2954116742|5780": "配置採集者",
    "enchant.stat_2954116742|1594": "配置暖秋密林",
    "enchant.stat_2954116742|665": "配置血流成河",
    "enchant.stat_2954116742|29274": "配置強勁燉湯",
    "enchant.stat_2954116742|5207": "配置偽裝",
    "enchant.stat_2954116742|14559": "配置普洛斯彼羅之償",
    "enchant.stat_2954116742|53237": "配置護刃者",
    "enchant.stat_2954116742|10201": "配置急性子",
    "enchant.stat_2954116742|31356": "配置雪崩",
    "enchant.stat_2954116742|52977": "配置折磨",
    "rune.stat_1122225204": "命定: #最大符文保護",
    "desecrated.stat_3710790978": "已祈求的法術會造成#%更多傷害",
    "desecrated.stat_227374493": "增加#%在準備姿態下移動的移動速度懲罰",
    "desecrated.stat_2328443419": "有#%機率額外創造一道痕跡",
    "skill.triggered_toxic_pustule_on_poison": "賦予技能: 等級 # 劇毒膿包",
    "skill.triggered_blood_nova_from_life_flask": "賦予技能: 等級 # 鮮血新星",
    "skill.triggered_crater_from_endurance_charge": "賦予技能: 等級 # 隕坑衝擊",
    "skill.blood_harvest_reservation": "賦予技能: 等級 # 狂宴之刃",
    "skill.triggered_flesh_chunks_on_kill": "賦予技能: 等級 # 血肉塊",
    "skill.perfect_draw": "賦予技能: 等級 # 完美拔刀",
    "skill.seething_metal": "賦予技能: 等級 # 狂躁金屬",
    "skill.parts_scavenger": "賦予技能: 等級 # 碎屑回收",
    "skill.jagged_edge": "賦予技能: 等級 # 裂碎刺刃",
    "skill.triggered_hatching_elementals_on_slam": "賦予技能: 等級 # 飛掠之石",
    "skill.batwing_brume": "賦予技能: 等級 # 蝠翼薄霧",
    "skill.triggered_empowered_moonbeam_from_power_charge": "賦予技能: 等級 # 映月光束",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.65 變體詞綴安全鏡像（3 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_2587176568": "增加#%技能的保留效用",
    "rune.stat_998711981": "符文湧動",
    "desecrated.stat_4145229342": "範圍內核心天賦也會賦予 #%滿溢機率創造一個額外裂縫",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.66 詞綴自動同步（44 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_3850797892|30": "賦予Moderate Aegis Affinity",
    "explicit.stat_448592698|271": "全部觸電陷阱技能+#等級",
    "explicit.stat_448592698|260": "全部風切居合技能+#等級",
    "explicit.stat_448592698|253": "全部無畏突刺技能+#等級",
    "explicit.stat_2274473678": "從所有攻擊擊中中獲得連擊",
    "explicit.stat_3850797892|54": "賦予Moderate Order Affinity",
    "explicit.stat_3850797892|3": "賦予Moderate Infernal Affinity",
    "explicit.stat_448592698|266": "全部暗影斗篷技能+#等級",
    "explicit.forgemarked|13": "瑞瑟瓦的鮮血標記",
    "explicit.stat_3850797892|2": "賦予Moderate Scorching Affinity",
    "explicit.stat_3850797892|52": "賦予Moderate Insulation Affinity",
    "explicit.stat_4264461288": "當你戰吼時技能會生成#榮耀",
    "explicit.stat_448592698|295": "全部無情刺穿技能+#等級",
    "explicit.stat_2951841104": "你所獲得的神殿增益會改為吸血神殿增益",
    "explicit.stat_3810671395": "每插入一顆紅色輔助寶石，最大火焰抗性+1%",
    "explicit.stat_448592698|268": "全部火焰陷阱技能+#等級",
    "explicit.stat_860496443": "物理法術會於擊中時施加流血",
    "explicit.stat_1471804875": "裝備近戰武器時有#%更多法術傷害",
    "explicit.stat_448592698|301": "全部編織者陷阱技能+#等級",
    "explicit.stat_2541588780|10": "賦予Greater Elusion Affinity",
    "explicit.stat_2541588780|12": "賦予Greater Menace Affinity",
    "explicit.stat_448592698|254": "全部風切突刺技能+#等級",
    "explicit.stat_2541588780|9": "賦予Greater Resilience Affinity",
    "explicit.stat_1292410993": "增加#%小型天賦效果",
    "explicit.stat_448592698|297": "全部沙暴衝擊技能+#等級",
    "explicit.stat_448592698|288": "全部幽冥血契技能+#等級",
    "explicit.stat_448592698|279": "全部迴旋之刃技能+#等級",
    "explicit.stat_3850797892|9": "賦予Moderate Charged Affinity",
    "fractured.stat_264262054|14": "黃玉之遺",
    "fractured.forgemarked|7": "熔爐標記 (飾品)",
    "fractured.stat_860496443": "物理法術會於擊中時施加流血",
    "fractured.forgemarked|9": "完美熔爐標記 (飾品)",
    "fractured.forgemarked|13": "瑞瑟瓦的鮮血標記",
    "fractured.stat_264262054|4": "寶鑽之遺",
    "fractured.stat_2951841104": "你所獲得的神殿增益會改為吸血神殿增益",
    "fractured.stat_264262054|6": "石化之遺",
    "enchant.stat_2954116742|29726": "配置催化觸發",
    "enchant.stat_2954116742|55449": "配置制止力",
    "enchant.stat_2954116742|54603": "配置浩劫",
    "enchant.stat_2954116742|49467": "配置吸血之擁",
    "enchant.stat_2954116742|40904": "配置瓦斯提里風暴",
    "enchant.stat_2954116742|16330": "配置渴求更多",
    "rune.stat_3827088711": "命定: 獲得等同於傷害#%的額外混沌傷害",
    "desecrated.stat_1471804875": "裝備近戰武器時有#%更多法術傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.66 變體詞綴安全鏡像（2 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "rune.stat_227374493": "增加#%在準備姿態下移動的移動速度懲罰",
    "rune.stat_876831634": "無法被冰凍",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.67 詞綴自動同步（70 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2540310085": "Ambushing Hits inflict Poison",
    "explicit.stat_2148999925": "#全部戰吼技能寶石等級",
    "explicit.stat_2262081212": "Every 4 seconds, Recover 4 Life for every 0.5 Life Recovery per second from Regeneration",
    "explicit.stat_2541588780|7": "賦予Greater Vitae Affinity",
    "explicit.stat_2776884566": "承受的#%元素傷害在減少生命之前會先減少魔力",
    "explicit.stat_309313137": "賦予技能：冰雪之心",
    "explicit.stat_2541588780|11": "賦予Greater Aegis Affinity",
    "explicit.stat_2541588780|13": "賦予Greater Agility Affinity",
    "explicit.stat_2541588780|19": "賦予Greater Bewitchment Affinity",
    "explicit.stat_2541588780|3": "賦予Greater Fulmination Affinity",
    "explicit.forgemarked|12": "艾爾德拉的鮮血標記",
    "explicit.stat_448592698|282": "全部詛亡低語技能+#等級",
    "explicit.stat_653358410": "#全部疾風技能寶石等級",
    "explicit.stat_650991853": "技能可以無視武器組合累積並維持連擊數",
    "explicit.stat_448592698|293": "全部複影瞬身技能+#等級",
    "explicit.stat_3471964705": "月光賜福會於巨熊和飛龍型態期間保持啟用",
    "explicit.stat_4172329735": "當你擊中一名冰凍敵人時，觸發寒冰碎片",
    "explicit.stat_2352969338": "起手打擊會偷取等同於#%的物理攻擊傷害為生命",
    "explicit.stat_3831171903|38": "緊急援助",
    "explicit.stat_2541588780|8": "賦予Greater Anima Affinity",
    "explicit.forgemarked|3": "完美熔爐標記 (武器)",
    "explicit.stat_3834562438": "混沌技能擊中時獲得#黑暗",
    "explicit.stat_2541588780|16": "賦予Greater Arcana Affinity",
    "explicit.stat_4075649078": "每損失10%魔力，增加#%你身上的秘能波動效果",
    "explicit.forgemarked|6": "完美熔爐標記 (護甲)",
    "explicit.stat_1994321115": "敵人對你的暴擊率不幸",
    "explicit.stat_2422708892|14793": "範圍擁抱黑夜內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_101185621": "當你使一名敵人濕透時，觸發飛速生長",
    "explicit.stat_2541588780|4": "賦予Greater Entropy Affinity",
    "explicit.stat_448592698|300": "全部炎火熔爐技能+#等級",
    "explicit.stat_2541588780|15": "賦予Greater Assault Affinity",
    "explicit.stat_1799735797": "你所施加的冰凍可以於移除之前被消耗#次",
    "explicit.stat_3831171903|36": "擁抱黑夜",
    "explicit.stat_582172718": "原先不會消耗暴擊球的法術若允許，則會消耗一顆暴擊球並造成#%更多傷害",
    "explicit.stat_448592698|248": "全部裂地刃落技能+#等級",
    "explicit.stat_448592698|263": "全部威嚇技能+#等級",
    "explicit.stat_3799657280": "會躍至空中的技能會於落地時觸發雷霆衝擊",
    "fractured.stat_2352969338": "起手打擊會偷取等同於#%的物理攻擊傷害為生命",
    "fractured.stat_309313137": "賦予技能：冰雪之心",
    "fractured.forgemarked|12": "艾爾德拉的鮮血標記",
    "fractured.forgemarked|3": "完美熔爐標記 (武器)",
    "fractured.stat_101185621": "當你使一名敵人濕透時，觸發飛速生長",
    "fractured.stat_4172329735": "當你擊中一名冰凍敵人時，觸發寒冰碎片",
    "fractured.stat_653358410": "#全部疾風技能寶石等級",
    "fractured.stat_2148999925": "#全部戰吼技能寶石等級",
    "fractured.stat_3471964705": "月光賜福會於巨熊和飛龍型態期間保持啟用",
    "fractured.stat_3834562438": "混沌技能擊中時獲得#黑暗",
    "crafted.stat_3891355829|2": "升級範圍至大",
    "enchant.stat_2954116742|1466": "配置羊角錘",
    "enchant.stat_2954116742|40926": "配置掠奪",
    "enchant.stat_2954116742|47490": "配置為了榮譽",
    "enchant.stat_2954116742|1403": "配置機械天才",
    "enchant.stat_2954116742|63086": "配置打的快",
    "enchant.stat_2954116742|26278": "配置巨人咆哮",
    "enchant.stat_2954116742|28195": "配置強勁烈酒",
    "enchant.stat_2954116742|54425": "配置天界調劑",
    "enchant.stat_2954116742|3608": "配置戰舞",
    "enchant.stat_2954116742|14865": "配置譁眾取寵",
    "enchant.stat_2954116742|32094": "配置冰凝",
    "enchant.stat_2954116742|31755": "配置活體解剖",
    "enchant.stat_2954116742|23557": "配置塔赫亞的蔓生",
    "enchant.stat_2954116742|24344": "配置維里迪之志",
    "enchant.stat_2954116742|52880": "配置吸血傳輸",
    "enchant.stat_1030618737": "偷取#時，改為獲得一條隨機的稀有怪物詞綴，持續20秒",
    "rune.stat_2849118560": "命定: 減少#%承受來自投射物擊中的傷害",
    "rune.stat_1839315243": "#全部重擊技能寶石等級",
    "skill.grim_bargain": "賦予技能: 等級 # 幽冥血契",
    "skill.triggered_ice_fragments_attack_on_hit": "賦予技能: 等級 # 寒冰碎片",
    "skill.triggered_thunderous_impact": "賦予技能: 等級 # 雷霆衝擊",
    "skill.triggered_explosive_growth_spell_on_drench": "賦予技能: 等級 # 飛速生長",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.67 變體詞綴安全鏡像（3 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_311641062": "當你使用藥劑時，有#%機率不消耗充能",
    "rune.stat_1513447578": "貧血狀態時增加#%傷害",
    "rune.stat_3848047105": "擊中的物理傷害也會貢獻至感電機率",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.68 詞綴自動同步（25 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_4239475342": "你每有100最大生命，即增加#%召喚物暴擊率",
    "explicit.stat_4055634389": "你每有100最大生命，即增加#%召喚物傷害",
    "explicit.stat_2083919829": "消耗點燃時，觸發元素解放",
    "explicit.stat_1753977518": "#%的荊棘傷害偷取為生命",
    "explicit.stat_448592698|290": "全部日蝕技能+#等級",
    "explicit.stat_1927418181": "賦予技能：",
    "implicit.stat_727004782": "冰冷傷害同時會貢獻至流血幅度",
    "implicit.stat_2515915065": "艾格納之牙會施加流血",
    "fractured.stat_264262054|12": "迷霧之遺",
    "fractured.stat_1927418181": "賦予技能：",
    "fractured.stat_2083919829": "消耗點燃時，觸發元素解放",
    "fractured.forgemarked|5": "高階熔爐標記 (護甲)",
    "fractured.stat_264262054|1": "紫晶之遺",
    "enchant.stat_2954116742|23935": "配置悉妮蔻拉之怒",
    "enchant.stat_2954116742|44322": "配置替身",
    "enchant.stat_2954116742|33755": "配置灌注劇毒",
    "enchant.stat_1263439668": "偷取#時，改為獲得一個隨機神殿增益，持續20秒",
    "enchant.stat_2954116742|53835": "配置月影之哀",
    "enchant.stat_2954116742|29530": "配置日耀之怒",
    "enchant.stat_2954116742|56959": "配置撼地",
    "enchant.stat_3139889462": "偷取#時，改為獲得一條隨機的深淵詞綴，持續20秒",
    "enchant.stat_2954116742|32979": "配置刀刃宗師",
    "rune.stat_1062190843": "#全部風暴技能寶石等級",
    "skill.spirits_of_solerai": "賦予技能: 等級 # 索拉萊之魂",
    "skill.triggered_elemental_discharge_on_consume_ignite": "賦予技能: 等級 # 元素解放",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.68 變體詞綴安全鏡像（3 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "rune.stat_839061788": "你存在範圍內的友方會每秒回復等同於你#%最大生命的生命",
    "rune.stat_420762674": "你存在範圍內的友方會每秒回復等同於你#%最大魔力的魔力",
    "rune.stat_3703496511": "格擋時威嚇敵人，持續#秒",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.69 詞綴自動同步（15 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_448592698|258": "全部迴響打擊技能+#等級",
    "explicit.stat_448592698|291": "全部裂碎刺刃技能+#等級",
    "explicit.stat_3831171903|35": "秘能箭術",
    "explicit.stat_3831171903|37": "特拉特斯叛軍之技",
    "explicit.forgemarked|10": "熔爐標記 (珠寶)",
    "explicit.stat_2880620593": "最終打擊可以被連續施展兩次",
    "fractured.stat_264262054|3": "灰岩之遺",
    "enchant.stat_2954116742|4914": "配置深厚聖杯",
    "enchant.stat_2954116742|15740": "配置法師雞尾酒",
    "enchant.stat_2954116742|44914": "配置洞察麻煩",
    "enchant.stat_507999380": "偷取#時，改為獲得一條隨機符文詞綴，持續20秒",
    "enchant.stat_2954116742|49770": "配置刀刃電晶體",
    "rune.stat_4267287107": "命定: 增加#%盛怒效果",
    "rune.stat_970154089": "命定: 增加#%穿刺幅度",
    "skill.cloak_of_darkness": "賦予技能: 等級 # 影蔽防護",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.69 變體詞綴安全鏡像（2 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_3350279336": "增加#%攻擊消耗效用",
    "rune.stat_1207517985": "當你偏斜一次擊中使用一個隨機護符",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.70 詞綴自動同步（7 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1969228249": "每100最大生命，即增加#%施加的衰敗量",
    "explicit.stat_1855381243": "每100最大生命，即增加#%持續傷害",
    "explicit.stat_4272554393": "擊中時施加等同於#%造成物理傷害的腐化之血",
    "explicit.forgemarked|14": "瑟薇拉的鮮血標記 (飾品)",
    "fractured.stat_4272554393": "擊中時施加等同於#%造成物理傷害的腐化之血",
    "fractured.stat_264262054|7": "翠玉之遺",
    "enchant.stat_4029996157": "在偷取#時，會改為被一個隨機的阿茲莫里魂靈附身，持續20秒",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.70 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "rune.stat_973826230": "擊中會使滿血的敵人目眩",
  });
  // 🤖 週同步 4.71 (2026-12-21)：臺服 /data/stats 權威詞綴（新增 3 / 覆寫 277）
  Object.assign(TWMAP, {
    "explicit.stat_2954116742|31326": "配置緩慢燃燒",
    "fractured.forgemarked|1": "熔爐標記 (武器)",
    "crafted.stat_2954116742|31326": "配置緩慢燃燒",
    "explicit.stat_2162097452": "#全部召喚物技能等級",
    "explicit.stat_1202301673": "#全部投射物技能等級",
    "explicit.stat_124131830": "#全部法術技能等級",
    "explicit.stat_1545858329": "#全部閃電法術技能等級",
    "explicit.stat_1366840608": "增加#%最大充能",
    "explicit.stat_591105508": "#全部火焰法術技能等級",
    "explicit.stat_2582079000": "擁有#護符欄位",
    "explicit.stat_2254480358": "#全部冰冷法術技能等級",
    "explicit.stat_2321178454": "有#%滿溢機率穿透一個目標",
    "explicit.stat_828533480": "擊殺一名敵人時有#%機率獲得一個充能",
    "explicit.stat_1600707273": "#全部物理法術技能等級",
    "explicit.stat_4226189338": "#全部混沌法術技能等級",
    "explicit.stat_2448633171": "#%的承受傷害會穿透能量護盾",
    "explicit.stat_965913123": "消耗屍體時有#%機率不摧毀該屍體",
    "explicit.stat_3841984913": "每秒獲得#脆弱再生",
    "explicit.stat_3308030688": "處於靜止狀態時，增加#%魔力回復率",
    "explicit.stat_585231074": "格擋技能沒有移動速度懲罰",
    "explicit.stat_289086688": "擊中時破壞#護甲",
    "explicit.stat_2592455368": "當你處於靜止狀態時，周圍會生成一團雲煙",
    "explicit.stat_3686997387": "格擋時擁有兩倍的暈眩門檻",
    "explicit.stat_3314057862": "你施加的點燃會擴散至在 1.5 公尺\n內停留 0.5 秒的其他敵人",
    "explicit.stat_4163415912": "每個鑲嵌的插槽使精魂#",
    "explicit.stat_3035140377": "#全部攻擊技能等級",
    "explicit.stat_2045949233": "由你自身使用的重擊技能有#%滿溢機率造成餘震",
    "explicit.stat_2308632835": "增加#%產生不死召喚物技能的保留效用",
    "explicit.stat_4117005593": "技能每消耗3生命，獲得等同於#%傷害的混沌傷害",
    "explicit.stat_2463230181": "弓攻擊擁有#%滿溢機率發射一個額外投射物",
    "explicit.stat_1147690586": "#全部閃電技能等級",
    "explicit.stat_1083387327": "增加#%地圖中的符文怪物所掉落的探險日誌數量",
    "explicit.stat_3598623697": "效果期間內#%的承受傷害會補償為生命",
    "explicit.stat_1736538865": "當你處於靜止狀態時，周圍會產生奉獻地面",
    "explicit.stat_223138829": "對你前方3公尺內的敵人施加元素曝曬，\n持續4秒，於舉盾期間每0.25秒一次",
    "explicit.stat_1952324525": "所有攻擊視為賦能攻擊",
    "explicit.stat_1027889455": "每100最大生命會使非引導技能增加#%造成的法術傷害",
    "explicit.stat_170426423": "每100最大生命會使非引導技能增加#%法術暴擊率",
    "explicit.stat_782941180": "#%的法術傷害偷取為生命",
    "explicit.stat_4021234281": "此武器造成的中毒為壞死劇毒",
    "explicit.stat_1078455967": "#全部冰冷技能等級",
    "explicit.stat_1434716233": "戰吼賦能額外1次攻擊",
    "explicit.stat_2387539034": "以此武器造成的擊中會穿透#%閃電抗性",
    "explicit.stat_774222208": "舉盾期間，對你前方#公尺內的敵人施加符文之父的挑戰，每 2 秒最多一次",
    "explicit.stat_3709513762": "#元素要害技能等級",
    "explicit.stat_2538411280": "賦能攻擊的技能有#%機率不計該次攻擊",
    "explicit.stat_3843734793": "每100最大魔力會使非引導技能增加#%造成的法術傷害",
    "explicit.stat_1800303440": "範圍內核心天賦也會賦予 有#%滿溢機率穿透一個目標",
    "explicit.stat_1740229525": "以此武器造成的擊中會穿透#%冰冷抗性",
    "explicit.stat_3620731914": "以此武器攻擊會獲得等同於物理傷害#%的每一元素額外傷害",
    "explicit.stat_1311130924": "若能量護盾低於一半，承受的#%擊中傷害會穿透能量護盾",
    "explicit.stat_3128773415": "當你衝刺時，你的速度不受緩速影響",
    "explicit.stat_1365232741": "增加#%擲彈技能的持續時間",
    "explicit.stat_1867725690": "每25力量，此武器造成的擊中有#%機率觸發熔火噴濺",
    "explicit.stat_3550545679": "原先不會消耗耐力球的傷害性攻擊若允許，則會消耗1顆耐力球以造成暴擊",
    "explicit.stat_2422708892|9085": "範圍緋紅突擊內的天賦可以在沒有連結你的天賦樹下被配置",
    "explicit.stat_3398283493": "以此武器造成的擊中會穿透#%火焰抗性",
    "explicit.stat_2473828449": "消耗生命的法術有#%更多法術傷害",
    "explicit.stat_448592698|117": "全部震爆碎片技能+#等級",
    "explicit.stat_448592698|41": "全部電能彈藥技能+#等級",
    "explicit.stat_2694936384": "避免#%承受擊中傷害的生命損失，改為在4秒內逐漸被扣除",
    "explicit.stat_1823942939": "#個砲塔圖騰上限",
    "explicit.stat_145581225": "在任何藥劑效果期間，增加#%施法速度",
    "explicit.stat_3182714256": "允許#條前綴",
    "explicit.stat_971590056": "擊中時施加缺血，增加#%腐化之血造成的額外生命失去",
    "explicit.stat_805298720": "#全部詛咒技能等級",
    "explicit.stat_3831171903|16": "原初飢餓",
    "explicit.stat_3831171903|32": "荒野湧浪咒",
    "explicit.stat_3831171903|5": "祭血術",
    "explicit.stat_3831171903|17": "凋零衰解",
    "explicit.stat_448592698|213": "全部幻影投射技能+#等級",
    "explicit.stat_2970621759": "承受的#%閃電傷害補償為生命",
    "explicit.stat_3831171903|31": "荒野領主",
    "explicit.stat_3831171903|26": "緋紅突擊",
    "explicit.stat_3831171903|6": "堅毅之心",
    "explicit.stat_3831171903|29": "祭祀終章",
    "explicit.stat_3831171903|20": "瓦爾冥約",
    "explicit.stat_3831171903|21": "霸體",
    "explicit.stat_3831171903|4": "火之化身",
    "explicit.stat_3831171903|15": "青春永駐",
    "explicit.stat_3831171903|11": "滅世之語",
    "explicit.stat_67169579": "#全部混沌技能等級",
    "explicit.stat_3950000557": "由你自身使用的錘重擊技能有#%滿溢機率造成餘震",
    "explicit.stat_718638445": "允許#條後綴",
    "explicit.stat_1992191903": "#全部印記技能等級",
    "explicit.stat_3831171903|1": "先祖魂約",
    "explicit.stat_3831171903|33": "狂熱者的誓言",
    "explicit.stat_3831171903|30": "創傷信仰",
    "explicit.stat_3831171903|3": "烈士意志",
    "explicit.stat_3831171903|28": "黯炎盟約",
    "explicit.stat_1002535626": "若你在過去8秒內拾起過一個冰冷灌注，增加#%冰冷傷害",
    "explicit.stat_3831171903|27": "空掌之術",
    "explicit.stat_3831171903|8": "異靈之體",
    "explicit.stat_3831171903|7": "苦痛靈曲",
    "explicit.stat_3858572996": "若你在過去8秒內拾起過一個火焰灌注，增加#%火焰傷害",
    "explicit.stat_3831171903|9": "異能魔力",
    "explicit.stat_797289402": "若你在過去8秒內拾起過一個閃電灌注，增加#%閃電傷害",
    "explicit.stat_3831171903|25": "可信之情",
    "explicit.stat_3831171903|10": "心靈昇華",
    "explicit.stat_321970274": "格擋時，承受的#%物理傷害轉換為閃電",
    "explicit.stat_2954116742|35966": "配置心臟組織",
    "explicit.stat_2954116742|6229": "配置細劍",
    "explicit.stat_3831171903|12": "靈能魔符",
    "explicit.stat_3831171903|2": "巨人之血",
    "explicit.stat_3831171903|14": "共鳴",
    "explicit.stat_2954116742|8531": "配置預謀退場",
    "explicit.stat_3694078435": "當你格擋時，承受#%來自格擋擊中的傷害",
    "explicit.stat_3831171903|22": "側身之擊",
    "explicit.stat_2954116742|13542": "配置鬆弛血肉",
    "explicit.stat_2954116742|4810": "配置墓穴守護者",
    "explicit.stat_2954116742|36085": "配置灌注之刃",
    "explicit.stat_2954116742|53150": "配置砥礪之刃",
    "explicit.stat_2954116742|9290": "配置凝血",
    "explicit.stat_2954116742|14383": "配置刺激戰鬥",
    "explicit.stat_2954116742|4238": "配置萬用武器",
    "explicit.stat_2954116742|20677": "配置兄弟會的誓言",
    "explicit.stat_2954116742|10500": "配置巨力之塔",
    "explicit.stat_2954116742|58215": "配置占血儀式",
    "explicit.stat_2954116742|28329": "配置白霜",
    "explicit.stat_2954116742|7668": "配置死懼碎擊",
    "explicit.stat_1028592286": "投射物攻擊有#%機率會連鎖",
    "explicit.stat_2954116742|57617": "配置變形狀態傷害",
    "explicit.stat_2954116742|62609": "配置雷默科的至日",
    "explicit.stat_195270549": "召喚物會破壞等同於#%造成物理傷害的護甲",
    "explicit.stat_3831171903|23": "元素之相",
    "explicit.stat_2954116742|45013": "配置乘勝追擊",
    "explicit.stat_1157523820": "重擊技能有#%滿溢機率造成餘震",
    "explicit.stat_3471443885": "承受來自偏斜擊中的傷害時，會將承受的#%傷害補償為生命",
    "implicit.stat_2463230181": "弓攻擊擁有#%滿溢機率發射一個額外投射物",
    "implicit.stat_2321178454": "有#%滿溢機率穿透一個目標",
    "implicit.stat_1028592286": "投射物攻擊有#%機率會連鎖",
    "implicit.stat_3182714256": "允許#條前綴",
    "implicit.stat_718638445": "允許#條後綴",
    "implicit.stat_2523260499": "融合技能有#%機率會使投射物數量變為兩倍",
    "implicit.stat_1434716233": "戰吼賦能額外1次攻擊",
    "implicit.stat_1078455967": "#全部冰冷技能等級",
    "implicit.stat_2264295449": "#公尺近戰打擊範圍",
    "fractured.stat_2162097452": "#全部召喚物技能等級",
    "fractured.stat_1202301673": "#全部投射物技能等級",
    "fractured.stat_124131830": "#全部法術技能等級",
    "fractured.stat_2254480358": "#全部冰冷法術技能等級",
    "fractured.stat_1600707273": "#全部物理法術技能等級",
    "fractured.stat_2321178454": "有#%滿溢機率穿透一個目標",
    "fractured.stat_591105508": "#全部火焰法術技能等級",
    "fractured.stat_4226189338": "#全部混沌法術技能等級",
    "fractured.stat_1545858329": "#全部閃電法術技能等級",
    "fractured.stat_2463230181": "弓攻擊擁有#%滿溢機率發射一個額外投射物",
    "fractured.stat_2523260499": "融合技能有#%機率會使投射物數量變為兩倍",
    "fractured.stat_3035140377": "#全部攻擊技能等級",
    "fractured.stat_3182714256": "允許#條前綴",
    "fractured.stat_1434716233": "戰吼賦能額外1次攻擊",
    "fractured.stat_1823942939": "#個砲塔圖騰上限",
    "fractured.stat_195270549": "召喚物會破壞等同於#%造成物理傷害的護甲",
    "fractured.stat_1800303440": "範圍內核心天賦也會賦予 有#%滿溢機率穿透一個目標",
    "fractured.stat_1992191903": "#全部印記技能等級",
    "crafted.stat_3035140377": "#全部攻擊技能等級",
    "crafted.stat_124131830": "#全部法術技能等級",
    "crafted.stat_3182714256": "允許#條前綴",
    "crafted.stat_971590056": "擊中時施加缺血，增加#%腐化之血造成的額外生命失去",
    "crafted.stat_718638445": "允許#條後綴",
    "crafted.stat_2970621759": "承受的#%閃電傷害補償為生命",
    "crafted.stat_1028592286": "投射物攻擊有#%機率會連鎖",
    "crafted.stat_195270549": "召喚物會破壞等同於#%造成物理傷害的護甲",
    "crafted.stat_2954116742|45013": "配置乘勝追擊",
    "crafted.stat_2954116742|53150": "配置砥礪之刃",
    "crafted.stat_2954116742|57617": "配置變形狀態傷害",
    "crafted.stat_2162097452": "#全部召喚物技能等級",
    "crafted.stat_1002535626": "若你在過去8秒內拾起過一個冰冷灌注，增加#%冰冷傷害",
    "crafted.stat_1823942939": "#個砲塔圖騰上限",
    "crafted.stat_2954116742|8531": "配置預謀退場",
    "crafted.stat_3858572996": "若你在過去8秒內拾起過一個火焰灌注，增加#%火焰傷害",
    "enchant.stat_2162097452": "#全部召喚物技能等級",
    "enchant.stat_2321178454": "有#%滿溢機率穿透一個目標",
    "enchant.stat_591105508": "#全部火焰法術技能等級",
    "enchant.stat_1545858329": "#全部閃電法術技能等級",
    "enchant.stat_4226189338": "#全部混沌法術技能等級",
    "enchant.stat_2254480358": "#全部冰冷法術技能等級",
    "enchant.stat_2954116742|53150": "配置砥礪之刃",
    "enchant.stat_1600707273": "#全部物理法術技能等級",
    "enchant.stat_2954116742|8531": "配置預謀退場",
    "enchant.stat_2954116742|36085": "配置灌注之刃",
    "enchant.stat_2954116742|28329": "配置白霜",
    "enchant.stat_2954116742|8827": "配置備戰恢復",
    "enchant.stat_2954116742|61601": "配置完成任務",
    "enchant.stat_2954116742|57110": "配置灌注血肉",
    "enchant.stat_2954116742|5580": "配置奇塔弗的貪食",
    "enchant.stat_2954116742|37742": "配置手裏劍",
    "enchant.stat_2954116742|60034": "配置狩獵快感",
    "enchant.stat_2954116742|17600": "配置戰友",
    "enchant.stat_2954116742|20677": "配置兄弟會的誓言",
    "enchant.stat_2954116742|6229": "配置細劍",
    "enchant.stat_2954116742|7668": "配置死懼碎擊",
    "enchant.stat_2954116742|18419": "配置塔赫亞的培育",
    "enchant.stat_2954116742|51820": "配置艾蘿紅薇的新月",
    "enchant.stat_2954116742|49088": "配置武裝力量",
    "enchant.stat_2954116742|24438": "配置拿馬乎的灼燒",
    "enchant.stat_2954116742|43396": "配置塔薩里奧的洪流",
    "enchant.stat_2954116742|62609": "配置雷默科的至日",
    "enchant.stat_2954116742|42354": "配置流沙",
    "enchant.stat_2954116742|13724": "配置無聲信步",
    "enchant.stat_2954116742|38111": "配置柔韌血肉",
    "enchant.stat_2954116742|4238": "配置萬用武器",
    "enchant.stat_2954116742|45013": "配置乘勝追擊",
    "enchant.stat_2954116742|48774": "配置緊繃血肉",
    "enchant.stat_2954116742|19249": "配置瓦拉庫的暴風雨",
    "enchant.stat_2954116742|51105": "配置伊基亞呼的教誨",
    "enchant.stat_2954116742|52348": "配置圖克哈瑪之怒",
    "enchant.stat_2954116742|13542": "配置鬆弛血肉",
    "enchant.stat_2954116742|44765": "配置氣勢",
    "enchant.stat_2954116742|33216": "配置切割姿態",
    "enchant.stat_2954116742|10265": "配置標槍",
    "enchant.stat_2954116742|42714": "配置百戰獵戶",
    "enchant.stat_2954116742|35966": "配置心臟組織",
    "enchant.stat_2954116742|58183": "配置骨化",
    "enchant.stat_2954116742|17725": "配置極寒之牙",
    "enchant.stat_2954116742|26563": "配置骨之尖刺",
    "enchant.stat_2954116742|30395": "配置粉碎之爪",
    "enchant.stat_2954116742|10500": "配置巨力之塔",
    "enchant.stat_2954116742|57921": "配置狼之爪",
    "enchant.stat_2954116742|22817": "配置刺頭",
    "enchant.stat_2954116742|57617": "配置變形狀態傷害",
    "enchant.stat_2954116742|14258": "配置隱蔽之手",
    "enchant.stat_2954116742|58215": "配置占血儀式",
    "enchant.stat_2954116742|4810": "配置墓穴守護者",
    "enchant.stat_2954116742|52684": "配置炙熱沙暴",
    "enchant.stat_2954116742|14383": "配置刺激戰鬥",
    "enchant.stat_2954116742|9896": "配置懾心氣場",
    "enchant.stat_2954116742|7782": "配置墓園之觸",
    "enchant.stat_2954116742|45777": "配置直線射擊",
    "enchant.stat_2954116742|45751": "配置巨大護盾",
    "enchant.stat_2954116742|4544": "配置精煉的力量",
    "enchant.stat_2954116742|36630": "配置非致命",
    "enchant.stat_2954116742|33229": "配置骸骨護甲",
    "enchant.stat_2954116742|62210": "配置無盡之舞",
    "enchant.stat_2954116742|9290": "配置凝血",
    "enchant.stat_2954116742|65256": "配置完美預備",
    "rune.stat_243313994": "命定: #全部攻擊技能等級",
    "rune.stat_124131830": "#全部法術技能等級",
    "rune.stat_718638445": "允許#條後綴",
    "rune.stat_2463230181": "弓攻擊擁有#%滿溢機率發射一個額外投射物",
    "rune.stat_2448633171": "#%的承受傷害會穿透能量護盾",
    "rune.stat_3128773415": "當你衝刺時，你的速度不受緩速影響",
    "rune.stat_2305301734": "#全部打擊技能寶石等級",
    "rune.stat_805298720": "#全部詛咒技能等級",
    "rune.stat_4111152445": "命定: #全部閃電技能等級",
    "rune.stat_3155261831": "命定: #全部召喚物技能等級",
    "rune.stat_1147690586": "#全部閃電技能等級",
    "rune.stat_1919509054": "你的召喚物因為倒數結束而復甦時，你便會開始充能能量護盾",
    "rune.stat_2045949233": "由你自身使用的重擊技能有#%滿溢機率造成餘震",
    "desecrated.stat_1202301673": "#全部投射物技能等級",
    "desecrated.stat_2387539034": "以此武器造成的擊中會穿透#%閃電抗性",
    "desecrated.stat_2162097452": "#全部召喚物技能等級",
    "desecrated.stat_2321178454": "有#%滿溢機率穿透一個目標",
    "desecrated.stat_1740229525": "以此武器造成的擊中會穿透#%冰冷抗性",
    "desecrated.stat_1365232741": "增加#%擲彈技能的持續時間",
    "desecrated.stat_3398283493": "以此武器造成的擊中會穿透#%火焰抗性",
    "desecrated.stat_124131830": "#全部法術技能等級",
    "desecrated.stat_2473828449": "消耗生命的法術有#%更多法術傷害",
    "desecrated.stat_1823942939": "#個砲塔圖騰上限",
    "desecrated.stat_2463230181": "弓攻擊擁有#%滿溢機率發射一個額外投射物",
    "desecrated.stat_1545858329": "#全部閃電法術技能等級",
    "desecrated.stat_591105508": "#全部火焰法術技能等級",
    "desecrated.stat_4226189338": "#全部混沌法術技能等級",
    "desecrated.stat_1600707273": "#全部物理法術技能等級",
    "desecrated.stat_2254480358": "#全部冰冷法術技能等級",
    "desecrated.stat_1434716233": "戰吼賦能額外1次攻擊",
    "desecrated.stat_971590056": "擊中時施加缺血，增加#%腐化之血造成的額外生命失去",
    "desecrated.stat_3950000557": "由你自身使用的錘重擊技能有#%滿溢機率造成餘震",
    "desecrated.stat_3308030688": "處於靜止狀態時，增加#%魔力回復率",
    "desecrated.stat_3858572996": "若你在過去8秒內拾起過一個火焰灌注，增加#%火焰傷害",
    "desecrated.stat_1800303440": "範圍內核心天賦也會賦予 有#%滿溢機率穿透一個目標",
    "desecrated.stat_3694078435": "當你格擋時，承受#%來自格擋擊中的傷害",
    "desecrated.stat_797289402": "若你在過去8秒內拾起過一個閃電灌注，增加#%閃電傷害",
    "desecrated.stat_1992191903": "#全部印記技能等級",
    "desecrated.stat_1002535626": "若你在過去8秒內拾起過一個冰冷灌注，增加#%冰冷傷害",
    "desecrated.stat_2045949233": "由你自身使用的重擊技能有#%滿溢機率造成餘震",
    "desecrated.stat_321970274": "格擋時，承受的#%物理傷害轉換為閃電",
    "desecrated.stat_195270549": "召喚物會破壞等同於#%造成物理傷害的護甲",
    "skill.spellslinger_invocation": "賦予技能: 等級 # 法術回音",
    "skill.mirage_archer": "賦予技能: 等級 # 幻影投射",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.72 詞綴自動同步（3 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1516616862": "行走災厄會於狼人和飛龍型態期間保持啟用",
    "fractured.stat_1516616862": "行走災厄會於狼人和飛龍型態期間保持啟用",
    "enchant.stat_2954116742|55982": "配置組織切除",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.73 詞綴自動同步（12 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2954116742|12661": "配置禁慾主義",
    "explicit.stat_2954116742|31356": "配置雪崩",
    "explicit.stat_2954116742|50362": "配置春之井",
    "explicit.stat_3762412853": "此武器的攻擊穿透#%的混沌抗性",
    "explicit.stat_2954116742|31955": "配置福爾的守護",
    "crafted.stat_2954116742|31356": "配置雪崩",
    "crafted.stat_2954116742|12661": "配置禁慾主義",
    "crafted.stat_2954116742|50362": "配置春之井",
    "crafted.stat_2954116742|31955": "配置福爾的守護",
    "rune.stat_1078570138": "#全部危險技能寶石等級",
    "rune.stat_1457312571": "命定: 由你自身使用的重擊技能有#%滿溢機率造成餘震",
    "desecrated.stat_3762412853": "此武器的攻擊穿透#%的混沌抗性",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.73 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "rune.stat_1482170859": "貧魔時增加#%傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.74 詞綴自動同步（6 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_3946450303": "範圍內核心天賦也會賦予 #%冰冷抗性",
    "explicit.stat_1687542781": "範圍內核心天賦也會賦予 #%閃電抗性",
    "fractured.forgemarked|14": "瑟薇拉的鮮血標記 (飾品)",
    "fractured.stat_264262054|10": "藍玉之遺",
    "crafted.stat_1687542781": "範圍內核心天賦也會賦予 #%閃電抗性",
    "crafted.stat_3946450303": "範圍內核心天賦也會賦予 #%冰冷抗性",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.75 詞綴自動同步（27 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2707870225": "攻擊獲得等同於#%傷害的額外物理傷害",
    "explicit.stat_240994661": "承受擊中傷害的#%會先由離你最近的幽影生命扣除",
    "explicit.stat_3444701933": "Hulking Form",
    "explicit.stat_1095321948": "若你在過去10秒內對一名目標造成沉重暈眩，擊中時施加熔金",
    "explicit.stat_2692607668": "增加#%傀儡大師的效果",
    "explicit.stat_7517087": "由引爆器所引爆的技能會造成#%更多傷害",
    "explicit.stat_4158776678": "狼人和冰霜碎片技能所造成傷害的#%會轉換為閃電傷害",
    "explicit.stat_772107001": "非引導法術額外消耗你最大魔力的#%",
    "explicit.stat_2954116742|47569": "配置黑暗之債",
    "explicit.stat_1956823238": "你的技能會使你的技能會將感電目標視同時處於冰凍狀態\n可將目標身上的感電視為冰凍消耗",
    "explicit.stat_2095463804": "你當下每有100魔力，非引導法術會獲得等同於#%傷害的額外火焰傷害",
    "explicit.stat_678416802": "如果你近期獲得盛怒，你存在中的友方每秒獲得#盛怒",
    "explicit.stat_4265906483": "擊中時有#%機率造成閃電曝曬",
    "explicit.stat_2635869389": "你不受點燃影響",
    "explicit.stat_2103621252": "當你擊中傳奇敵人吞噬1個靈魂，每秒不超過1次",
    "fractured.stat_678416802": "如果你近期獲得盛怒，你存在中的友方每秒獲得#盛怒",
    "fractured.stat_480796730": "#%至最大格擋機率",
    "fractured.stat_2692607668": "增加#%傀儡大師的效果",
    "crafted.stat_2954116742|47569": "配置黑暗之債",
    "enchant.stat_2954116742|16395": "配置元素和諧",
    "enchant.stat_2954116742|6475": "配置鮮血之瓶",
    "rune.stat_4253454700": "#%格擋率",
    "rune.stat_2863421619": "命定: 增加#%能量護盾充能率",
    "rune.stat_2621116283": "每擁有2%格擋率，獲得等同於#%傷害的火焰傷害",
    "rune.stat_3493515042": "命定: 從準備姿態下使用的劍技能有#%機率會被迴響",
    "skill.stormhunt": "賦予技能: 等級 # 風暴狩獵",
    "skill.kinetic_overload": "賦予技能: 等級 # 動能過載",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.75 變體詞綴安全鏡像（4 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_480796730": "#%至最大格擋機率",
    "fractured.stat_429867172": "#召喚圖騰最大數量",
    "fractured.stat_3946450303": "範圍內核心天賦也會賦予 #%冰冷抗性",
    "rune.stat_1156833964": "受招架減益會額外#秒持續時間",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.76 詞綴自動同步（9 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.forgemarked|19": "升階熔爐標記 (飾品)",
    "explicit.stat_2954116742|52803": "配置健壯旅人",
    "fractured.stat_264262054|8": "水銀之遺",
    "fractured.stat_264262054|11": "真銀之遺",
    "crafted.stat_2954116742|52803": "配置健壯旅人",
    "enchant.stat_2954116742|64037": "配置無盡咒語",
    "enchant.stat_2954116742|9609": "配置普洛斯彼羅的協議",
    "rune.stat_3374444303": "命定: 增加#%敵人點燃持續時間",
    "rune.stat_1261474324": "命定: #點敏捷",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.77 詞綴自動同步（5 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_3674114622": "Cannot be applied to Hunting Grounds",
    "explicit.stat_4095432077": "Summoning Circles are bent to the will of Romira",
    "explicit.stat_2862642443": "Map contains The Crimson Wildwood",
    "explicit.stat_900830418": "Contains an additional Shrine to Romira",
    "explicit.stat_2771409108": "Map contains Xilozoma, the Maw-Beast and many packs of beasts infused with the elements",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.78 詞綴自動同步（12 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2954116742|55180": "配置無情殞落者",
    "explicit.stat_2331158889": "Map contains The Sandstrider and many packs aquatic mutations",
    "explicit.stat_3509044263": "不受流血影響",
    "explicit.stat_2954116742|36776": "配置死亡彼端之幕",
    "crafted.stat_2954116742|55180": "配置無情殞落者",
    "crafted.stat_2954116742|36776": "配置死亡彼端之幕",
    "rune.stat_839196018": "命定: 衝刺時每秒回復#%最大生命",
    "rune.stat_10502714": "命定: #層最大盛怒",
    "rune.stat_3617372509": "若你近期以格擋技能格擋了一次擊中，#%最大格擋機率",
    "rune.stat_1524834794": "命定: 每15點力量增加#%傷害",
    "rune.stat_1931730620": "移動時掉落鮮血地面，每秒造成等同於\n你25%最大生命的物理傷害",
    "rune.stat_2721126863": "命定: 賦能攻擊的技能有#%機率不計該次攻擊",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.79 詞綴自動同步（6 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_2392272770": "Strongboxes in Map summon Bloodbound Rare monsters",
    "explicit.stat_2954116742|35220": "配置崩壞",
    "fractured.stat_264262054|9": "紅玉之遺",
    "fractured.forgemarked|6": "完美熔爐標記 (護甲)",
    "crafted.stat_2954116742|35220": "配置崩壞",
    "rune.stat_3257673347": "命定: #%荊棘的暴擊率",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.80 詞綴自動同步（8 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1027907703": "Empowered Spells are Corrupting",
    "explicit.stat_2954116742|6544": "配置灼熱打擊",
    "explicit.stat_2954116742|8554": "配置燃燒之性",
    "crafted.stat_2954116742|8554": "配置燃燒之性",
    "crafted.stat_2954116742|6544": "配置灼熱打擊",
    "crafted.stat_1027907703": "Empowered Spells are Corrupting",
    "rune.stat_1881314095": "如果你會獲得一顆耐力球，改為由你存在中的友方獲得該能量球",
    "rune.stat_3037356641": "命定: 若你近期有消耗一顆耐力球，增加#%護甲值",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.81 詞綴自動同步（1 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1629698196": "對冰凍目標獲得等同於#%傷害的額外閃電傷害",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.82 詞綴自動同步（5 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_3731939127": "以此武器造成的暴擊為腐化",
    "explicit.stat_3289741000": "Map contains an additional Bloodbound Rogue Exile",
    "explicit.stat_286272493": "Map contains Gorian, the Moving Earth and many packs of their brood of vermin",
    "crafted.stat_3731939127": "以此武器造成的暴擊為腐化",
    "rune.stat_1554054340": "命定: #每秒生命回復",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.83 詞綴自動同步（8 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1987995822": "Essence Monsters in Map are Bloodbound",
    "explicit.stat_2954116742|24387": "配置部下迅捷",
    "explicit.stat_4103496559": "All Extra Content in Map has a chance to be infuenced by the Sanguar",
    "explicit.stat_2954116742|21380": "配置先發制人",
    "explicit.stat_2389318376": "Map contains Chetza, the Feathered Plague and many packs of mutated wildlife",
    "fractured.stat_264262054|13": "硫磺之遺",
    "crafted.stat_2954116742|21380": "配置先發制人",
    "crafted.stat_2954116742|24387": "配置部下迅捷",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.83 變體詞綴安全鏡像（1 筆）
    //   底層 explicit/implicit 同文本模板已存在於 TWMAP，直接鏡像，零臆測。
    "fractured.stat_3731939127": "以此武器造成的暴擊為腐化",
  });

  Object.assign(TWMAP, {
    // 🤖 AUTO v4.84 詞綴自動同步（3 筆）
    //   來源：pathofexile.tw /api/trade2/data/stats，stat id 對齊，臺服權威譯名，零臆測。
    "explicit.stat_1592393706": "Map contains The Black Crow and many packs of bramble beasts",
    "explicit.stat_2954116742|50562": "配置野蠻力量",
    "crafted.stat_2954116742|50562": "配置野蠻力量",
  });
















































const PROP = {
    // 臺服譯名來源：pathofexile.tw 即時抓取 markup([內部鍵|臺服顯示]) + tw_items.json 基底命名
    //   ★ = 臺服即時抓取確認   ▲ = tw_items.json 基底名推導   ◇ = 通用臺服術語(高信心)
    // 武器類別  ★[Wand|法杖][Staff|長杖][Jewel|珠寶]  ▲十字弓/弓/斧/錘/劍/盾/權杖/長棍/長矛/匕首/爪  ◇戰杖/細劍/連枷
    "One Hand Mace": "單手錘", "Two Hand Mace": "雙手錘", "Mace": "錘",
    "One Hand Axe": "單手斧", "Two Hand Axe": "雙手斧", "Axe": "斧",
    "One Hand Sword": "單手劍", "Two Hand Sword": "雙手劍", "Sword": "劍",
    "Thrusting One Hand Sword": "細劍",
    "Crossbow": "十字弓", "Bow": "弓", "Staff": "長杖", "Warstaff": "戰杖",
    "Wand": "法杖", "Sceptre": "權杖", "Shield": "盾",
    "Quarterstaff": "長棍", "Spear": "長矛", "Flail": "連枷",
    "Claw": "爪", "Dagger": "匕首",
    // 防具 / 飾品  ★胸甲/頭盔/腰帶/珠寶/智慧/等級  ◇手套/靴子/護身符/戒指
    "Body Armour": "胸甲", "Helmet": "頭盔", "Gloves": "手套",
    "Boots": "靴子", "Belt": "腰帶", "Amulet": "護身符", "Ring": "戒指",
    "Jewel": "珠寶",
    // 數值屬性（傷害 / 戰鬥）  ◇通用臺服術語
    "Physical Damage": "物理傷害", "Fire Damage": "火焰傷害",
    "Cold Damage": "冰霜傷害", "Lightning Damage": "閃電傷害",
    "Chaos Damage": "混沌傷害", "Elemental Damage": "元素傷害",
    "Critical Hit Chance": "暴擊率", "Critical": "暴擊",
    "Attacks per Second": "攻擊速度", "Weapon Range": "武器範圍",
    "Armour": "護甲", "Evasion": "閃避", "Energy Shield": "能量護盾",
    "Chance to Block": "格擋率", "Block": "格擋",
    // 需求 / 通用  ★等級/智慧  ◇其餘
    "Quality": "品質", "Item Rarity": "物品稀有度", "Item Level": "物品等級",
    "Area Level": "區域等級", "Level": "等級", "Tier": "階級", "Map Tier": "地圖階級",
    "Requirements": "需求", "Strength": "力量", "Dexterity": "敏捷",
    "Intelligence": "智慧", "Str": "力量", "Dex": "敏捷", "Int": "智慧",
    "Radius": "範圍", "Radius: Small": "範圍：小", "Radius: Medium": "範圍：中", "Radius: Large": "範圍：大",
    "Variant": "變體", "Rune": "符文", "Socketed": "鑲嵌",
    // 地圖 / 換界石 屬性（截圖原本英文缺口）  ◇通用臺服術語
    "Pack Size": "隊伍尺寸", "Monster Effectiveness": "怪物強度",
    "Waystone Drop Chance": "換界石掉落機率", "Item Quantity": "物品數量",
    "Monster Damage": "怪物傷害", "Monster Life": "怪物生命",
    "Monster Speed": "怪物速度", "Monster Resistances": "怪物抗性",
    "Monster Elements": "怪物元素", "Number of Trials": "試煉次數",
    "Waystone": "換界石", "Map": "地圖",
    // 藥劑 / 護符（基底類別標籤）  ★護符=Charm 即時確認  ◇藥劑=Flask 慣用
    //   ★ 18 筆藥劑基底尺寸（9 生命 + 9 魔力，poe2db.tw 實證）已收錄於 base DICT（line 87），此處不再重複登記。
    "Flask": "藥劑", "Charm": "護符",
    // 藥劑 / 護符 模板型屬性（含 {0}/{1}/{2} 占位符，須保留占位符順序）
    //   ★ = 臺服即時抓取確認（護符/充能類）  ◇ = 通用臺服術語（推定，待 live 校正）
    "Lasts {0} Seconds": "持續 {0} 秒",
    "Consumes {0} of {1} Charges on use": "每次使用會從 {1} 充能次數中消耗 {0} 次",
    "Currently has {0} Charges": "目前有 {0} 充能次數",
    "Recovers {0} Life over {1} Seconds": "在 {1} 秒內回復 {0} 生命",
    "Recovers {0} Mana over {1} Seconds": "在 {1} 秒內回復 {0} 魔力",
    "Recovers {0} Life and {1} Mana over {2} Seconds": "在 {2} 秒內回復 {0} 生命與 {1} 魔力",
    // 藥劑屬性標籤
    "Flask Charges": "藥劑充能", "Life Recovery": "生命回復",
    "Mana Recovery": "魔力回復", "Recovery Rate": "回復速率",
    "Charges per Use": "每次使用充能"
  };
  Object.assign(DICT, PROP);

  // 1c) 分類標籤 / 市集 UI 介面（截圖英文缺口，臺服術語）
  //   類別取自 authoritative_static 同款推導：Soul Core→靈魂核心 / Omen→預兆 / Idol→魔偶
  //   + 通用臺服術語：Divination Card→命運卡 / Relic→聖物 / Tablet→石板 / Sceptre→權杖
  //   + 市集介面：搜尋物品 / 上架物品 / 大量物品交換 / 最小 / 最大 / 任意通貨 / 任意強化
  //   ✅ Ultimatum Key→最後通牒之鑰、Spirit→精魂 已用臺服 static 確認
  //   ⏳ Meta Gem→主要寶石 取自 poe2db.tw/tw/Meta_Gems，非官方 static，日後可再校正
  Object.assign(DICT, {
    "Search Items": "搜尋物品", "Listed Items": "上架物品", "Bulk Item Exchange": "大量物品交換",
    "MIN": "最小", "MAX": "最大", "Any Currency": "任意通貨", "Any Augment": "任意強化",
    "Soul Core": "靈魂核心", "Soul Cores": "靈魂核心",
    "Omen": "預兆", "Omens": "預兆",
    "Idol": "魔偶", "Idols": "魔偶",
    "Divination Card": "命運卡", "Divination Cards": "命運卡",
    "Tablet": "石板", "Tablets": "石板",
    "Relic": "聖物", "Relics": "聖物",
    "Sceptres": "權杖",
    "Ultimatum Key": "最後通牒之鑰", "Ultimatum Keys": "最後通牒之鑰",
    "Spirit": "精魂", "Spirits": "精魂",
    "Any": "任意", "ANY": "任意",
    "Accessory": "飾品", "Accessories": "飾品", "Any Accessory": "任意飾品", "ANY ACCESSORY": "任意飾品",
    "Gem": "寶石", "Gems": "寶石", "Any Gem": "任意寶石", "ANY GEM": "任意寶石",
    "Jewel": "珠寶", "Jewels": "珠寶", "Any Jewel": "任意珠寶", "ANY JEWEL": "任意珠寶",
    "Shield": "盾牌", "Shields": "盾牌", "Any Shield": "任意盾牌", "ANY SHIELD": "任意盾牌",
    "Weapon": "武器", "Weapons": "武器", "Any Weapon": "任意武器", "ANY WEAPON": "任意武器",
    "Armour": "護甲", "Armours": "護甲", "Any Armour": "任意護甲", "ANY ARMOUR": "任意護甲",
    "Buckler": "圓盾", "Bucklers": "圓盾", "BUCKLER": "圓盾",
    "Skill Gem": "技能寶石", "Skill Gems": "技能寶石", "SKILL GEM": "技能寶石",
    "Support Gem": "輔助寶石", "Support Gems": "輔助寶石", "SUPPORT GEM": "輔助寶石",
    "Meta Gem": "主要寶石", "Meta Gems": "主要寶石", "META GEM": "主要寶石",
    // v3.4 第二輪補漏（截圖：藥劑/終局/日誌/碎片/巔峰/代幣）
    //  藥劑：原僅「低階/中型…生命|魔力藥劑」全名，補裸詞
    "Life Flask": "生命藥劑", "Mana Flask": "魔力藥劑", "LIFE FLASK": "生命藥劑", "MANA FLASK": "魔力藥劑",
    //  Endgame→終局（poe2db 輿圖頁 Act: 終局/Atlas 實證）
    "Endgame": "終局", "ENDGAME": "終局", "Any Endgame Item": "任意終局物品", "ANY ENDGAME ITEM": "任意終局物品",
    //  Logbook→日誌（探險日誌/瑪寇魯的日誌 實證）
    "Logbook": "日誌", "Logbooks": "日誌", "LOGBOOK": "日誌",
    //  Fragment→碎片（遠古/褪色/風化危機碎片 實證）
    "Fragment": "碎片", "Fragments": "碎片", "FRAGMENT": "碎片",
    "Map Fragment": "地圖碎片", "Map Fragments": "地圖碎片", "MAP FRAGMENT": "地圖碎片", "MAP FRAGMENTS": "地圖碎片",
    //  Pinnacle→巔峰（static「巔峰頭目碎片」）
    "Pinnacle": "巔峰", "PINNACLE": "巔峰",
    "Pinnacle Key": "巔峰之鑰", "Pinnacle Keys": "巔峰之鑰", "PINNACLE KEY": "巔峰之鑰", "PINNACLE KEYS": "巔峰之鑰",
    //  Barya：臺服不音譯（poe2db 實證：Djinn Barya→巨靈之幣、Test of * Barya→*的測試代幣、類別=試煉代幣）
    //  （Djinn Barya／Test of * Barya 五項全名 DICT 字面量已含同值官方譯名，不重覆登錄）
    "Barya": "試煉代幣", "BARYA": "試煉代幣", "Trial Coin": "試煉代幣", "Trial Coins": "試煉代幣", "TRIAL COIN": "試煉代幣"
  });
  Object.assign(DICT, {
    // v3.5 篩選面板欄位補譯（截圖 2026-09-04：武器類別 + Equipment/Miscellaneous 各欄）
    //  武器類別：組合詞策略——One-Handed/Two-Handed/Melee 與既有 Sword/Axe/Mace 鍵自動組成 單手劍/雙手斧…
    "Unarmed": "空手", "UNARMED": "空手",
    "One-Handed": "單手", "ONE-HANDED": "單手", "Two-Handed": "雙手", "TWO-HANDED": "雙手",
    "Melee": "近戰", "MELEE": "近戰",
    //  武器全短語鍵（整體替換，避免「單手 錘」式殘留空格；比單字鍵更長、優先匹配）
    "One-Handed Sword": "單手劍", "ONE-HANDED SWORD": "單手劍",
    "One-Handed Axe": "單手斧", "ONE-HANDED AXE": "單手斧",
    "One-Handed Mace": "單手錘", "ONE-HANDED MACE": "單手錘",
    "Two-Handed Sword": "雙手劍", "TWO-HANDED SWORD": "雙手劍",
    "Two-Handed Axe": "雙手斧", "TWO-HANDED AXE": "雙手斧",
    "Two-Handed Mace": "雙手錘", "TWO-HANDED MACE": "雙手錘",
    "Any Two-Handed Melee Weapon": "任意雙手近戰武器", "ANY TWO-HANDED MELEE WEAPON": "任意雙手近戰武器",
    //  區塊標題 / 欄位
    "Equipment": "裝備", "EQUIPMENT": "裝備", "Miscellaneous": "其他", "MISCELLANEOUS": "其他",
    "Damage": "傷害", "DAMAGE": "傷害", "Chance": "機率", "CHANCE": "機率",
    "Damage per Second": "每秒傷害", "DAMAGE PER SECOND": "每秒傷害",
    "Physical DPS": "物理每秒傷害", "PHYSICAL DPS": "物理每秒傷害",
    "Elemental DPS": "元素每秒傷害", "ELEMENTAL DPS": "元素每秒傷害",
    "Reload Time": "裝填時間", "RELOAD TIME": "裝填時間",
    "Stack Size": "堆疊數量", "STACK SIZE": "堆疊數量",
    "Augmentable": "可強化", "AUGMENTABLE": "可強化",
    //  0.5 新防禦 / 試煉資源（poe2db 實證）
    "Runic Ward": "符文保護", "RUNIC WARD": "符文保護",
    "Sacred Water": "神聖之水", "SACRED WATER": "神聖之水",
    //  物品狀態篩選：TWMAP/dump 慣例 + poe2db 配對
    "Fractured": "破裂", "FRACTURED": "破裂",
    "Sanctified": "聖化", "SANCTIFIED": "聖化",
    "Twice Corrupted": "二次腐化", "TWICE CORRUPTED": "二次腐化",
    "Cultivated Vaal Unique": "栽培的瓦爾傳奇", "CULTIVATED VAAL UNIQUE": "栽培的瓦爾傳奇",
    "Unrevealed": "未揭露", "UNREVEALED": "未揭露",
    "Desecrated": "褻瀆", "DESECRATED": "褻瀆",
    "Crafted": "工藝", "CRAFTED": "工藝",
    "Foreseeing": "遠見", "FORESEEING": "遠見",
    "Mirrored": "鏡像", "MIRRORED": "鏡像",
    // ✅ v3.6 Trade 篩選交易選項（Title Case + 全大寫雙保險；Seller/MIN/MAX 已存在不重登）
    "Seller Account": "賣家帳號", "SELLER ACCOUNT": "賣家帳號",
    "Account": "帳號", "ACCOUNT": "帳號",
    "Enter Account Name...": "輸入帳號名稱...", "Enter account name...": "輸入帳號名稱...", "ENTER ACCOUNT NAME...": "輸入帳號名稱...",
    "Collapse Listings by Account": "透過帳號摺疊名單", "COLLAPSE LISTINGS BY ACCOUNT": "透過帳號摺疊名單",
    "Yes": "是", "YES": "是", "No": "否", "NO": "否",
    "Any Time": "任何時間", "ANY TIME": "任何時間",
    // ✅ v4.30 上架時間選項（臺服官方 /api/trade2/data/filters indexed 欄位實證；大寫變體由 expandCaseVariants 自動生成）
    "Up to an Hour Ago": "1 小時前",
    "Up to 3 Hours Ago": "3 小時前",
    "Up to 12 Hours Ago": "12 小時前",
    "Up to a Day Ago": "至多 1 天前",
    "Up to 3 Days Ago": "至多 3 天前",
    "Up to a Week Ago": "至多 1 個禮拜前",
    "Up to 2 Weeks Ago": "至多 2 個禮拜前",
    "Up to 1 Month Ago": "至多 1 個月前",
    "Up to 2 Months Ago": "至多 2 個月前",
    // ✅ v4.31 聯盟選擇器（臺服官方 /api/trade2/data/leagues，兩端各 6 筆順序對齊）
    "Forbidden Rites": "禁忌儀式",
    "HC Forbidden Rites": "禁忌儀式 專家模式",
    "Runes of Aldur": "阿德爾的符文",
    "HC Runes of Aldur": "阿德爾的符文 專家模式",
    "Standard": "標準模式",
    "Hardcore": "專家模式",
    // ✅ v4.31 最後通牒篩選（臺服官方 /api/trade2/data/filters → ultimatum_hint）
    "Ultimatum Trial Hint": "最後通牒試煉提示",
    "Victorious": "勝利",
    "Cowardly": "怯懦",
    "Deadly": "致命",
    "Sale Type": "販售類型", "SALE TYPE": "販售類型", "Sale": "販售", "SALE": "販售",
    "Buyout or Fixed Price": "一口價或定價", "BUYOUT OR FIXED PRICE": "一口價或定價",
    "Gold Fee": "金幣費用", "GOLD FEE": "金幣費用", "Gold": "金幣", "GOLD": "金幣",
    "Exalted Orb Equivalent": "崇高石等值", "EXALTED ORB EQUIVALENT": "崇高石等值",
    "Min": "最小", "Max": "最大",
    "Trade Filters": "交易篩選", "TRADE FILTERS": "交易篩選", "Trade": "交易", "TRADE": "交易",
    "Listing": "上架", "Listings": "上架", "LISTING": "上架",
    // ✅ v3.7 Stat 篩選與邏輯運算詞（Title Case + 全大寫雙保險）
    "Stat": "屬性", "STAT": "屬性",
    "Stat Filter": "屬性篩選", "Stat Filters": "屬性篩選", "STAT FILTER": "屬性篩選", "STAT FILTERS": "屬性篩選",
    "Add Stat Filter": "新增屬性篩選", "ADD STAT FILTER": "新增屬性篩選", "+ Add Stat Filter": "+ 新增屬性篩選", "+ ADD STAT FILTER": "+ 新增屬性篩選",
    "Add Stat Group": "新增屬性群組", "ADD STAT GROUP": "新增屬性群組", "+ Add Stat Group": "+ 新增屬性群組", "+ ADD STAT GROUP": "+ 新增屬性群組",
    "Stat Groups": "屬性群組", "STAT GROUPS": "屬性群組",
    "And": "且", "AND": "且", "Not": "非", "NOT": "非", "If": "若", "IF": "若",
    "Count": "計數", "COUNT": "計數",
    "Weighted Sum": "加權總和", "WEIGHTED SUM": "加權總和",
    "Weighted Sum V2": "加權總和 V2", "WEIGHTED SUM V2": "加權總和 V2",
    "Crucible Passive Tree Path": "熔爐天賦樹路徑", "CRUCIBLE PASSIVE TREE PATH": "熔爐天賦樹路徑",
    "Mercenary Skill Group": "傭兵技能群組", "MERCENARY SKILL GROUP": "傭兵技能群組"
  });
  Object.assign(DICT, {
    // ✅ v4.1 Type/Rarity 下拉全大寫補譯（截圖 2026-09-05）：
    //   下拉選項為原生全大寫 DOM（非 CSS 轉換），v3.7 自動大寫對此失效。
    //   故對全部武器/防具/飾品補「全大寫 + Title Case 雙保險」；稀有度（NORMAL/MAGIC/RARE/UNIQUE/FOIL/NON-UNIQUE）為全新增。
    //   武器（對應 literal 既有 Title Case 鍵，此處補全大寫）
    "QUARTERSTAFF": "長棍", "SPEAR": "長矛", "FLAIL": "連枷",
    "SCEPTRE": "權杖", "BOW": "弓", "STAFF": "長杖", "WARSTAFF": "戰杖",
    "WAND": "法杖", "CLAW": "爪", "DAGGER": "匕首", "CROSSBOW": "十字弓",
    //   防具 / 飾品
    "HELMET": "頭盔", "GLOVES": "手套", "BOOTS": "靴子", "BELT": "腰帶",
    "AMULET": "護身符", "RING": "戒指", "JEWEL": "珠寶",
    "BODY ARMOUR": "胸甲", "ARMOUR": "護甲", "SHIELD": "盾",
    //   QUIVER 箭袋（literal 未含，全大寫 + Title Case 皆為新增）
    "QUIVER": "箭袋", "Quiver": "箭袋",
    //   稀有度（全新增；UNIQUE (FOIL) 由 UNIQUE+FOIL 兩鍵組合為「傳奇 (鍍膜)」）
    "NORMAL": "普通", "Normal": "普通",
    "MAGIC": "魔法", "Magic": "魔法",
    "RARE": "稀有", "Rare": "稀有",
    "UNIQUE": "傳奇", "Unique": "傳奇",
    "FOIL": "鍍膜", "Foil": "鍍膜",
    "NON-UNIQUE": "非傳奇", "Non-Unique": "非傳奇"
  });
  Object.assign(DICT, {
    // ✅ v4.2 篩選/分類標籤補譯（截圖體檢 + 差距掃描）
    //   來源：臺服 trade typeahead（tw_items）與 static（tw_static）語料，
    //   以「群組 id」與「分類內分隔符順序」對齊取得，譯名 100% 有官方出處。
    //   ⚠ 基底物名不在此列：兩份語料條目數不等（ weapon EN 339 / TW 275 ）且順序不保守
    //     （ index 1 = Kris Knife vs 分裂鏈錘，語義錯位），無法可靠對齊 → 依硬規則不臆測。
    "Currency": "通貨", "Sanctum": "聖域", "Wombgift": "胎贈", "Gems": "技能寶石",
    "Expedition": "死境探險", "Vaal": "瓦爾", "Delirium": "譫妄異域",
    "Breach": "裂痕聯盟", "Ritual": "祭祀", "Essences": "精髓",
    "Abyssal Bones": "深淵遺骸",
    "Dark Depths": "黑暗深淵",
    //   static 分類內分隔符（小標題，id 皆為 sep，按群組內出現順序配對）
    "Ultimatum Fragments": "最後通牒碎片", "Pinnacle Fragments": "巔峰頭目碎片",
    "Reliquary Keys": "聖物鑰匙", "Flux": "溶劑", "Augments": "增幅",
    "Liquid Emotions": "液態的情感", "Catalysts": "催化劑",
    //   未切割系：顯式登錄全名（長度勝過單詞鍵，避免被 Gems/技能寶石 汙染）
    "Uncut Gems": "未切割的寶石",
    "Uncut Support Gems": "未切割的輔助寶石",
    "Uncut Reservation Gems": "未切割的精魂寶石",
    "Uncut Skill Gems": "未切割的技能寶石",
    "Lineage Support Gems": "血脈輔助寶石",
    //   通用組合詞：讓未羅列的複合名也能自動組成
    "Uncut": "未切割的", "Lineage": "血脈", "Reservation": "精魂"
  });
  Object.assign(DICT, {
    // ✅ v4.6 下拉分類標籤補譯（截圖：TALISMAN / RANGED / CASTER / FISHING ROD）
    //   來源：poe2db.tw/tw/Talismans → 魔符；poe2db.tw/tw/Fishing_Rod → 釣竿；
    //         typeTransMap 原始碼 Caster → 施法；POE2 官方頁面遠程/近戰 → Ranged → 遠程。
    //   截圖中 RANGED/CASTER 以大寫呈現，靠 v4.2 自動全大寫變體展開命中；
    //   加單詞鍵是為了讓「任意 RANGED 武器」這類混合大小寫也能逐詞轉換。
    "Talisman": "魔符",
    "Fishing Rod": "釣竿",
    "Ranged": "遠程",
    "Caster": "施法",
    "Any Ranged Weapon": "任意遠程武器",
    "Any Caster Weapon": "任意施法武器"
  });
  Object.assign(DICT, {
    // ✅ v4.7 基礎/傳奇/寶石譯名批次補譯（430 筆）
    //   來源：poe2db.tw 逐頁取證 —— 抽取 data-tabname 並剔除 <small>內部id/稀有度</small>，
    //         取得純譯名（不像 <title> 會把基底類型混進傳奇名）。
    //   前置檢查：check_proposed.js → 430 可安全新增 / 0 冗餘 / 0 衝突（未覆蓋任何既有譯名）。
    //   未取證成功的組合式全名（如「傳奇名＋基底類型」）不臆測，交由 trText 以零件組合翻譯。
    "Accelerated Growth": "飛速生長",
    "Adherent Cuffs": "追隨者腕帶",
    "Aberrant Sledge": "怪異攻城錘",
    "Accelerated Growth II": "飛速生長II",
    "Abyssal Signet": "深淵之記",
    "Advancing Storm": "推進風暴",
    "Adhesive Grenades II": "黏性擲彈 II",
    "Adonia's Ego": "艾多尼亞的自負",
    "Akoyan Club": "艾古亞棍棒",
    "Admixture": "混合劑",
    "Amor Mandragora": "阿莫爾．曼德拉戈拉",
    "Adhesive Grenades I": "黏性擲彈 I",
    "Ancestral Tiara": "先祖頭冠",
    "Ancestral Cry": "先祖戰吼",
    "Ancestral Mail": "先祖鎖甲",
    "Arakaali's Gift": "艾爾卡莉的贈禮",
    "Arcane Dirk": "奧術短刀",
    "Ancient Leggings": "遠古護腿",
    "Arctic Howl": "極地狂嚎",
    "Ancient Mail": "遠古鎖甲",
    "Ancient Visor": "遠古護面盔",
    "Atziri's Contempt": "阿茲里的輕視",
    "Atziri's Rule": "阿茲里的統御",
    "Atziri's Splendour": "阿茲里的威權",
    "Atziri's Step": "阿茲里的金履",
    "Assassin Garb": "刺客裝束",
    "Barkskin": "木質外膚",
    "Blacksteel Sabatons": "烏鋼鎧靴",
    "Bitter Dead": "苦澀衰亡",
    "Blacksteel Gauntlets": "烏鐵護手",
    "Bleed I": "流血 I",
    "Blood of the Warrior": "戰士之血",
    "Austere Garb": "樸素裝束",
    "Bleed IV": "流血 IV",
    "Boundless Energy I": "無盡能量 I",
    "Boundless Energy II": "無盡能量 II",
    "Bleed III": "流血 III",
    "Branching Fissures I": "分岔裂縫 I",
    "Boarding Hatchet": "登船斧",
    "Bounty II": "懸賞 II",
    "Branching Fissures II": "分岔裂縫 II",
    "Breath of the Mountains": "山地之息",
    "Bleed II": "流血 II",
    "Brambleslam": "荊棘猛擊",
    "Brutus' Lead Sprinkler": "布魯特斯的刑具",
    "Bounty I": "寶物 I",
    "Cadiro's Gambit": "卡迪羅的詭計",
    "Carved Targe": "雕刻圓盾",
    "Buckled Wraps": "帶扣裹手",
    "Charge Regulation": "充能調節",
    "Cast on Elemental Ailment": "元素異常狀態時施放",
    "Cassis Helm": "卡賽斯之盔",
    "Catalysing Elements": "催化元素",
    "Charged Mark": "蓄電印記",
    "Commander Greathelm": "指揮官巨盔",
    "Cinquedea": "五指短劍",
    "Chieftain Cuirass": "酋長胸甲",
    "Chaos Attunement": "混沌同調",
    "Cold Attunement": "冰冷同調",
    "Controlled Hazard": "危險抑制",
    "Concussive Spells": "震盪法術",
    "Constricting Command": "限制之令",
    "Compressed Duration II": "縮短持續時間 II",
    "Compressed Duration I": "縮短持續時間 I",
    "Cospri's Will": "卡斯普里意志",
    "Cooldown Recovery I": "冷卻時間恢復 I",
    "Cooldown Recovery II": "冷卻時間恢復 II",
    "Covered Sabatons": "遮蓋鎧靴",
    "Crater": "隕石坑",
    "Concentrated Area": "集中範圍",
    "Cryptic Leggings": "隱祕護腿",
    "Cryptic Crown": "隱祕之冠",
    "Creeping Chill": "寒冰蔓延",
    "Cross Slash": "縱橫劈斬",
    "Crystalline Shards": "結晶碎片",
    "Daggerfoot Shoes": "捷足輕鞋",
    "Cull The Weak": "撲殺弱者",
    "Cutlass": "軍用長刃",
    "Decree of Acuity": "敏銳敕令",
    "Death Mask": "死亡之面",
    "Deadly Resolve": "致死決意",
    "Decree of Flight": "翔天敕令",
    "Detailed Mitts": "精細長手套",
    "Daze": "目眩",
    "Double Vision": "雙重視界",
    "Dread Hatchet": "驚懼符文",
    "Detonate Living": "活體引爆",
    "Drillneck": "穿心",
    "Duality": "二元性",
    "Durability": "耐久",
    "Echoing Cry": "迴響戰吼",
    "Devour": "吞噬",
    "Electromagnetism": "磁化電極",
    "Efficiency I": "效率 I",
    "Elemental Armament I": "元素武裝 I",
    "Ember Greataxe": "餘燼巨斧",
    "Elemental Armament III": "元素武裝 III",
    "Elemental Weakness": "元素要害",
    "Encroaching Ground": "進逼地面",
    "Elemental Armament II": "元素武裝 II",
    "Engraved Bracers": "紋刻護腕",
    "Efficiency II": "效率 II",
    "Enduring Impact I": "堅忍衝擊 I",
    "Eternal March": "永恆行軍",
    "Entangle": "纏繞",
    "Escalating Poison": "遞增之毒",
    "Eternal Mark": "永恆印記",
    "Enduring Impact II": "堅忍衝擊 II",
    "Expand": "擴展",
    "Eonyr's Thunder": "伊歐涅的雷霆",
    "Exquisite Vest": "精美背心",
    "Eyes of the Runefather": "符文之父的視界",
    "Exposing Cry": "暴露戰吼",
    "Explosive Transmutation": "爆炸轉化",
    "Facebreaker": "毀面者",
    "Fairgraves' Curse": "費爾的詛咒",
    "Fan The Flames II": "灼炎扇舞II",
    "Fan The Flames": "灼炎扇舞I",
    "Feathered Raiment": "羽絨之衣",
    "Falchion": "彎刃劍",
    "Feral Invocation": "野性祈求",
    "Fist Of Kalguur": "卡爾葛之拳",
    "Flesh Crucible": "血肉坩堝",
    "Fire Attunement": "火焰同調",
    "For Utopia": "為了烏托邦",
    "Flame Breath": "火焰吐息",
    "Flax Sandals": "亞麻便鞋",
    "Forgotten Warden": "遺忘看守",
    "Forge Hammer": "鍛造之錘",
    "Forsaken Bangle": "遺落的手鐲",
    "Fortifying Cry": "堅韌之吼",
    "Freebooter Cap": "劫掠者便帽",
    "Freeze": "冰凍",
    "Frostflame Nova": "霜火新星",
    "Frozen Spite": "凍結怨恨",
    "Frost Darts": "寒霜之鏢",
    "Fury of the King": "帝王之怒",
    "Frenzied Riposte": "狂亂反擊",
    "Furious Slam": "狂暴重擊",
    "Geofri's Sanctuary": "吉爾菲的聖殿",
    "Gorge": "峽谷",
    "Gladiatorial Helm": "衛士之盔",
    "Fury of the Mountain": "山嶺之怒",
    "Golden Targe": "耀金圓盾",
    "Hardy Totems I": "堅韌圖騰 I",
    "Grim Pillars": "恐怖之柱",
    "Grinning Mask": "獰笑之面",
    "Hardy Totems II": "堅韌圖騰 II",
    "Harmonic Remnants II": "和諧的痕跡 II",
    "Heart of the Well": "水井之心",
    "Harmonic Remnants I": "和諧的痕跡 I",
    "Heightened Charges": "能量球增強",
    "Heightened Accuracy I": "強化命中 I",
    "Heightened Accuracy II": "強化命中 II",
    "Ferocious Roar": "兇猛怒吼",
    "Helbrym's Hide": "海爾賓姆的躲藏",
    "Hollow Shell": "空無披甲",
    "Horror's Flight": "驚懼飛掠",
    "Hulking Minions": "巨大召喚物",
    "Ice-Tipped Arrows": "冰鏃箭矢",
    "Hobble": "跛行",
    "Ignite I": "點燃 I",
    "Immaculate Adherence": "完美契合",
    "Ignite III": "點燃 III",
    "Imperial Greathelm": "帝國巨盔",
    "Ignite II": "點燃 II",
    "Iron Ward": "鋼鐵守護",
    "Jade Club": "玉製棍棒",
    "Ironbound": "鐵縛者",
    "Jagged Greataxe": "鋸齒巨斧",
    "Kalguuran Cuffs": "卡爾葛腕帶",
    "Kalguuran Forgehammer": "卡爾葛鍛造錘",
    "Inhibitor": "抑制劑",
    "Kaltenhalt": "冰霜之鏡",
    "Lasting Ground": "持續性地面",
    "Kris Knife": "波刃刀",
    "Leylines": "地脈",
    "Juggernaut Plate": "勇士鎧甲",
    "Life Leech II": "生命偷取 II",
    "Life Leech I": "生命偷取 I",
    "Life Leech III": "生命偷取 III",
    "Lightning Coil": "雷語",
    "Lightning Attunement": "閃電同調",
    "Lioneye's Glare": "獅眼的戰弓",
    "Living Bomb": "活體炸彈",
    "Liminal Coil": "臨界纏繞",
    "Loreweave": "智者織衫",
    "Living Lightning": "活躍閃電",
    "Living Lightning II": "活躍閃電 II",
    "Knockback": "擊退",
    "Lunar Assault": "月光突襲",
    "Magnetic Remnants": "磁性痕跡",
    "Lunar Blessing": "月光賜福",
    "Mark for Death": "死亡標記",
    "Mail Breaker": "鎖甲破壞者",
    "Magnified Area I": "增幅光環 I",
    "Mark for Death II": "死亡標記 II",
    "Magnified Area II": "增幅光環 II",
    "Mark of Siphoning": "汲取印記",
    "Mark of Siphoning II": "汲取印記 II",
    "Marohi Erqi": "爾奇的巨靈之錘",
    "Massive Mitts": "巨型長手套",
    "Mind of the Council": "議會之心",
    "Messer": "單手刀",
    "Minion Splash I": "召喚物擴散I",
    "Mirage Archer": "幻影射手",
    "Mana Leech": "魔力偷取",
    "Mortar Cannon": "迫擊砲",
    "Minion Splash II": "召喚物擴散II",
    "Multishot II": "多重射擊 II",
    "Morning Star": "晨星",
    "Mystic Raiment": "神秘之衣",
    "Murkshaft": "陰暗通道",
    "Nascent Hope": "萌芽希望",
    "Multishot I": "多重射擊 I",
    "Nightfall": "夜墜",
    "Ornate Ringmail": "華貴環甲",
    "Opening Move": "先聲奪人",
    "Nova Projectiles I": "新星投射物I",
    "Opportunity": "契機",
    "Nova Projectiles II": "新星投射物II",
    "Perfected Endurance": "絕對堅毅",
    "Persistent Ground II": "持續地面 II",
    "Outmaneuver": "出奇制勝",
    "Palm of the Dreamer": "幻夢者之掌",
    "Periphery": "邊陲",
    "Persistent Ground III": "持續地面 III",
    "Poison Spores": "劇毒孢子",
    "Overreach": "無遠弗屆",
    "Polished Bracers": "亮澤護腕",
    "Poison I": "中毒 I",
    "Poison II": "中毒 II",
    "Primal Markings": "野性標記",
    "Profane Cleaver": "粗劣砍斧",
    "Pounce": "猛撲",
    "Persistent Ground I": "持續地面 I",
    "Prolonged Duration II": "延長持續時間 II",
    "Rain of Blades": "刀刃之雨",
    "Prolonged Duration I": "延長持續時間 I",
    "Rampage": "暴怒",
    "Rapid Attacks II": "疾速攻擊 II",
    "Rapid Attacks I": "疾速攻擊 I",
    "Rapid Attacks III": "疾速攻擊 III",
    "Raven's Reflection": "渡鴉之映",
    "Potent Exposure": "強力曝曬",
    "Rapid Casting I": "疾速施法 I",
    "Rapid Casting II": "疾速施法 II",
    "Rapid Casting III": "疾速施法 III",
    "Reaver Glaive": "收割者長柄刀",
    "Poison III": "中毒 III",
    "Redemption": "救贖",
    "Ravenous Swarm": "貪婪蟲群",
    "Reinforced Totems I": "強化圖騰 I",
    "Remnant Potency I": "痕跡強度 I",
    "Reinforced Totems II": "強化圖騰 II",
    "Reefsteel Greaves": "礁鋼脛甲",
    "Remnant Potency II": "痕跡強度 II",
    "Refutation": "駁斥",
    "Remnants of Kalguur": "卡爾葛之痕",
    "Revered Vestments": "尊敬法衣",
    "Rending Apex": "撕裂頂點",
    "Reverie": "綺夢",
    "Remnant Potency III": "痕跡強度 III",
    "Rogue's Marker": "盜賊之印",
    "Runeforged Adherent Cuffs": "符鍛追隨者腕帶",
    "Runed Focus": "符文法器",
    "Rolling Magma": "熔岩翻騰",
    "Runeforged Ancestral Mail": "符鍛先祖鎖甲",
    "Runefather's Grasping Mail": "符文之父的貪婪鎧甲",
    "Runeforged Ancestral Tiara": "符鍛先祖頭冠",
    "Runeforged Austere Garb": "符鍛樸素裝束",
    "Runeforged Blacksteel Gauntlets": "符鍛烏鐵護手",
    "Runeforged Blacksteel Sabatons": "符鍛烏鋼鎧靴",
    "Runeforged Buckled Wraps": "符鍛帶扣裹手",
    "Runeforged Chieftain Cuirass": "符鍛酋長胸甲",
    "Runeforged Carved Targe": "符鍛雕刻圓盾",
    "Runeforged Commander Greathelm": "符鍛指揮官巨盔",
    "Runeforged Blades": "符煉刀刃",
    "Runeforged Covered Sabatons": "符鍛遮蓋鎧靴",
    "Repulsion": "排斥",
    "Runeforged Cryptic Crown": "符鍛隱祕之冠",
    "Runeforged Cryptic Leggings": "符鍛隱祕護腿",
    "Runeforged Detailed Mitts": "符鍛精細長手套",
    "Runeforged Freebooter Cap": "符鍛符鍛劫掠者便帽",
    "Runeforged Feathered Raiment": "符鍛羽絨之衣",
    "Runeforged Gladiatorial Helm": "符鍛衛士之盔",
    "Runeforged Grasping Mail": "符鍛貪婪鎧甲",
    "Runeforged Flax Sandals": "符鍛亞麻便鞋",
    "Runeforged Juggernaut Plate": "符鍛勇士鎧甲",
    "Runeforged Golden Targe": "符鍛耀金圓盾",
    "Runeforged Imperial Greathelm": "符鍛帝國巨盔",
    "Runeforged Grinning Mask": "符鍛獰笑之面",
    "Runeforged Daggerfoot Shoes": "符鍛捷足輕鞋",
    "Runeforged Kalguuran Cuffs": "符鍛卡爾葛腕帶",
    "Runeforged Kalguuran Forgehammer": "符鍛卡爾葛鍛造錘",
    "Runeforged Massive Mitts": "符鍛巨型長手套",
    "Runeforged Mystic Raiment": "符鍛神秘之衣",
    "Runeforged Reefsteel Greaves": "符鍛礁鋼脛甲",
    "Runeforged Morning Star": "符鍛晨星",
    "Runeforged Polished Bracers": "符鍛亮澤護腕",
    "Runeforged Runed Focus": "符鍛符文法器",
    "Runeforged Sacrificial Regalia": "符鍛獻祭法衣",
    "Runeforged Scoundrel Jacket": "符鍛流氓外衣",
    "Runeforged Secured Wraps": "符鍛牢固裹手",
    "Runeforged Sekhema Sandals": "符鍛絲克瑪便鞋",
    "Runeforged Tasalian Focus": "符鍛塔薩里奧法器",
    "Runeforged Seastorm Mantle": "符鍛海洋風暴披肩",
    "Runeforged Steelpoint Shoes": "符鍛鋼尖輕鞋",
    "Runeforged Tasalian Greaves": "符鍛塔薩里奧脛甲",
    "Runeforged Vermeil Circlet": "符鍛鍍金頭環",
    "Runeforged Thane Mail": "符鍛領主鎖甲",
    "Runeforged Weaver Leggings": "符鍛編織者護腿",
    "Runeforged Warlord Cuirass": "符鍛總督胸甲",
    "Runeforged Stratified Targe": "符鍛分層圓盾",
    "Runeforged Whorl Focus": "符鍛螺旋法器",
    "Runemastered Aberrant Sledge": "符煉怪異攻城錘",
    "Runemastered Ancestral Mail": "符煉先祖鎖甲",
    "Runemastered Ancient Leggings": "符煉遠古護腿",
    "Runemastered Ancient Visor": "符煉遠古護面盔",
    "Runemastered Ancient Mail": "符煉遠古鎖甲",
    "Runemastered Covered Sabatons": "符煉遮蓋鎧靴",
    "Runemastered Exquisite Vest": "符煉精美背心",
    "Runemastered Assassin Garb": "符煉刺客裝束",
    "Runemastered Primal Markings": "符煉野性標記",
    "Runemastered Ornate Ringmail": "符煉華貴環甲",
    "Runemastered Death Mask": "符煉死亡之面",
    "Runemastered Sacrificial Regalia": "符煉獻祭法衣",
    "Runemastered Revered Vestments": "符煉尊敬法衣",
    "Runemastered Tenebrous Crown": "符煉幽暗寶冠",
    "Runemastered Grasping Mail": "符煉貪婪鎧甲",
    "Runemastered Vermeil Circlet": "符煉鍍金頭環",
    "Runeseeker's Call": "符文探求者之喚",
    "Runemastered Venerable Defender": "符煉古老護衛盾",
    "Sacred Bloom": "聖綻之花",
    "Runemastered Utility Wraps": "符煉實用裹手",
    "Runic Reprieve": "符文喘息",
    "Sacrificial Offering": "犧牲奉獻",
    "Sacrificial Regalia": "獻祭法衣",
    "Runic Infusion": "符文灌注",
    "Sadist's Mercy": "殘虐者的慈悲",
    "Scoundrel Jacket": "流氓外衣",
    "Sanguis Heroum": "嗜血英雄",
    "Savage Fury": "殘猛狂怒",
    "Seastorm Mantle": "海洋風暴披肩",
    "Sekhema Sandals": "絲克瑪便鞋",
    "Secured Wraps": "牢固裹手",
    "Serle's Grit": "瑟雷的毅力",
    "Selfless Remnants": "無私痕跡",
    "Shankgonne": "香克戈涅",
    "Shattered Triskelion": "破碎三曲",
    "Short Fuse I": "易怒 I",
    "Short Fuse II": "易怒 II",
    "Scouring Flame": "淨化烈焰",
    "Siege Ballista": "攻城炮台",
    "Skittering Stone I": "飛掠之石 I",
    "Skittering Stone II": "飛掠之石 II",
    "Siphon Elements": "虹吸元素",
    "Spiteful Floret": "決恨花簇",
    "Skyfall": "天墜",
    "Spell Totem": "法術圖騰",
    "Snap": "迸裂",
    "Split Personality": "人格分裂",
    "Slow Potency": "緩速強度",
    "Steelpoint Shoes": "鋼尖輕鞋",
    "Shock": "感電",
    "Stratified Targe": "分層圓盾",
    "Static Shocks": "靜電震盪",
    "Streamlined Rounds": "子彈如流",
    "Stoicism I": "堅忍 I",
    "Surge of the Tide": "潮汐浪湧",
    "Sylvan's Effigy": "林木塑像",
    "Tasalian Greaves": "塔薩里奧脛甲",
    "Tasalian Focus": "塔薩里奧法器",
    "Stoicism II": "堅忍 II",
    "Stun II": "暈眩 II",
    "Tawhoan Greatclub": "塔赫亞巨棍棒",
    "Stun III": "暈眩 III",
    "Tenebrous Crown": "幽暗寶冠",
    "Tethering Bands": "解脫纏帶",
    "Tectonic Slams": "震波猛擊",
    "Stun I": "暈眩 I",
    "Thane Mail": "領主鎖甲",
    "The Flesh Poppet": "血肉傀儡",
    "The Last Lament": "臨終悲歌",
    "The Auspex": "觀鳥者",
    "The Raven's Flock": "渡鴉集束",
    "The Ordained": "神授命使",
    "The Sunken Vessel": "沉船",
    "The Triskelion Reforged": "再鑄三曲",
    "The Black Cat": "黑貓",
    "The Taming": "元素之章",
    "The Unleashed": "釋放者",
    "The Unborn Lich": "未誕生的巫妖",
    "The Whispering Ice": "冰點低語",
    "Thunderfist": "雷拳",
    "Thrill of the Kill": "殺戮渴望",
    "Thrashing Vines": "藤蔓痛打",
    "Totemic Greatclub": "圖騰巨棍棒",
    "Treasured Blade": "貴重刀刃",
    "Tornado": "龍捲風",
    "Thunderstorm": "閃電風暴",
    "Triskelion Cascade": "三曲爆發",
    "Twisted Empyrean": "畸變星穹",
    "Thrill of the Kill II": "殺戮渴望II",
    "Ultra Greatsword": "終極巨劍",
    "Uhtred's Chalice": "烏特雷的聖杯",
    "Unforeseen Consequences": "始料未及的後果",
    "Undying Hate": "不朽恨意",
    "Urgent Totems I": "應急圖騰 I",
    "Urgent Totems II": "應急圖騰 II",
    "Urgent Totems III": "應急圖騰 III",
    "Vanguard I": "無懼先鋒 I",
    "Utility Wraps": "實用裹手",
    "Valako's Roar": "瓦拉庫之吼",
    "Venerable Defender": "古老護衛盾",
    "Vanguard II": "無懼先鋒 II",
    "Tumult": "紛亂",
    "Vermeil Circlet": "鍍金頭環",
    "Vile Greataxe": "邪惡巨斧",
    "Vestige of Darkness": "幽暗殘餘",
    "Volcano": "火山",
    "Warlord Cuirass": "總督胸甲",
    "Voices": "嗓音",
    "Voltaic Barrier": "伏打電盾",
    "Walking Calamity": "行走災厄",
    "Whorl Focus": "螺旋法器",
    "Weaver Leggings": "編織者護腿",
    "Wardbound Minions": "戰縛召喚物",
    "Wolf Pack": "召喚惡狼",
    "Wing Blast": "翅翼猛襲",
    "Grasping Mail": "貪婪鎧甲",
    "Trarthan Cannon": "特拉特斯巨砲"
  });
  Object.assign(DICT, {
    // ✅ v4.9 高槓桿詞根補譯（2 鍵吃掉 835/3882 筆物品名）
    //   體檢發現：物品語料 3882 筆中仍有 1004 筆「基底前綴詞」沒翻（如 Runeforged Smuggler Coat → Runeforged 走私者外套），
    //   去重後共 137 個殘留 token，其中這 2 個就佔 835 次（Runeforged 427 + Runemastered 408）。
    //   來源（poe2db.tw 逐頁取證，data-tabname）：
    //     Runeforged_Adherent_Cuffs   -> 符鍛追隨者腕帶   → Runeforged   = 符鍛（另 tw_items.json 有 符鍛海盜外套/符鍛皮革背心 等大量同例）
    //     Runemastered_Smuggler_Coat  -> 符煉走私者外套   → Runemastered = 符煉
    //     Runemastered_Veridical_Chain-> 符煉幻象鎖鏈    （交叉驗證）
    //     Runemastered_Exquisite_Vest -> 符煉精美背心    （交叉驗證）
    //   補詞根而非逐條登全名：靠 trText 組合即可覆蓋全部 Runeforged/Runemastered + 基底名的組合。
    "Runeforged": "符鍛",
    "Runemastered": "符煉"
  });
  Object.assign(DICT, {
    // ✅ v4.10 詞根批次補譯（78 詞根 + 70 條全名，共 148 鍵）
    //   來源：poe2db.tw 逐頁取證（data-tabname 去掉 <small>），共 174/176 筆成功；
    //         [DNT] 內部測試物 2 筆玩家看不到，依硬規則不臆測、不登錄。
    //   反推法：全名只剩 1 個殘留英文 token 時，用「官方譯名 = 左側已譯 + 該詞 + 右側已譯」對位取出詞根。
    //   兩道安全網：
    //     ① 同一 token 的候選譯名必須全部一致（本次 0 個歧義）。
    //     ② 逐詞根試加後重掃全部 3882 筆語料，任何「原本已翻乾淨」的項目被弄髒就撤銷（本次撤銷 0 個）；
    //        另複查確認 78 個詞根對既有的 3679 筆正確譯名「零改動」（純增量，不覆寫既有譯名）。
    //   對位失敗（如 Decree of Loyalty／The Master's Reach 等語序不同者）一律改用官方全名登錄。
    "Absent": "虛無",
    "Abyss Tablet": "深淵碑牌",
    "Abyssal Flail": "深淵鏈錘",
    "Akoyan": "艾古亞",
    "Alpha": "統領",
    "Ancestor Tower Shield": "先祖塔盾",
    "Animus Exchange": "意志轉換",
    "Animus Splinters": "意志斷片",
    "Artillery": "砲火",
    "Ashbark": "燼木",
    "Battle": "戰",
    "Biostatic Ring": "恆生之戒",
    "Blackfire": "黑火",
    "Blacksteel Crest Shield": "烏鋼紋章盾",
    "Blazing": "燃焰",
    "Bloodletting": "出血",
    "Break": "破壞",
    "Brittle Armour": "易碎鎧甲",
    "Changeling": "變形",
    "Charge": "充能",
    "Cinderbark": "灰樹皮",
    "Concussive": "震盪",
    "Conductive": "傳導",
    "Corona": "日冕",
    "Cruel": "殘酷",
    "Cruel Hegemony Overseer Tablet": "殘暴霸權",
    "Cuffs": "腕帶",
    "Desert Buckler": "沙漠輕盾",
    "Distorted": "歪曲",
    "Drakeskin Boots": "龍膚長靴",
    "Dreaming Quarterstaff": "夢境細杖",
    "Dueling": "單挑",
    "Elegant": "優雅",
    "Embellished": "點綴",
    "Empowered": "強化",
    "Energy Capacitor": "儲能",
    "Eternal Rage": "無盡怒火",
    "Eventide Petals Runemastered Veridical Chain": "暮色瓣落",
    "Eventide Petals Veridical Chain": "暮色瓣落",
    "Familial": "家族",
    "Fang": "銳爪",
    "Flared Boots": "閃耀長靴",
    "Forking": "歧路",
    "Fragments Of The Past": "往昔碎片",
    "Frenzied": "狂亂",
    "Fungal": "真菌",
    "Fury": "怒火",
    "Galvanic": "電能",
    "Glacial": "冰川",
    "Grasping Ring": "抓取之戒",
    "Great Flail": "大型鏈錘",
    "Guardian": "衛者",
    "Guiding Palm of the Eye Shrine Sceptre": "引導之掌：眼",
    "Guiding Palm of the Heart Shrine Sceptre": "引導之掌：心",
    "Guiding Palm of the Mind Shrine Sceptre": "引導之掌：靈",
    "Hawk": "翔鷹",
    "Healing": "治癒",
    "Heartwood Shortbow": "赤木之弓",
    "Heavy": "重",
    "Hefty Quarterstaff": "堅固細杖",
    "Howling": "狂嚎",
    "Hysseg's Claw Familial Talisman": "希塞格之爪",
    "Hysseg's Claw Runeforged Familial Talisman": "希塞格之爪",
    "Hysseg's Claw Runemastered Familial Talisman": "希塞格之爪",
    "Inexorable": "無情",
    "Invoking": "祈喚",
    "Irradiated Tablet": "輻照碑牌",
    "Jade": "翠玉",
    "Kinetic Ring": "動力之戒",
    "Lament": "悼亡",
    "Laminate Buckler": "層壓輕盾",
    "Lavianga's Spirits Gargantuan Mana Flask": "拉維安加之泉",
    "Lumbering": "笨重",
    "Maji": "聖賢",
    "Manifestations": "顯化",
    "Mastered Domain Irradiated Tablet": "主宰領地",
    "Mnemonic Ring": "憶念之戒",
    "Nettle": "蕁麻",
    "Obliterator": "毀滅者之",
    "Oil Barrage": "黏油轟擊",
    "Omen of Recombination": "重組之兆",
    "Oneiric Ring": "夢境之戒",
    "Overseer Tablet": "總督碑牌",
    "Panther": "花豹",
    "Paralysing": "麻木",
    "Parrying": "格擋",
    "Pearl Buckler": "珍珠輕盾",
    "Pearlescent Amulet": "珠光項鍊",
    "Perching": "棲羽",
    "Permafrost": "永凍",
    "Piercing": "穿刺",
    "Portent": "惡兆",
    "Powered by Verisium": "維里西姆強化",
    "Practical": "實用",
    "Primal": "原始",
    "Projectile": "投射物",
    "Rabid": "狂暴",
    "Ravenous": "貪婪",
    "Reaping": "死神",
    "Refined": "精製",
    "Reflecting": "映像",
    "Roaring": "咆哮",
    "Runeforged Ancestor Tower Shield": "符鍛先祖塔盾",
    "Runeforged Blacksteel Crest Shield": "符鍛烏鋼紋章盾",
    "Runeforged Desert Buckler": "符鍛沙漠輕盾",
    "Runeforged Drakeskin Boots": "符鍛龍膚長靴",
    "Runeforged Flared Boots": "符鍛閃耀長靴",
    "Runeforged Laminate Buckler": "符鍛層壓輕盾",
    "Runeforged Pearl Buckler": "符鍛珍珠輕盾",
    "Runeforged Seer Crest Shield": "符鍛先知紋章盾",
    "Runeforged Tawhoan Tower Shield": "符鍛塔赫亞塔盾",
    "Runeforged Wayward Crest Shield": "符鍛剛愎紋章盾",
    "Runemastered Veridical Chain": "符煉幻象鎖鏈",
    "Runemastered Warding Quarterstaff": "符煉庇護細杖",
    "Runic": "符文",
    "Sacrificial": "獻祭",
    "Season of the Hunt Overseer Tablet": "狩獵季節",
    "Seer Crest Shield": "先知紋章盾",
    "Sinew": "韌筋",
    "Sirenscale": "海妖鱗",
    "Skullcrusher Quarterstaff": "碎顱細杖",
    "Smooth Quarterstaff": "平滑細杖",
    "Soaring": "展翼",
    "Spiny": "尖錐",
    "Splinter of Lorrata Hardwood Spear": "蘿拉塔裂片",
    "Splinter of Lorrata Runeforged Hardwood Spear": "蘿拉塔裂片",
    "Splinter Totem I": "殘片圖騰 I",
    "Splinter Totem II": "殘片圖騰 II",
    "Stalking": "獵跡",
    "Stoat": "白鼬",
    "Stone Flail": "岩石鏈錘",
    "Tawhoan Tower Shield": "塔赫亞塔盾",
    "Temple Tablet": "神廟碑牌",
    "The Grand Project Irradiated Tablet": "偉大計劃",
    "Thunder": "天雷",
    "Toxic": "毒素",
    "Tribal": "部落",
    "Twisted": "扭曲",
    "Two-Stone": "雙玉",
    "Veridical Chain": "幻象鎖鏈",
    "Vicious": "惡毒",
    "Visions of Paradise Irradiated Tablet": "天堂異象",
    "Vitalic Ring": "維生之戒",
    "Voltfang": "伏特之牙",
    "Warding Quarterstaff": "庇護細杖",
    "Wayward Crest Shield": "剛愎紋章盾",
    "Wildwood": "荒林",
    "Wrath": "暴怒",
    //   v4.10 追加（對位失敗者改登官方全名，poe2db.tw 取證）：
    //     Decree of Loyalty -> 忠誠敕令 （與既有 Decree of Acuity→敏銳敕令 / Decree of Flight→翔天敕令 同源慣例）
    //     The Master's Reach -> 主宰之觸 （poe2db.tw/tw/The_Master's_Reach；The_Masters_Reach 同頁同值交叉驗證）
    "Decree of Loyalty": "忠誠敕令",
    "The Master's Reach": "主宰之觸"
  });
  // ✅ v4.13 裝備基底補譯（全面覆蓋率掃描後補，poe2db.tw data-tabname 實證，48 筆）
  Object.assign(DICT, {
    "Golden Mantle": "黃金戰甲",
    "Tournament Mail": "競技鎖甲",
    "Colosseum Plate": "決鬥之鎧",
    "Venerated Mantle": "崇敬披肩",
    "Sentinel Greathelm": "守望巨盔",
    "Goliath Greathelm": "巨靈巨盔",
    "Gallant Helm": "無畏之盔",
    "Lavish Crown": "奢華之冠",
    "Abyssal Cuirass": "深淵胸甲",
    "Glorious Plate": "榮耀戰鎧",
    "Archon Crown": "統治者之冠",
    "Monument Greaves": "豐碑脛甲",
    "Grand Mitts": "宏偉長手套",
    "Flexile Sabatons": "易曲鎧靴",
    "Totemic Greaves": "圖騰脛甲",
    "Ancient Gauntlets": "遠古護手",
    "Gilt Leggings": "鍍金護腿",
    "Pious Leggings": "虔誠護腿",
    "Bold Sabatons": "醒目鎧靴",
    "Golden Obi": "金羽腰帶",
    "Aureate Targe": "鍍金圓盾",
    "Mosaic Targe": "鑲嵌圓盾",
    "Grand Targe": "宏偉圓盾",
    "Golden Hoop": "金環",
    "Golden Caligae": "黃金纏鞋",
    "Greatbow": "巨弓",
    "Ethereal Blade": "虛空刀刃",
    "Studded Sandals": "鑲釘便鞋",
    "Elaborate Sandals": "精美便鞋",
    "Golden Flame": "黃金聖炎",
    "Golden Greaves": "黃金脛甲",
    "Golden Bracers": "黃金臂甲",
    "Golden Wreath": "金黃花環",
    "Bladed Shoes": "片狀輕鞋",
    "Fists of Stone": "磐石之拳",
    "Hardened Bracers": "硬化護腕",
    "Noble Circlet": "貴族頭環",
    "Shaded Mask": "陰影之面",
    "Mail Coat": "鎖甲外套",
    "Imperial Robe": "帝國長袍",
    "Hardleather Coat": "硬皮外套",
    "Torment Jacket": "苦難外衣",
    "Arcane Raiment": "奧術之衣",
    "Clandestine Jacket": "隱蔽外衣",
    "Monastic Garb": "僧侶裝束",
    "Twilight Tiara": "暮光頭冠",
    "Devout Garb": "虔誠裝束",
    "Golden Plate": "黃金鎧甲"
  });
  // ✅ v4.14 寶石名補譯（實站抽查確認為真實 POE2 技能/輔助寶石，poe2db.tw data-tabname 實證，43 筆）
  //   最長鍵優先機制確保整名鍵先於 Fire/Lightning/Ice/Bolt/Pact 等單詞鍵，不會汙染基底/藥劑譯名。
  Object.assign(DICT, {
    "Untether": "解脫",
    "Abyssal Pact": "深淵冥約",
    "Coiling Bolts": "寂纏彈",
    "Discipline": "紀律",
    "Chaos Bolt": "混沌弩箭",
    "Decompose": "分解",
    "Bone Blast": "骨之爆破",
    "Enervating Nova": "超能新星",
    "Dark Pact": "暗夜血契",
    "Feast of Flesh": "血肉盛宴",
    "Exsanguinate": "抽血",
    "Firebolt": "火彈",
    "Freezing Shards": "冰凍裂片",
    "Heart of Ice": "冰雪之心",
    "Icestorm": "冰風暴",
    "Impurity": "不淨",
    "Lightning Bolt": "雷彈",
    "Malice": "絕滅恨惡",
    "Mana Drain": "魔力吸取",
    "Purity of Fire": "火焰淨化",
    "Purity of Ice": "冰霜淨化",
    "Fulmination": "劇烈爆發",
    "Power Siphon": "力量抽取",
    "Purity of Lightning": "閃電淨化",
    "Sigil of Power": "咒符之力",
    "Spellslinger": "拋法者",
    "Reap": "收割",
    "Soulrend": "靈體撕裂",
    "Spiraling Conspiracy": "邪鴉旋纏",
    "Skeletal Warrior": "骷髏戰士",
    "Wither": "死亡凋零",
    "Prolonged Duration III": "延長持續時間 III",
    "Invocation": "祈願",
    "Volatile Dead": "致命之息",
    "Infusion": "注入",
    "Enervation": "削弱",
    "Spreading Frost": "擴散寒冰",
    "Frozen Vortex": "凍結漩渦",
    "Hoarfrost": "白霜",
    "Flame Pillar": "火炎之柱",
    "Soulbreaker": "破魂者",
    "Adhesive Grenades III": "黏性擲彈 III",
    "Undermine": "破壞"
  });
  // ✅ v4.15 物品類別補譯：Focus → 法器（pathofexile2.tw 官方譯名，截圖回報漏翻）
  Object.assign(DICT, {
    "Focus": "法器"
  });
  // ✅ v4.2 優化：自動大小寫變體展開 —— 根治「原生全大寫 DOM」整類漏翻
  //   POE2 trade 大量下拉/標籤文字是原生全大寫（SCEPTRE / NORMAL / OMENS…），
  //   v3.6 / v3.7 / v4.1 皆曾因此漏翻，過去只能手動為每鍵補「大寫 + Title Case」雙保險。
  //   初始化時自動為每個鍵生成全大寫變體：日後新增任一鍵即自動具備大寫匹配能力。
  //   已存在的同名鍵維持原值不被覆蓋；過長鍵（多為物品全名，UI 極少全大寫）略過以控制規模。
  const AUTO_UPPER = new Set();   // 記錄自動生成的變體鍵（反向表需排除）
  // ✅ v4.19 基底物品 / 靈魂核心 / 碎片「整名」補譯（partial 掃描發現：舊邏輯只翻後綴、漏整名，
  //   例如 Gladiator Armour 只翻成「Gladiator 護甲」；poe2db.tw/tw/<slug> data-tabname 實證，25 筆）
  Object.assign(DICT, {
    "Gladiator Armour": "衛士護甲",
    "Slayer Armour": "處刑者護甲",
    "Zenith Vestments": "極盛法衣",
    "Guardian Greathelm": "守護者巨盔",
    "Righteous Cuffs": "正義腕帶",
    "Signet Cuffs": "徽印腕帶",
    "Phalanx Tower Shield": "方陣塔盾",
    "Defiant Tower Shield": "忤逆塔盾",
    "Stoic Crest Shield": "堅忍紋章盾",
    "Empyreal Crest Shield": "蒼天紋章盾",
    "Deified Crest Shield": "神化紋章盾",
    "Tempered Rune": "鍛煉符文",
    "Greater Tempered Rune": "高階鍛煉符文",
    "Atziri's Soul Core of Vitality": "阿茲里的活力靈魂核心",
    "Jiquani's Soul Core of Automation": "吉卡尼的自動化靈魂核心",
    "Jiquani's Soul Core of Malediction": "吉卡尼的惡語靈魂核心",
    "Jiquani's Soul Core of Targeting": "吉卡尼的索敵靈魂核心",
    "Jiquani's Soul Core of Rallying": "吉卡尼的號召靈魂核心",
    "Jiquani's Soul Core of Radiance": "吉卡尼的輝耀靈魂核心",
    "Jiquani's Soul Core of Severing": "吉卡尼的斷切靈魂核心",
    "Jiquani's Soul Core of Rippling": "吉卡尼的漣漪靈魂核心",
    "Fragment of the Hydra": "九頭蛇斷片",
    "Fragment of the Chimera": "奇美拉斷片",
    "Fragment of the Phoenix": "鳳凰斷片",
    "Fragment of the Minotaur": "牛頭斷片",
  });

  // ✅ v4.20 基底/護符/符文/靈魂核心/武器/寶石「整名」補譯（全面覆蓋率掃描 partial 清單發現：
  //   舊邏輯只翻後綴基底型、漏前綴形容詞/專名，如 Lupine Sceptre→Lupine 權杖、Golden Shield→Golden 盾牌；
  //   poe2db.tw data-tabname 實證整名後補入。53 筆皆 POE2 交易物（基底型已可翻，證明物品在 POE2 交易系統）；
  //   另 25 筆 fullGap 經 poe2db /tw/ 實證為 POE1 污染（Scarab/To-the-Goddess/Leaguestone/legacy gem），不補。
  Object.assign(DICT, {
    "Lesser Tempered Rune": "低階鍛煉符文",
    "Cleansing Charm": "淨化護符",
    "Gilded Expedition Scarab": "聖甲蟲：鍍金探險",
    "Winged Expedition Scarab": "聖甲蟲：展翅探險",
    "Jiquani's Soul Core of Quaking": "吉卡尼的震顫靈魂核心",
    "Jiquani's Soul Core of Munitions": "吉卡尼的彈藥靈魂核心",
    "Jiquani's Soul Core of Snares": "吉卡尼的陷阱靈魂核心",
    "Jiquani's Soul Core of Abundance": "吉卡尼的豐饒靈魂核心",
    "Jiquani's Soul Core of Squalls": "吉卡尼的狂風靈魂核心",
    "Jiquani's Soul Core of Thundering": "吉卡尼的雷鳴靈魂核心",
    "Atziri's Soul Core of Devotion": "阿茲里的奉獻靈魂核心",
    "Atziri's Soul Core of Alacrity": "阿茲里的敏捷靈魂核心",
    "Atziri's Soul Core of Inoculation": "阿茲里的免疫靈魂核心",
    "Double Limb Bow": "雙肢弓",
    "Cumbrous Crossbow": "笨重十字弓",
    "Dedalian Crossbow": "精巧十字弓",
    "Esoteric Crossbow": "秘傳十字弓",
    "Anima Quarterstaff": "靈魂細杖",
    "Graceful Quarterstaff": "優雅細杖",
    "Crude Claw": "簡陋爪",
    "Pict Claw": "皮克特爪",
    "Wolfbone Claw": "狼骨爪",
    "Forked Claw": "叉狀爪",
    "Plated Claw": "華麗爪",
    "Edged Claw": "鋒利爪",
    "Arced Claw": "弧形爪",
    "Hooked Claw": "鉤爪",
    "Razorglass Claw": "剃刀玻璃爪",
    "Sharktooth Claw": "鯊顎爪",
    "Armoured Claw": "裝甲爪",
    "Talon Claw": "猛禽爪",
    "Lupine Sceptre": "兇殘權杖",
    "Ochre Sceptre": "赤色權杖",
    "Devouring Sceptre": "吞噬權杖",
    "Clasped Sceptre": "握扣權杖",
    "Devotional Sceptre": "虔誠權杖",
    "Aromatic Sceptre": "芳香權杖",
    "Pious Sceptre": "敬神權杖",
    "Hallowed Sceptre": "聖潔權杖",
    "Spriggan Staff": "狡詐長杖",
    "Rending Staff": "撕裂長杖",
    "Dark Staff": "黑暗長杖",
    "Offering Wand": "奉獻法杖",
    "Frigid Wand": "冰冷法杖",
    "Torture Wand": "暴虐法杖",
    "Primordial Wand": "原始法杖",
    "Golden Shield": "黃金盾牌",
    "Aegis Buckler": "神禦輕盾",
    "Leatherplate Boots": "皮甲長靴",
    "Embroidered Boots": "刺繡長靴",
    "Adorned Gloves": "奢華手套",
    "Mirror of Refraction": "鏡面折射",
    "Relentless Rage": "無盡怒火",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.29 分類標籤自動同步（10 筆）
    //   來源：trade2 /data/stats、/data/static、/data/items 的 group id 對齊 EN/TW label。
    "Pseudo": "偽屬性",
    "Explicit": "隨機屬性",
    "Implicit": "固性屬性",
    "Enchant": "附魔",
    "Augment": "增幅",
    "Skill": "技能",
    "Runes": "符文",
    "Waystones": "換界石",
    "Flasks": "藥劑",
    "Maps": "地圖",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.29 傳奇名自動同步（7 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Splinter of Lorrata": "蘿拉塔裂片",
    "Guiding Palm of the Heart": "引導之掌：心",
    "Guiding Palm of the Eye": "引導之掌：眼",
    "Guiding Palm of the Mind": "引導之掌：靈",
    "Hysseg's Claw": "希塞格之爪",
    "Lavianga's Spirits": "拉維安加之泉",
    "Mastered Domain": "主宰領地",
  });



  Object.assign(DICT, {
    // 🤖 v4.54 篩選介面官方文案對齊（27 條 × Title Case；大寫變體由 expandCaseVariants 自動展開）
    //   來源：pathofexile.com /api/trade2/data/filters 與 pathofexile.tw 同端點，逐節點結構對齊。
    //   臺服官方 text 為權威譯名，零臆測；長串鍵依 KEYS 長度降序優先命中，修復中英混雜。
    "Instant Buyout and In Person": "即刻購買以及面對面交易",
    "Instant Buyout": "即刻購買",
    "In Person (Online in League)": "面對面交易(聯盟在線)",
    "In Person (Online)": "面對面交易(在線)",
    "Item Category": "道具分類",
    "Any One-Handed Melee Weapon": "任何單手近戰武器",
    "Any Flask": "任何藥劑",
    "Any Non-Unique": "非傳奇道具",
    "Item Quality": "道具品質",
    "Critical Chance": "暴擊機率",
    "Augmentable Sockets": "可增幅插槽",
    "Total Augment Sockets": "總增幅插槽",
    "Waystone Tier": "換界石階級",
    "Waystone Packsize": "換界石怪物群大小",
    "Waystone IIR": "換界石物品稀有度",
    "Monster Rarity": "怪物稀有度",
    "Waystone Revives": "換界石復活次數",
    "Waystone Gold": "換界石金幣數量",
    "Waystone Experience": "換界石經驗值獲取",
    "Gem Level": "寶石等級",
    "Gem Sockets": "寶石插槽",
    "Barya Sacred Water": "巨靈之幣神聖之水",
    "Unidentified Tier": "未鑑定階級",
    "Price with Note": "標價：",
    "No Listed Price": "無定價",
    "Buyout Price": "直購價",
    "Exalted or Divine Orbs": "崇高石或神聖石",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.61 物品名自動同步（25 筆）
    //   來源：pathofexile.tw /api/trade2/data/static，entry id 對齊，臺服權威譯名。
    "Sevira's First Signet": "瑟薇拉的第一圖印",
    "Sevira's Second Signet": "瑟薇拉的第二圖印",
    "Sevira's Third Signet": "瑟薇拉的第三圖印",
    "Crimson Iron": "腥紅鐵錠",
    "Sanguine Iron": "緋紅鐵錠",
    "Sovereign Iron": "君王鐵錠",
    "Crimson Copper": "腥紅銅錠",
    "Scarlet Hide": "鮮紅皮革",
    "Incurable Hide": "無救皮革",
    "Undying Hide": "不死皮革",
    "Crimson Leather": "腥紅皮革",
    "Vermilion Gold": "朱紅金錠",
    "Auric Gold": "燦燿金錠",
    "Eternal Gold": "永恆金錠",
    "Crimson Silver": "腥紅銀錠",
    "Raw Bloodstone": "粗劣血石",
    "Bloodvial of Komaki": "科馬凱的血瓶",
    "Bloodvial of Eldra": "艾爾德拉的血瓶",
    "Bloodvial of Rithva": "瑞瑟瓦的血瓶",
    "Bloodvial of Sevira": "瑟薇拉的血瓶",
    "Bloodstone of Sevira": "瑟薇拉的血石",
    "Rune of Liberation": "崇敬解放符文",
    "Ancient Rune of Extraction": "遠古榨取符文",
    "Ancient Rune of Blades": "遠古刀刃符文",
    "Ancient Rune of Mechanism": "遠古機關符文",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.61 傳奇名自動同步（17 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Belmund's Bane": "貝爾蒙德之災",
    "Ashcaller": "灰燼行者",
    "Windripper": "裂風",
    "Agnar": "艾格納",
    "Hiltless": "長卷",
    "Oro's Sacrifice": "歐羅的貢品",
    "Ako's Answer": "艾寇的答案",
    "Pledge of Absolution": "赦免宣言",
    "Nightwalker": "夜行者",
    "Kaom's Roots": "岡姆的穩重之靴",
    "The Wanderer": "漂泊旅者",
    "The Biting Gale": "噬咬狂風",
    "The Leviathan": "利維坦",
    "Fidelio": "費德里歐",
    "Abyssus": "深淵之喚",
    "Molten Tenet": "熔火信條",
    "Siegebreaker": "突圍",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.61 篩選介面官方文案自動同步（1 筆）
    //   來源：GGG EN /data/filters 與臺服 TW /data/filters 逐節點結構對齊，臺服 text 為權威譯名，零臆測。
    "Trap": "陷阱",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.62 分類標籤自動同步（1 筆）
    //   來源：trade2 /data/stats、/data/static、/data/items 的 group id 對齊 EN/TW label。
    "Forgemarks & Bloodmarks": "熔爐標記 & 鮮血標記",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.62 傳奇名自動同步（39 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Seske's Spoon": "瑟絲可的湯匙",
    "Viper's Pledge": "毒蛇之誓",
    "Grasp of Undeath": "不死之握",
    "Shattered Moon": "破碎之月",
    "Greentusk": "綠獠牙",
    "Elysium": "至福樂土",
    "Benevolence": "仁",
    "The Flame of Hope": "希望之火",
    "Ervig's Cane": "厄維格之杖",
    "Screamcatcher": "捕嘯者",
    "The Watcher in the Dark": "黑暗中的看守者",
    "Shiversting": "寒光劍",
    "Edge of Confluence": "匯流之刃",
    "Hand of Weeping Black": "潸黯之手",
    "Death's Hand": "死神之手",
    "The Sands of Time": "時間之砂",
    "Riptide": "碎浪",
    "Ancestral Arbalest": "先祖鋼弩",
    "Dreamer's Benediction": "幻夢者之賜福",
    "The Celestial Brace": "眾星援護",
    "Seven-League Step": "盟誓之跡",
    "Torchoak Step": "火柳之步",
    "Duskblight": "日落破滅",
    "Vow of Naoma": "納歐瑪之誓",
    "Sorrowshroud": "哀傷幽影",
    "Daresso's Defiance": "德瑞索的衛衣",
    "Horns of Brynden": "賓登之角",
    "The Honoured Dead": "光榮死者",
    "The Hallowed Monarch": "受祈聖君",
    "Vile Communion": "穢惡聖餐",
    "Nighthowl": "夜嚎",
    "Dreadroar": "懼吼",
    "Fellflight": "邪掠",
    "Bonemeld": "骨融",
    "Spinehail": "脊雹",
    "The Thaumic Draw": "奇術凝矢",
    "Solerai's Radiance": "索拉萊的輝耀",
    "Stalwart Ode": "堅毅頌歌",
    "Aegis Aurora": "幻芒聖盾",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.63 傳奇名自動同步（3 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Makoto": "誠",
    "Hinekora's Will": "悉妮蔻拉之志",
    "Pale Sovereign's Demand": "蒼白君主的號令",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.64 傳奇名自動同步（5 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Sable Edge": "漆黑之刃",
    "Penance": "贖罪",
    "Cradle of Blood": "鮮血搖籃",
    "Reins of the Lord": "君主之韁",
    "Belmund's Bandolier": "貝爾蒙德的彈袋",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.65 傳奇名自動同步（1 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Caged Mammoth": "囚籠猛獸",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.67 物品名自動同步（3 筆）
    //   來源：pathofexile.tw /api/trade2/data/static，entry id 對齊，臺服權威譯名。
    "Sanguar Resin": "腥紅銅錠",
    "Sanguar Thread": "腥紅皮革",
    "Sanguar Oil": "腥紅銀錠",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.67 傳奇名自動同步（1 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Echo of Kalandra": "卡蘭德的迴響",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.75 物品名自動同步（7 筆）
    //   來源：pathofexile.tw /api/trade2/data/static，entry id 對齊，臺服權威譯名。
    "Mark of Silas": "賽拉斯之印",
    "Panther Idol": "花豹魔偶",
    "Hawk Idol": "翔鷹魔偶",
    "Stoat Idol": "白鼬魔偶",
    "Bat Idol": "蝙蝠魔偶",
    "Essence of the Sanguar": "桑古爾精髓 ",
    "Bloodbound Essence": "血縛精髓",
  });

  Object.assign(DICT, {
    // 🤖 AUTO v4.75 傳奇名自動同步（4 筆）
    //   來源：poe2db.tw /us/Unique_item 與 /tw/Unique_item，靠 slug 配對（官方端點無傳奇資料）。
    "Goldshaper": "塑金者",
    "Gatecrasher": "破門者",
    "Zalatl's Ire": "札爾特之怒",
    "Anoint in Blood": "鮮血祝聖",
  });













  (function expandCaseVariants() {
    const add = {};
    for (const k in DICT) {
      if (k.length > 40) continue;
      const up = k.toUpperCase();
      if (up !== k && DICT[up] === undefined) { add[up] = DICT[k]; AUTO_UPPER.add(up); }
    }
    Object.assign(DICT, add);
  })();
  const KEYS = Object.keys(DICT).sort((a, b) => b.length - a.length);
  // v3.4：英文鍵改「單詞邊界」替換——修復短鍵吃掉長詞內部（PINNACLE KEY→標記NACLE KEY、ADMIN→AD最小）。
  //  首尾皆為英數的鍵走正則（lookbehind/lookahead 擋住單詞內部；詞尾可選 -s/-es 併入匹配，複數統一成中文不留 s），
  //  其餘（首尾含符號者）維持原子字串替換。KEYRX 快取避免重複編譯。
  const KEYRX = {};
  function keyRx(k) {
    let r = KEYRX[k];
    if (!r) {
      r = KEYRX[k] = new RegExp('(?<![A-Za-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:es|s)?(?![A-Za-z0-9])', 'g');
    }
    return r;
  }
  // v4.2：自動展開全大寫變體使鍵數倍增，故加一層記憶化快取。
  //   trade 站會反覆渲染相同標籤（下拉選項、欄位名），命中率極高；純函式故安全。
  const TR_CACHE = new Map();
  function trText(t) {
    if (!t) return t;
    const cached = TR_CACHE.get(t);
    if (cached !== undefined) return cached;
    let o = t;
    for (const k of KEYS) {
      if (o.indexOf(k) === -1) continue;
      o = (/^[A-Za-z0-9]/.test(k) && /[A-Za-z0-9]$/.test(k)) ? o.replace(keyRx(k), DICT[k]) : o.split(k).join(DICT[k]);
    }
    if (TR_CACHE.size > 6000) TR_CACHE.clear();   // 上限保護，避免長期瀏覽下無限增長
    TR_CACHE.set(t, o);
    return o;
  }
  // v3.7 原優化：偵測祖先 text-transform:uppercase → 把輸入轉大寫再匹配，修「DOM 為 Title Case、CSS 顯示大寫」漏翻。
  // v4.18 重寫：原實作對「每個文字節點」都往上 getComputedStyle 最多 5 層（極慢，是頁面卡頓主因）。
  //   自 v4.2 起 expandCaseVariants() 已為所有 ≤40 字元鍵自動生成全大寫變體，大寫變體與原鍵同譯，
  //   故改用「懶惰回退」：原文字翻不出時再試一次全大寫（命中率極高、且只多一次快取查詢，無 getComputedStyle），
  //   語義不變、速度大增，還能多翻到「DOM 為 Title Case 但僅登錄大寫變體」的詞。→ 移除 hasUpperAncestor。
  // 除錯開關：設為 true 後，F12 Console 會看到 [POE2-ZH] 開頭的漏網英文標籤清單，方便截圖前全面檢測。
  const DEBUG_LOG_UNTRANSLATED = false;
  const UI_CONTAINER_SELECTOR = '.filters,.filter,.search-panel,.query,.trade-panel,.stat-group,.stat-filters,.filter-body';
  function maybeLogUntranslated(node, result) {
    if (!DEBUG_LOG_UNTRANSLATED) return;
    if (result !== node.nodeValue) return; // 已翻譯不記
    const text = node.nodeValue;
    if (!text || !/[A-Za-z]{3,}/.test(text)) return; // 至少 3 個連續英文字母才算
    const p = node.parentNode;
    if (p && p.closest && p.closest(UI_CONTAINER_SELECTOR)) {
      console.log('[POE2-ZH] 漏網英文: %c%s%c (parent: %s)', 'color:#ff6b6b', text, 'color:inherit', p.tagName + (p.className ? '.' + p.className.split(' ').slice(0,3).join('.') : ''));
    }
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      const p = node.parentNode;
      if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) return;
      const raw = node.nodeValue;
      let n = trText(raw);
      if (n === raw) {
        // v4.18 懶惰回退：原文字翻不出，再試一次全大寫（對應 expandCaseVariants 自動生成的大寫變體）。
        // 只在「沒翻到」時才多跑一次 trText，且結果有快取，幾乎零成本；不再呼叫 getComputedStyle。
        const up = raw.toUpperCase();
        if (up !== raw) { const nu = trText(up); if (nu !== up) n = nu; }
      }
      if (n !== raw) node.nodeValue = n;
      else maybeLogUntranslated(node, n);
    } else if (node.nodeType === 1) {
      const tg = node.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA') {
        // v4.30：placeholder 屬性也要翻（只譯屬性、不碰 value —— 搜尋框 value 需保持英文供 API 查詢）。
        //   原本整個 return 導致「Enter account name...」等 placeholder 永遠漏翻。
        if (node.getAttribute) {
          const ph = node.getAttribute('placeholder');
          if (ph) {
            let n = trText(ph);
            if (n === ph) {   // v4.18 同款懶惰回退：翻不出再試全大寫
              const up = ph.toUpperCase();
              if (up !== ph) { const nu = trText(up); if (nu !== up) n = nu; }
            }
            if (n !== ph) node.setAttribute('placeholder', n);
          }
        }
        return;   // value 與子節點一律不動
      }
      if (node.isContentEditable) return;
      for (const c of node.childNodes) walk(c);
    }
  }
  function startWalk() {
    if (document.body) walk(document.body);
    new MutationObserver(m => {
      for (const mu of m) {
        if (mu.type === 'characterData') {
          // React 常以 characterData 就地改寫文字節點，原回呼只走 addedNodes 會漏掉 → 此處補翻
          if (mu.target && mu.target.nodeType === 3) walk(mu.target);
        } else if (mu.type === 'attributes') {
          // v4.30：placeholder 屬性由 React 動態設值時走 attributes 變更 → 重走 target 翻譯。
          //   walk 內只在譯文不同時才 setAttribute，故不會無限迴圈（第二次進來已無變更）。
          if (mu.target && mu.target.nodeType === 1) walk(mu.target);
        } else {
          for (const n of mu.addedNodes) walk(n);
        }
      }
    })
      .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
  }

  // ✅ v4.3 中文→英文查詢橋接：trade API 只認英文物品名（GGG 資料庫為英文索引），
  //   搜尋框本體因此刻意不翻譯。此處讓使用者可直接輸入繁中：送出前自動把框內
  //   繁中詞轉回英文（用 DICT 反查表），再交給站方查詢/typeahead。
  //   觸發時機：IME 組字結束(compositionend)、貼上/變更(input/change)、Enter；
  //   反查未命中的詞保持原樣（不會破壞數字、帳號等輸入）。
  const REV = new Map();   // 繁中 -> 英文（僅取原始鍵，排除自動展開的大寫變體與超長物品名）
  for (const k in DICT) {
    if (AUTO_UPPER.has(k) || k.length > 40) continue;
    const v = DICT[k];
    if (typeof v === 'string' && /[\u4e00-\u9fff]/.test(v) && !REV.has(v)) REV.set(v, k);
  }
  function zh2en(text) {
    if (typeof text !== 'string' || !/[\u4e00-\u9fff]/.test(text)) return text;
    const t = text.trim();
    if (REV.has(t)) return REV.get(t);                     // 整串命中（最準）
    return text.split(/(\s+)/).map(tok => REV.get(tok) || tok).join('');  // 逐詞轉換，未命中保留
  }
  // v4.5：搜尋框打繁中已改由資料層 rewriteItems 解決（entry.text 直接設繁中，
  //   站方 typeahead 本地篩選即可命中）。以下 REV / zh2en 改為「請求層反向橋接」安全網：
  //   若站方不慎把繁中 text 帶進 /search /fetch 查詢本體，送出前自動轉回英文，避免查詢失敗。
  const DEBUG_LOG_BRIDGE = false;   // 設為 true 可開啟「繁中→英文 請求反查」Console 紀錄
  function revRequestBody(raw) {
    if (typeof raw !== 'string' || !/[一-鿿]/.test(raw)) return raw;
    try {
      const obj = JSON.parse(raw);
      let changed = false;
      (function walk(o) {
        if (Array.isArray(o)) { for (const x of o) walk(x); }
        else if (o && typeof o === 'object') {
          for (const k in o) {
            if (typeof o[k] === 'string') { const t = zh2en(o[k]); if (t !== o[k]) { o[k] = t; changed = true; } }
            else walk(o[k]);
          }
        }
      })(obj);
      return changed ? JSON.stringify(obj) : raw;
    } catch (e) { return raw; }
  }
  function initZhBridge() {
    if (typeof window.fetch !== 'function') return;
    const realFetch = window.fetch;
    window.fetch = function (input, init) {
      const url = (typeof input === 'string') ? input : (input && input.url) || '';
      if (init && init.body && isTradeFetchUrl(url)) {
        try {
          const b = revRequestBody(typeof init.body === 'string' ? init.body : String(init.body));
          if (b !== init.body) init = Object.assign({}, init, { body: b });
        } catch (e) {}
      }
      return realFetch.apply(this, arguments);
    };
  }

  // ===== B. 詞綴 攔截 api/trade2/data 回傳，渲染前把英文模板換成 TW =====
  // 顯示時數字會取代 #，所以必須在「資料層」改模板，數字才能套進繁中。
  function rewriteNode(node) {
    if (Array.isArray(node)) { for (const n of node) rewriteNode(n); return; }
    if (node && typeof node === 'object') {
      if (typeof node.id === 'string' && typeof node.text === 'string'
          && TWMAP[node.id] && TWMAP[node.id] !== node.text) {
        node.text = TWMAP[node.id];
      }
      for (const k in node) rewriteNode(node[k]);
    }
  }

  // ===== C-1. 物品資料層漢化（修復「搜尋框打繁中沒反應」的根因）=====
  // POE2 交易站的物品下拉建議（typeahead）是「對 /api/trade2/data/items 回傳的 entry.text
  // 做本地篩選」；舊版只在 DOM 層翻譯，entry.text 仍是英文 → 打中文對不上 → 沒反應。
  // 這裡在資料層把 e.text 設成繁中（參考 typeTransMap 的做法，但改用本腳本更完整的 trText 管線），
  // 同時保留 e.name / e.type 為英文，搜尋送出時站方仍以英文索引查詢、不受影響。
  function rewriteItems(result) {
    if (!Array.isArray(result)) return;
    for (const grp of result) {
      if (!grp || !Array.isArray(grp.entries)) continue;
      for (const e of grp.entries) {
        if (!e || typeof e.type !== 'string') continue;
        const tc = trText(e.type);
        if (!e.name) {
          if (tc !== e.type) e.text = tc;
        } else {
          const nc = trText(e.name);
          if (nc !== e.name && tc !== e.type) e.text = nc + ' ' + tc;
          else if (nc !== e.name) e.text = nc;
          else if (tc !== e.type) e.text = tc;
        }
      }
    }
  }

  // ===== C. 搜索結果 攔截 api/trade2/fetch，把已渲染的英文詞綴換成繁中 =====
  // fetch 回傳的詞綴是物件：{description: "Adds 2 to 5 [Fire|Fire] Damage", hash: "stat.explicit.stat_709508406", mods:[...]}
  // 用 hash 去 TWMAP 找繁中模板，再把 description 裡的數字填入 # 佔位符。
  function extractNums(desc) {
    if (typeof desc !== 'string') return [];
    // 保留標記 [顯示名|內部名] 的顯示名部分
    let s = desc.replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1');
    // 把範圍 "X to Y" / "X-Y" / "X–Y" 拆成兩個數字（% 是模板裡的單位，不屬於數值）
    s = s.replace(/([+-]?(?:\d[\d,]*\.?\d*|\.\d+))%?\s*(?:to|-|–)\s*([+-]?(?:\d[\d,]*\.?\d*|\.\d+))%?/gi, (m, a, b) => a + '\x00' + b);
    const re = /[+-]?(?:\d[\d,]*\.?\d*|\.\d+)/g;
    const out = [];
    let m;
    while ((m = re.exec(s)) !== null) out.push(m[0]);
    return out;
  }
  function fillTemplate(tpl, vals) {
    let i = 0;
    return tpl.replace(/([+\-]?)#/g, (match, sign) => {
      if (i >= vals.length) return match;
      let v = vals[i++];
      // 若模板裡 # 前面已有正負號，數值 token 又帶同號，則去重
      if (sign && v.startsWith(sign)) v = v.slice(1);
      return sign + v;
    });
  }
  function trModObj(obj) {
    if (!obj || typeof obj !== 'object' || typeof obj.hash !== 'string' || typeof obj.description !== 'string') return;
    const statId = obj.hash.replace(/^stat\./, '');
    const tpl = TWMAP[statId];
    if (!tpl) return;
    const vals = extractNums(obj.description);
    const phCount = (tpl.match(/#/g) || []).length;
    if (vals.length < phCount) return; // 數值不足，避免套錯
    obj.description = fillTemplate(tpl, vals);
  }
  // 清 GGG 標記：[a|b] -> b（顯示名在 | 後），[a] -> a
  function cleanMarkup(s) {
    if (typeof s !== 'string') return s;
    return s.replace(/\[([^\]|]*)\|([^\]]*)\]/g, '$2').replace(/\[([^\]]*)\]/g, '$1');
  }
  function trPropName(raw) {
    if (typeof raw !== 'string') return raw;
    const clean = cleanMarkup(raw).trim();
    return PROP[clean] || raw;
  }
  // 物品屬性 / 需求 標籤（在資料層直接翻，DOM 結構怎麼排都兜得住）
  function trItemProps(item) {
    if (!item || typeof item !== 'object') return;
    for (const arrName of ['properties', 'requirements', 'additionalProperties', 'corruptedProperties']) {
      const arr = item[arrName];
      if (!Array.isArray(arr)) continue;
      for (const e of arr) {
        if (e && typeof e.name === 'string') {
          const t = trPropName(e.name);
          if (t !== e.name) e.name = t;
        }
      }
    }
  }
  function rewriteFetchResult(node) {
    if (Array.isArray(node)) { for (const n of node) rewriteFetchResult(n); return; }
    if (node && typeof node === 'object') {
      if (typeof node.hash === 'string' && node.hash.indexOf('stat.') === 0 && typeof node.description === 'string') {
        trModObj(node);
      }
      if (Array.isArray(node.properties) || Array.isArray(node.requirements)
          || Array.isArray(node.additionalProperties) || Array.isArray(node.corruptedProperties)) {
        trItemProps(node);
      }
      for (const k in node) rewriteFetchResult(node[k]);
    }
  }
  function isTradeDataUrl(url) {
    return typeof url === 'string' && url.indexOf('api/trade2/data') !== -1;
  }
  function isTradeFetchUrl(url) {
    return typeof url === 'string' && (url.indexOf('api/trade2/fetch') !== -1 || url.indexOf('api/trade2/search') !== -1);
  }
  function isItemsUrl(url) {
    return typeof url === 'string' && /\/api\/trade2\/data\/items\b/.test(url);
  }
  function hookData() {
    // --- fetch ---
    const realFetch = window.fetch;
    if (realFetch) {
      window.fetch = function (input, init) {
        return realFetch.apply(this, arguments).then(async resp => {
          const url = (typeof input === 'string') ? input : (input && input.url) || '';
          try {
            if (isItemsUrl(url)) {
              const c = resp.clone();
              const data = await c.json();
              rewriteItems(data.result);
              return new Response(JSON.stringify(data), { status: resp.status, statusText: resp.statusText, headers: resp.headers });
            }
            if (isTradeDataUrl(url)) {
              const c = resp.clone();
              const data = await c.json();
              rewriteNode(data);
              return new Response(JSON.stringify(data), { status: resp.status, statusText: resp.statusText, headers: resp.headers });
            }
            if (isTradeFetchUrl(url)) {
              const c = resp.clone();
              const data = await c.json();
              rewriteFetchResult(data);
              return new Response(JSON.stringify(data), { status: resp.status, statusText: resp.statusText, headers: resp.headers });
            }
          } catch (e) {}
          return resp;
        });
      };
    }
    // --- XMLHttpRequest ---
    const RealXHR = window.XMLHttpRequest;
    if (RealXHR && RealXHR.prototype) {
      const proto = RealXHR.prototype;
      const ot = Object.getOwnPropertyDescriptor(proto, 'responseText');
      const or = Object.getOwnPropertyDescriptor(proto, 'response');
      function FakeXHR() {
        const xhr = new RealXHR();
        const oOpen = proto.open;
        let url = '';
        xhr.open = function (m, u) { url = u; return oOpen.apply(xhr, arguments); };
        const oSend = proto.send;
        xhr.send = function (body) {
          let b = body;
          if (isTradeFetchUrl(url) && b != null) {
            try { const s = typeof b === 'string' ? b : String(b); const rb = revRequestBody(s); if (rb !== s) b = rb; } catch (e) {}
          }
          return oSend.call(xhr, b);
        };
        let cacheT = null, cacheR = null;
        Object.defineProperty(xhr, 'responseText', {
          configurable: true,
          get() {
            if (cacheT !== null) return cacheT;
            const orig = ot ? ot.get.call(xhr) : proto.responseText.call(xhr);
            if (!orig) { cacheT = orig; return orig; }
            if (isItemsUrl(url)) {
              try { const d = JSON.parse(orig); rewriteItems(d.result); cacheT = JSON.stringify(d); }
              catch (e) { cacheT = orig; }
              return cacheT;
            }
            if (isTradeDataUrl(url)) {
              try { const d = JSON.parse(orig); rewriteNode(d); cacheT = JSON.stringify(d); }
              catch (e) { cacheT = orig; }
              return cacheT;
            }
            if (isTradeFetchUrl(url)) {
              try { const d = JSON.parse(orig); rewriteFetchResult(d); cacheT = JSON.stringify(d); }
              catch (e) { cacheT = orig; }
              return cacheT;
            }
            cacheT = orig; return orig;
          }
        });
        Object.defineProperty(xhr, 'response', {
          configurable: true,
          get() {
            if (cacheR !== null) return cacheR;
            const orig = or ? or.get.call(xhr) : proto.response.call(xhr);
            if (!orig) { cacheR = orig; return orig; }
            if (isItemsUrl(url)) {
              try {
                if (typeof orig === 'string') { const d = JSON.parse(orig); rewriteItems(d.result); cacheR = JSON.stringify(d); }
                else if (typeof orig === 'object') { rewriteItems(orig.result); cacheR = orig; }
              } catch (e) { cacheR = orig; }
              return cacheR;
            }
            if (isTradeDataUrl(url)) {
              try {
                if (typeof orig === 'string') { const d = JSON.parse(orig); rewriteNode(d); cacheR = JSON.stringify(d); }
                else if (typeof orig === 'object') { rewriteNode(orig); cacheR = orig; }
              } catch (e) { cacheR = orig; }
              return cacheR;
            }
            if (isTradeFetchUrl(url)) {
              try {
                if (typeof orig === 'string') { const d = JSON.parse(orig); rewriteFetchResult(d); cacheR = JSON.stringify(d); }
                else if (typeof orig === 'object') { rewriteFetchResult(orig); cacheR = orig; }
              } catch (e) { cacheR = orig; }
              return cacheR;
            }
            cacheR = orig; return cacheR;
          }
        });
        return xhr;
      }
      FakeXHR.prototype = proto;
      window.XMLHttpRequest = FakeXHR;
    }
  }

  // ===== D. v4.11 篩選條件預設組（儲存 / 載入 / 刪除 / 匯出 / 匯入）=====
  //   放課後 typeTransMap 有「已保存的預設配置」下拉選單；此為等效自製實作（行為對齊、不抄碼）。
  //   三個設計取捨（都是為了不破壞既有翻譯管線）：
  //   ① 用 localStorage 而非 GM_setValue —— 維持 @grant none。一旦宣告任何 @grant，
  //      Tampermonkey 會把腳本移出頁面全域，window.fetch / XMLHttpRequest 攔截的行為可能改變。
  //   ② 面板自帶 DOM，不依賴 .multiselect / .filter-group-header 等站方選擇器
  //      （那些會隨站方改版失效），改用右下角浮動面板，與站方版本解耦。
  //   ③ 讀寫都走站方 Vue 實例 window.app；取不到時自動降級為「只能匯出入 JSON」。
  const PRESET_KEY = 'poe2zh.statPresets.v1';
  const PRESET_DEBUG = false;   // 設為 true 可在 Console 看到 [POE2-ZH][預設] 診斷訊息
  function presetLog() {
    if (!PRESET_DEBUG || typeof console === 'undefined' || !console.log) return;
    try { console.log.apply(console, ['[POE2-ZH][預設]'].concat([].slice.call(arguments))); } catch (e) {}
  }
  const hasLS = (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function');
  const presetMem = {};   // localStorage 不可用時（隱私模式 / 沙箱）的記憶體備援
  function presetGet(k) {
    if (hasLS) { try { return localStorage.getItem(k); } catch (e) {} }
    return Object.prototype.hasOwnProperty.call(presetMem, k) ? presetMem[k] : null;
  }
  function presetSet(k, v) {
    presetMem[k] = v;
    if (hasLS) { try { localStorage.setItem(k, v); return true; } catch (e) {} }
    return false;
  }
  function presetList() {
    try { const a = JSON.parse(presetGet(PRESET_KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function presetSave(name, stats) {
    const list = presetList();
    const rec = { name: name, ts: Date.now(), stats: stats };
    let i = -1;
    for (let n = 0; n < list.length; n++) { if (list[n] && list[n].name === name) { i = n; break; } }
    if (i >= 0) list[i] = rec; else list.push(rec);
    presetSet(PRESET_KEY, JSON.stringify(list));
    presetLog('已儲存', name, stats.length + ' 組');
  }
  function presetDel(name) {
    presetSet(PRESET_KEY, JSON.stringify(presetList().filter(function (x) { return x && x.name !== name; })));
  }
  // 站方 Vue 實例目前的 stats 陣列（多條候選路徑，取第一個可用的）
  function appStats() {
    try {
      const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
      const app = w && w.app;
      if (!app) return null;
      const cands = [
        app.query && app.query.query && app.query.query.stats,
        app.$store && app.$store.state && app.$store.state.query && app.$store.state.query.stats,
        app.query && app.query.stats
      ];
      for (const c of cands) if (Array.isArray(c)) return c;
    } catch (e) { presetLog('appStats 例外', e && e.message); }
    return null;
  }
  function appPushGroup(group) {
    try {
      const w = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
      const app = w && w.app;
      const copy = JSON.parse(JSON.stringify(group));
      if (app && app.$store && typeof app.$store.commit === 'function') {
        app.$store.commit('pushStatGroup', copy); return true;
      }
      const stats = appStats();
      if (stats) { stats.push(copy); return true; }
    } catch (e) { presetLog('appPushGroup 例外', e && e.message); }
    return false;
  }
  function buildPresetPanel() {
    const doc = (typeof document !== 'undefined') ? document : null;
    if (!doc || !doc.body || typeof doc.createElement !== 'function') return false;
    if (typeof doc.getElementById === 'function' && doc.getElementById('poe2zh-preset-btn')) return true;
    function el(tag, css, txt) {
      const n = doc.createElement(tag);
      if (css) n.setAttribute('style', css);
      if (txt != null) n.textContent = txt;
      return n;
    }
    const BTN = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;background:#1e2124;color:#e6e0d4;'
      + 'border:1px solid #4a4034;border-radius:6px;padding:8px 12px;font-size:13px;cursor:pointer;';
    const PANEL = 'position:fixed;right:16px;bottom:60px;z-index:2147483001;width:300px;max-height:70vh;'
      + 'overflow:auto;background:#16191c;color:#e6e0d4;border:1px solid #4a4034;border-radius:8px;'
      + 'padding:12px;font-size:13px;box-shadow:0 4px 18px rgba(0,0,0,.5);display:none;';
    const ROW = 'display:flex;align-items:center;gap:6px;margin-top:6px;';
    const INP = 'flex:1;min-width:0;background:#0f1113;color:#e6e0d4;border:1px solid #4a4034;'
      + 'border-radius:4px;padding:5px 7px;font-size:13px;';
    const SMB = 'background:#2a2f34;color:#e6e0d4;border:1px solid #4a4034;border-radius:4px;'
      + 'padding:4px 8px;font-size:12px;cursor:pointer;';

    const btn = el('button', BTN, '搜尋預設');
    btn.id = 'poe2zh-preset-btn';
    btn.type = 'button';
    const panel = el('div', PANEL);
    panel.id = 'poe2zh-preset-panel';

    const title = el('div', 'font-weight:500;margin-bottom:8px;', '篩選條件預設組');
    const hint = el('div', 'color:#9b9384;font-size:12px;margin-bottom:8px;', '');
    function refreshHint() {
      const s = appStats();
      hint.textContent = s ? ('目前頁面上有 ' + s.length + ' 組篩選')
        : ('抓不到站方篩選狀態（window.app）\uFF0C僅能匯出／匯入 JSON');
    }

    const nameInp = el('input', INP);
    nameInp.type = 'text';
    nameInp.placeholder = '預設名稱…';
    const saveBtn = el('button', SMB, '儲存');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      const name = (nameInp.value || '').trim();
      if (!name) { nameInp.focus(); return; }
      const s = appStats();
      if (!s) { presetLog('無法讀取站方篩選狀態'); return; }
      presetSave(name, s);
      nameInp.value = '';
      renderList();
    });
    const saveRow = el('div', ROW);
    saveRow.appendChild(nameInp);
    saveRow.appendChild(saveBtn);

    const listBox = el('div', 'margin-top:10px;');
    function renderList() {
      while (listBox.firstChild) listBox.removeChild(listBox.firstChild);
      const list = presetList();
      if (!list.length) {
        listBox.appendChild(el('div', 'color:#9b9384;font-size:12px;', '（尚無預設）'));
        return;
      }
      list.forEach(function (rec) {
        if (!rec || !rec.name) return;
        const row = el('div', ROW);
        row.appendChild(el('span', 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;',
          rec.name + ' (' + ((rec.stats && rec.stats.length) || 0) + ' 組)'));
        const load = el('button', SMB, '載入');
        load.type = 'button';
        load.addEventListener('click', function () {
          const arr = Array.isArray(rec.stats) ? rec.stats : [];
          let ok = 0;
          arr.forEach(function (g) { if (appPushGroup(g)) ok++; });
          presetLog('載入', rec.name, ok + '/' + arr.length);
          if (ok < arr.length && typeof console !== 'undefined' && console.warn) {
            console.warn('[POE2-ZH][預設] 部分群組載入失敗，請確認站方 Vue 實例是否仍為 window.app');
          }
          refreshHint();
        });
        const del = el('button', SMB, '刪除');
        del.type = 'button';
        del.addEventListener('click', function () { presetDel(rec.name); renderList(); });
        row.appendChild(load);
        row.appendChild(del);
        listBox.appendChild(row);
      });
    }

    const io = el('textarea', 'width:100%;box-sizing:border-box;height:56px;margin-top:10px;background:#0f1113;'
      + 'color:#e6e0d4;border:1px solid #4a4034;border-radius:4px;padding:5px 7px;font-size:12px;');
    io.placeholder = 'JSON（匯出後可貼到別台電腦匯入）';
    const expBtn = el('button', SMB, '匯出');
    expBtn.type = 'button';
    expBtn.addEventListener('click', function () { io.value = presetGet(PRESET_KEY) || '[]'; });
    const impBtn = el('button', SMB, '匯入');
    impBtn.type = 'button';
    impBtn.addEventListener('click', function () {
      try {
        const a = JSON.parse(io.value || '[]');
        if (!Array.isArray(a)) throw new Error('not array');
        presetSet(PRESET_KEY, JSON.stringify(a));
        renderList();
      } catch (e) { presetLog('匯入失敗', e && e.message); }
    });
    const ioRow = el('div', ROW);
    ioRow.appendChild(expBtn);
    ioRow.appendChild(impBtn);

    const note = el('div', 'color:#9b9384;font-size:11px;margin-top:10px;line-height:1.5;',
      '儲存＝把目前所有篩選群組快照成一份預設；載入＝逐組追加（重複點會重複，請先用站方 UI 清空）。資料存在瀏覽器 localStorage。');

    panel.appendChild(title);
    panel.appendChild(hint);
    panel.appendChild(saveRow);
    panel.appendChild(listBox);
    panel.appendChild(io);
    panel.appendChild(ioRow);
    panel.appendChild(note);

    let open = false;
    btn.addEventListener('click', function () {
      open = !open;
      panel.style.display = open ? 'block' : 'none';
      if (open) { refreshHint(); renderList(); }
    });

    doc.body.appendChild(btn);
    doc.body.appendChild(panel);
    presetLog('面板已建立；localStorage 可用 =', hasLS);
    return true;
  }
  function initPresetUI() {
    try {
      if (typeof document === 'undefined' || !document) return;
      if (document.body) { buildPresetPanel(); return; }
      // document-start 時 body 尚未存在；等 load 再建。
      // 測試沙箱（無 window.addEventListener）直接放棄排程，避免殘留 timer。
      if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
        window.addEventListener('load', function () { try { buildPresetPanel(); } catch (e) {} });
      }
    } catch (e) {}
  }

  // 在 document-start 就掛載攔截（早於頁面自身的資料請求）
  startWalk();
  initZhBridge();
  hookData();
  initPresetUI();

  window.POE2ZH_VERSION = '4.84';   // 診斷用：Console 打 POE2ZH_VERSION 即可知腳本有無跑起來（TM 未注入則 undefined）
  console.log('[POE2 Trade 繁中] 啟動 v4.84：物品對照 ' + KEYS.length + ' 條 / 詞綴 TW 資料 ' + Object.keys(TWMAP).length + ' 筆（已啟用資料層物品漢化）');
})();
