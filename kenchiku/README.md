# 建築紹介ショート

有名な建築を、写真のような3DCGで紹介する縦型ショート動画（約1分）を作る仕組み。動画生成AIも、他人の写真や映像も使わない。

台本（JSON）→ 声（VOICEVOX）→ 立体模型と光の計算（Blender / Cycles）→ コマの補間・色・字幕 → mp4

| 題 | 台本 | 長さ |
| --- | --- | --- |
| 埼玉に現れた巨大な岩（角川武蔵野ミュージアム） | `stories/kadokawa.json` | 約66秒 |
| 逆さまの建物（静岡県富士山世界遺産センター） | `stories/fuji.json` | 約57秒 |
| ごみの上に生まれた公園（モエレ沼公園） | `stories/moere.json` | 約54秒 |
| 道が空中をぐるり（福岡市・明治公園） | `stories/meiji.json` | 約52秒 |
| 丘の上に大きな頭（札幌市・頭大仏） | `stories/atama.json` | 約63秒 |
| 森の中の本屋さん（江別市・江別 蔦屋書店） | `stories/ebetsu.json` | 約64秒 |
| 角がない図書館（武蔵野市・武蔵野プレイス） | `stories/place.json` | 約59秒 |
| 中に入れる緑の丘（福岡市・ぐりんぐりん） | `stories/gringrin.json` | 約59秒 |
| 天井から下がる11個の大きなかさ（岐阜市・ぎふメディアコスモス） | `stories/cosmos.json` | 約65秒 |
| 100年前の電話局のその先（京都市・新風館） | `stories/shinpuhkan.json` | 約66秒 |
| 街に浮かぶ黒い箱（大阪市・大阪中之島美術館） | `stories/nakanoshima.json` | 約67秒 |
| 古い神社の、桜色のお守りの部屋（太宰府市・宝満宮竈門神社） | `stories/kamado.json` | 約69秒 |
| 車が通れない、歩くための橋（三島市・三島スカイウォーク） | `stories/mishima.json` | 約70秒 |
| 街のまん中の山は、ビルだった（福岡市・アクロス福岡） | `stories/acros.json` | 約71秒 |
| ビルの6階にペンギンがいる（札幌市・AOAO SAPPORO） | `stories/aoao.json` | 約74秒 |

## 作り方

声の道具（VOICEVOX・玄野武宏）は「1分のもしも」と同じ。作業フォルダ（以下 `$W`）を1つ決めて使う。

1. 声の準備: `claude/dazzling-brown-5v1ir6` ブランチの `.claude/skills/moshimo-short/scripts/setup.sh` を実行し、できた `.voicevox/` をここに置く（またはリンクする）
2. 声と音: `python tools/narrate.py --script stories/kadokawa.json --out $W/pub` → `python tools/short_sound.py $W/pub`
3. 描画の準備: Python 3.13 の仮想環境に `bpy==5.2.6 numpy pillow opencv-python-headless OpenEXR opencolorio==2.6.0` を入れる。字幕の書体（Zen Kaku Gothic New Black、Shippori Mincho ExtraBold）は Google Fonts から `$W/fonts/` に置く
4. 本描画: `BPY=<仮想環境のpython> KOUT=$W/keys bash blender/farm.sh`（CPU 4つで約1時間半。止まっても続きから）
5. 仕上げ: `bash blender/finish.sh`（環境変数は 4 と同じ。`PUB=$W/pub FONTS=$W/fonts`）

`render.py <カット> --test` で小さな試し描き、`comp.py --still <秒,秒> 出力.jpg` で字幕つきの静止画を作れる。

2本目からは、動画ごとのフォルダ（`blender/fuji`・`moere`・`meiji`・`atama`・`ebetsu`・`place`・`gringrin`・`cosmos`・`shinpuhkan`・`nakanoshima`・`kamado`・`mishima`・`acros`）に、建物 `model.py`・カメラ `cams.py`・描画 `render.py`・仕上げ `fcomp.py`／`mcomp.py` がある。本描画は `fuji/farm.sh` と `farm34.sh`、仕上げは `finish3.sh <仕上げスクリプト> <音のフォルダ> <出力.mp4>`。3本目からの共通部品は `common.py`（描画）と `shorts.py`（仕上げ）。

## 仕組み

- 全コマを描くと十数時間かかるので、1秒に4〜9枚だけ本描画し、間は奥行きとカメラの動きから計算して補う。水面の映り込みは、鏡の向こうの建物として動かす
- `cams.py` カットの一覧とカメラ、`museum.py` 建物（61枚の三角形に石を1枚ずつ貼る）、`env.py` 水盤・広場・街・空、`interior.py` 本棚劇場、`macro.py` 石の大写し、`comp.py` 補間・色・字幕・寸法線
- 建物の形は写真を見て似せたもので、図面どおりではない。隣の建物・神社・街並み・本・画面の絵柄は簡略化した架空のもの

## 根拠にした情報（検索結果の要約で確認）

- 三角形61面・石2万枚・約1200トン・高さ約36m・誤差プラスマイナス1mm・割り肌: [日経クロステック](https://xtech.nikkei.com/atcl/nxt/column/18/00933/101100057/)、[同・施工の記事](https://xtech.nikkei.com/atcl/nxt/column/18/00933/100600056/)、[dolive](https://dolive.media/264/)。面の数を66とする記事、高さを30mとする記事もある
- 地形に近づける意図: [美術手帖の隈研吾インタビュー](https://bijutsutecho.com/magazine/interview/22261)
- 本棚劇場の高さ約8m・投影: [Forbes JAPAN](https://forbesjapan.com/articles/detail/37972)、[KAI-YOU](https://kai-you.net/article/78513)。冊数は資料で2万〜5万と差があるため、動画では言わない
- 「ビルなら10階建てくらい」は 36m ÷ 1階 約3.6m の自分の計算

2本目・静岡県富士山世界遺産センター
- らせんの坂道193m: [Arup](https://www.arup.com/projects/mt-fuji-world-heritage-centre-shizuoka)、[インターネットミュージアム](https://www.museum.or.jp/report/1007)（190mとする記事もある）。地面で直径約10m・上で約46m・木の部品 約7000: [建築の解説記事](https://christinayan01.jp/architecture/archives/7973)、[シェルター](https://www.shelter.inc/works/8498982770)（部品の数は8000や4300とする記事もある）。わき水を冷暖房に使ってから池へ: [静岡県の資料](https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/042/566/h30sekaiisannsennta-.pdf)

3本目・モエレ沼公園（園内の配置は見せやすいように整理してあり、地図どおりではない）
- ごみ270万トン・模型の直後にノグチが死去: [公式のよくある質問](https://moerenumapark.jp/faq/)。モエレ山52m: [札幌市](https://www.city.sapporo.jp/city/mayor/interview/documents/moereyama.pdf)。ピラミッド高さ32.3m・一辺51.2m: [札幌市](https://www.city.sapporo.jp/city/mayor/interview/documents/piramiddo.pdf)。雪の冷房: [札幌市](https://www.city.sapporo.jp/s076/46089.html)。噴水の最高25mは動画の説明文だけで確認

4本目・福岡市の明治公園（まわりのビルとサウナの内装は架空）
- 226m・160本・7店・4階建て・3572平方メートル・藤本壮介監修: [東京建物](https://tatemono.com/news/20260526.html)、[PR TIMES](https://prtimes.jp/main/html/rd/p/000000578.000052843.html)、[文化ネット](https://bunganet.tokyo/meijipark/)、[公式](https://meiji-park.jp/)

5本目・頭大仏（真駒内滝野霊園。まわりの森・山と丘の広がりは架空。名前は、見る人を引きつけるために最後の「その名も」まで出さない）
- 高さ13.5m・約1500トン・ラベンダー15万株・見ごろは7月中旬から下旬: [北海道新聞](https://www.hokkaido-np.co.jp/article/1329379)、[HOKKAIDO LOVE!](https://www.visit-hokkaido.jp/spot/detail_11222.html)、[ニッポン旅マガジン](https://tabi-mag.jp/hill-buddha/)
- 水の庭とまわり道・参道 約135m・折板のコンクリート: [滝野霊園](https://takinoreien.com/pages/107)、[ウィキペディア「頭大仏殿」](https://ja.wikipedia.org/wiki/頭大仏殿)。トンネルは40m（38mとする記事もある）。大仏が先に平らな野原にあったこと・見えない部分を想像させるねらい: [Wikipedia（英語）](https://en.wikipedia.org/wiki/Hill_of_the_Buddha) ほか。完成は2015年12月と2016年7月の記事があるため、動画では年を言わない
- 大仏は `atama/sculpt.py` で形を計算し（`body`・`head`・`curls` の順に実行）、`atama/statue.py` で読みこむ

6本目・江別 蔦屋書店（まわりの森・本の表紙・棚の中身は架空）
- 小西彦仁の設計・140mの建物を3棟にずらして分ける・地元のれんが会社3社のれんが: Architonic、ArchDaily（作品番号 946199）などの作品紹介。本棚の高さ9m（8mとする資料もある）・「森の中の図書館」: [Replan](https://www.replan.ne.jp/articles/19565)、PR TIMES 000000678.000018760。2018年11月21日開店: [CCC](https://www.ccc.co.jp/pdf/news/20181120_ccc_ebetsu.pdf)

7本目・武蔵野プレイス（まわりの街・本・部屋の家具は架空。部屋の並びは見せやすいように整理してある）
- 158万人（令和5年度）: 武蔵野市の指定管理者の要求水準書。廊下がないこと・予定していない出会い・地下1階の吹き抜けの光・カフェの匂いや話し声をそのままにする考え: [館の関係者の記録（note）](https://note.com/ronro/n/nd18a552b594d)。川原田康子・比嘉武彦（kw+hg）の設計・まるい部屋「ルーム」・地下2階の10代の場所・2011年7月開館: [武蔵野プレイス](https://www.musashino.or.jp/place/)

8本目・ぐりんぐりん（まわりの海・街・木の種類は架空。屋根のうねりは写真に似せたもので、図面どおりではない）
- 伊東豊雄の設計・2005年4月・5,033㎡: [伊東豊雄建築設計事務所](https://www.toyo-ito.co.jp/)。長さ約190m: 伊東事務所の論文（CAADRIA 2006、papers.cumincad.org の caadria2006_007）。屋根の厚さ約40cm: [archirecords](http://archirecords.com/blog-entry-16.html)、architecturalmoleskine
- 3つの棟がつながる形: tadaoh.net、jpn-architecture.com。屋上を歩ける・360度のながめ: [アイランドシティ中央公園](https://ic-centralpark.jp/grin-grin/)。オオゴマダラ: crossroadfukuoka.jp、shift.jp.org
- 名前の由来（グリーン＋ぐりんとした形）: [note の記事](https://note.com/breeddesign/n/n8fa306b773b1)。公式の説明は見つけられなかったので、動画では「だそうです」としている
- 屋根の高さは `gringrin/model.py` の1つの関数で決め、床の板の高さは `deck.json` に書き出してカメラが使う

9本目・みんなの森 ぎふメディアコスモス（まわりの街・駐車場・家具の並び・人は架空。屋根と「グローブ」の形は写真に似せたもので、図面どおりではない）
- 11個のグローブ・1つずつちがう模様・直径8〜14m（15mとする資料もある）: [中部電力の交流サイト](https://koryu.chuden.co.jp/)、jpsk.jp。屋根はおよそ80m×90m・板は幅12cm、長さ12m、厚さ2cm: ウィキペディア「みんなの森 ぎふメディアコスモス」。県産のヒノキ: 林野庁の手引き、[岐阜の旅ガイド](https://www.kankou-gifu.jp/)
- まわりの山なみに合わせた屋根・2015年7月開館・伊東豊雄の設計: [公式](https://g-mediacosmos.jp/)
- 上の窓からの換気・昼の光・夜のあかり・地下水の冷暖房・エネルギーを半分以下にする目標: 岐阜市の環境配慮の資料、[環境省](https://www.env.go.jp/water/jiban/post_100.html)。「半分以下」は目標の数字なので、動画でも「目標」と言っている
- 「子どもの声は未来の声」: [国立国会図書館 カレントアウェアネス](https://current.ndl.go.jp/e2573)
- いずれも検索結果の要約で確かめた。カフェの看板は、実在の店の印を入れていない

10本目・新風館（まわりの街・中庭の木と石の並び・人は架空）
- 1926年の旧京都中央電話局・吉田鉄郎・京都市の登録有形文化財 第1号・2020年6月に再び開業・隈研吾の監修: [公式](https://shinpuhkan.jp/)、ウィキペディア「新風館」、日経クロステック。木組みとれんがの「新しい会話」・銅のひさしと格子: 公式の開発コンセプト、NTTファシリティーズ
- 中庭は京都盆地の山々の縮図: [プレイスメディア](https://placemedia.net/works/1908)。工事中に見つかった室町時代の庭石: [おにわさん](https://oniwa.garden/shinpukan-acehotel-kyoto)

11本目・大阪中之島美術館（まわりのビルと川ぞい・中の部屋の並びは架空。屋外と館内の彫刻は、作者がいるので入れていない）
- 遠藤克彦・63m角・609枚の板・黒い石と顔料・表面のでこぼこ: [京阪の建物探訪](https://www.keihan.co.jp/navi/architecture/architecture202207.php)、[美術手帖](https://bijutsutecho.com/magazine/news/report/24262)、japan-architects.com。高さは資料で差がある（約26m・約37m。地面からか箱だけかの違いと思われる）ので、動画では言っていない
- パッサージュが4階は東西、5階は南北へ向くこと・長いエスカレーター・1983年の構想から2022年2月の開館まで: 同上、[公式](https://nakka-art.jp/)

12本目・宝満宮竈門神社（森・ふもとの街・お守りの柄・山の形は架空。人気アニメに関わるものは入れていない）
- 創建から1350年以上・縁結び・上宮は宝満山の山頂（829.6m）: [福岡県の観光サイト](https://www.crossroadfukuoka.jp/spot/10326)、ウィキペディア「竈門神社」、ANA。創建の年は資料で差がある（664年・673年・683年）ので「1350年以上」とした
- 桜色の大理石がポルトガル産・片山正通・テラスのいすはジャスパー・モリソン: [観光庁の解説文データベース](https://www.mlit.go.jp/tagengo-db/R1-01850.html)。建物の設計は種村強: [architecturephoto](https://architecturephoto.net/28103)（動画では部屋のデザインだけを片山さんとしている）
- かまどを囲む土間のイメージ・御神紋の桜・「100年後のスタンダード」: [Discover Japan](https://discoverjapan-web.com/article/114040)、bulan.co
13本目・三島スカイウォーク（谷と森・ふもとの街・入り口の広場・花の部屋・新幹線と20階建てのビルは、ふんいきや大きさくらべのための作り物）
- 長さ400m・歩く人専用・塔の高さ44m・2015年12月開業・民間（株式会社フジコー）がつくったこと・三島が通り道にならないようにという思い・ハンガーロープの間を広くして景色を残したこと: [静岡県のページ1](https://www.pref.shizuoka.jp/design/gallery/design2019/1048046.html)、[静岡県の資料](https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/012/683/skywalk.pdf)、[Structurae](https://structurae.net/en/structures/mishima-skywalk)
- 谷からの高さは約70m。「日本一の長さ」は2025年3月に大阪・茨木の GODA BRIDGE（420m）へ移ったので、「できたときは」とだけ言う: [旅行の記事](https://tabi-mag.jp/gravitateosaka-open/)

14本目・アクロス福岡（まわりの街・川ぞい・公園の細部・室内の部屋の並びは架空。北がわの広場の彫刻は、作者がいるので入れていない）
- 1995年4月開業・地上14階・高さ約60m・はじめは76種 約3万7千本、いまは約200種 約5万本: [福岡県のページ](https://www.pref.fukuoka.lg.jp/site/chiji-top/30acros.html)、[HIGHLIGHTING Japan](https://www.gov-online.go.jp/eng/publicity/book/hlj/html/202107/202107_06_jp.html)、[福岡市の観光サイト](https://www.crossroadfukuoka.jp/spot/11703)
- 頂上まで約400段（東405段・西404段）・展望台は土日祝の10〜16時・雨の日は休み: [YAMA HACK](https://yamahack.com/5249)
- 10〜14本目も、いずれも検索結果の要約で確かめた

15本目・AOAO SAPPORO（街・水そうの並び・生き物の数・カフェの中・光の色は、ふんいきを合わせた作り物）
- 狸小路商店街の複合ビル moyuk SAPPORO の4〜6階・2023年7月20日開業・10〜22時: [札幌の観光サイト](https://www.sapporo.travel/)、[公式](https://aoao-sapporo.blue/)、[北海道新聞](https://www.hokkaido-np.co.jp/)
- 本だなのような水そう・6階のクラゲ・キタイワトビペンギン・シロクマベーカリーのカフェ・夕方5時からの月明かりの演出・幅約20mの画面に実物大のシャチやクジラ: [サカナト](https://sakanato.jp/35445/)、[ことりっぷ](https://co-trip.jp/article/622647/)、[るるぶ](https://rurubu.jp/)
- 検索結果の要約で確かめた
