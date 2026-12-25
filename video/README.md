# コード動画

動画生成AIを使わず、**台本 → 音声合成 → コードで描いた映像 → mp4** を自動で作る仕組み。
1920×1080 / 30fps の横型動画を書き出す。

| 台本（`stories/`） | 内容 |
| --- | --- |
| `ai-news-2026-12-22.json` | 生成AIニュース 5選（2026年12月11日〜19日）約3分 |
| `code-video-poc.json` | 技術検証「コード動画のしくみ」約80秒 |

## 流れ

| 段階 | ファイル | 中身 |
| --- | --- | --- |
| 台本 | `stories/*.json` | シーンごとの見出し・ナレーション。`text` は字幕、`say` は読み上げ用の読み（英語名や数字の誤読対策） |
| 音声 | `tools/narrate.py` | 1行ずつ音声合成し `public/narration.wav` と `public/timeline.json`（各行の開始秒・長さ・声のクレジット）を出力 |
| BGM | `tools/bgm.py` | 動画尺に合わせて BGM をコードで合成（`public/bgm.wav`） |
| 映像 | `src/` | Remotion(React)。`timeline.json` の秒数だけを見て動くので、台本を変えても映像が自動で追従する |
| 書き出し | `npm run render` | `out/<台本名>.mp4` |

シーンの種類（台本の `type`）: `title` `list` `news` `pipeline` `bigtext` `chart` `sync` `edit` `outro`。
`news` は行に `point`（要点の番号）や `stat: true`（数字カード）を付けると、読み上げに合わせて表示される。
ナレーション中は BGM を自動で下げる（`src/CodeVideo.tsx` の `bgmVolume`）。

## 使い方

```bash
cd video
python3 -m venv .venv && .venv/bin/pip install "pyopenjtalk-plus[onnxruntime]" numpy soundfile
npm install
npm run build                                       # 既定の台本（生成AIニュース）で narrate → bgm → render
STORY=stories/code-video-poc.json npm run build     # 別の台本で作る
npm run studio                                      # ブラウザでプレビューしながら編集
```

Chromium の場所は環境変数 `REMOTION_BROWSER` で変えられる（未指定ならクラウド環境の chrome-headless-shell）。

## 音声エンジン

台本の `voice` で指定する（例: `{"engine": "voicevox", "style": 11, "speed": 1.08}`）。

- **VOICEVOX**（既定。`style` 11 = 玄野武宏 ノーマル）
  利用規約（[voicevox_vvm の TERMS.txt](https://github.com/VOICEVOX/voicevox_vvm)）への同意が必要。
  動画内に「VOICEVOX:キャラ名」のクレジットが必須で、エンディングに自動で入る。
- **Open JTalk**（`"engine": "openjtalk"`）。無料・同意不要だが声は機械的。

### VOICEVOX の導入

`video/.voicevox/` に次の3つを置く（Git には含めない）。バージョンは 2026年12月時点。

```bash
cd video
.venv/bin/pip install https://github.com/VOICEVOX/voicevox_core/releases/download/0.17.1/voicevox_core-0.17.1-cp310-abi3-manylinux_2_34_x86_64.whl
mkdir -p .voicevox/onnxruntime .voicevox/models/vvms .voicevox/dict
# ランタイム（wheel が要求する版: 1.23.2）
curl -sSfL https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.23.2/voicevox_onnxruntime-linux-x64-1.23.2.tgz \
  | tar xz --strip-components=1 -C .voicevox/onnxruntime
# 音声モデル（0.vvm=四国めたん/ずんだもん/春日部つむぎ, 2.vvm=九州そら, 4.vvm=玄野武宏/剣崎雌雄）
for m in 0 2 4; do curl -sSfL -o .voicevox/models/vvms/$m.vvm https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.17.1/$m.vvm; done
# Open JTalk 辞書
curl -sSfL https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz | tar xz -C .voicevox/dict
```

声の聴き比べ: `npm run voices` → `out/voices/compare.mp4`。
スタイルIDと声の対応は voicevox_vvm の README の対応表を参照。

## 「もしも○○だったら」縦型ショート

```sh
npm run short -- spin     # 地球の自転が止まったら → out/whatif-spin.mp4
npm run short -- human    # 人類が消えたら
npm run short -- sun      # 太陽が消えたら
npm run short -- moon     # 月が消えたら
npm run short -- oxygen   # 酸素が5秒だけ消えたら
npm run short -- oxygen3d # 同じ題材の立体版（冒頭23秒の試作）
npm run short -- gravity3d  # 立体版（重力が10秒だけ消えたら）。1本の書き出しに20分ほどかかる
npm run short -- friction3d # 立体版（摩擦が全部消えたら）
npm run short -- hole3d     # 立体版（地球の裏まで落ちたら）
npm run short -- blackout3d # 立体版（世界中の電気が止まったら）
npm run short -- ice3d      # 立体版（南極の氷が全部とけたら）
npm run short -- giant3d    # 立体版（体が10倍に巨大化したら）
npm run short -- deep3d     # 立体版（深海のいちばん底まで沈んだら）
npm run short -- ring3d     # 立体版（地球に土星のような輪があったら）
npm run short -- space3d    # 立体版（宇宙服なしで宇宙に出たら）
npm run short -- invisible3d # 立体版（透明人間になれたら）
npm run short -- cube3d     # 立体版（地球が四角かったら）
npm run short -- fuji3d     # 立体版（富士山が噴火したら）
npm run short -- light3d    # 立体版（光の速さで走れたら）
npm run short -- jupiter3d  # 立体版（月の場所に木星があったら）
npm run short -- typhoon3d  # 立体版（台風の目に入れたら）
npm run short -- whale3d  # 立体版（クジラに飲みこまれたら）
npm run short -- dinoday3d  # 立体版（恐竜の時代に1日行けたら）
npm run short -- jump3d  # 立体版（世界中の人が同時にジャンプしたら）
npm run short -- elev3d  # 立体版（宇宙エレベーターに乗れたら）
npm run short -- blood3d  # 立体版（赤血球に乗れたら）
npm run short -- tiny     # 体が1センチに縮んだら
npm run short -- insect   # 虫が全部消えたら
npm run short -- dino     # 恐竜が絶滅しなかったら
npm run short -- mars     # 火星に取り残されたら
npm run short -- hole     # ブラックホールに落ちたら
npm run short -- ocean    # 海の水が全部消えたら
npm run short -- sleep    # ずっと眠らなかったら
```

どれも 1080×1920。2D版は73〜85秒、立体版は50〜63秒ほどです。書き出しは1本10分前後かかります。Python の `scipy` と `pillow` も必要です（`.venv/bin/pip install scipy pillow`）。

- 台本: `stories/whatif-*.json`。`text` の `*…*` は字幕で金色になり、`stamp` は「○○後」の見出し、`cue` は映像を合わせる目印です。`chord`・`pulse`・`melody`・`amb` は場面のBGM、行の `sfx` は `[効果音, ずれ秒, 音量]` です
- 映像: `src/shorts/<名前>/`。共通の枠は `Short.tsx`、部品（街・木・人・草など）は `kit.tsx`、3Dの地球・月・太陽は `moon/globe.tsx`、ブラックホールは `hole/blackhole.tsx`（光の曲がりを1画素ずつ計算）
- 立体版: `src/shorts/oxygen3d/` がカット割り、`src/toy/` が部品（`kit.tsx` 人形・犬・木・空・カメラ、`camp.tsx` 湖のキャンプ場、`sky.tsx` 旅客機・雲・オゾン層、`hud.tsx` 時計・場所・二段の字幕・名札）。行の `sub` は理由をそえる小さな字幕です
- 立体版の新しい動画は `src/toy/Toy.tsx` に「カットの一覧・時計・題名を縮める秒」を渡して作る。各動画の `index.tsx` がカット割り、`world.tsx` が舞台。町の部品（車・家・店・ビル・木・街灯・空）は `src/toy/town.tsx` にある。小さな字幕は台本の `sub` に書く
- 海と南極の部品（波・ペンギン・氷の崖・ゴムボート・クジラ・カモメ・ヤシ）は `src/toy/sea.tsx`、地球儀の上の都市の位置と向きは `src/toy/globe.ts`。潜水艇と深海の生き物は `deep3d/world.tsx`、輪の見え方と影は `ring3d/ring.tsx`（緯度と時刻から計算）、宇宙ステーションと宇宙服は `space3d/world.tsx`
- 透ける体・部屋・食卓・かさ・雨や灰は `src/toy/props.tsx`、四角い地球（丸い地球への変形つき）は `src/toy/cube.tsx`、富士山と噴煙は `src/toy/volcano.tsx`、木星と「見かけの角度から空に置く」計算は `src/toy/jupiter.tsx`
- 台本を書いたら `.venv/bin/python tools/readings.py whatif-<名前>` で読み上げのカナを確かめる（「はちじゅっさい」が「ワチジュッサイ」になるような読み間違いを見つける）
- 立体の場面で面に細かい網目が出たら、2つの面がぴったり重なっている。少しずらす。`Stars` の size は画素の大きさ（ふつう 4）
- 素材: `tools/space_textures.py` が月面と天の川を生成します。地球は npm の three-globe に入っている NASA の画像です
- 音: `tools/short_sound.py`（月だけ `tools/moon_sound.py`）。声がまわりの音に埋もれないよう、自動で下げます
- 新しい題材を足すとき: 台本と `src/shorts/<名前>/scenes.tsx` を作り、`src/shorts/Root.tsx` と `tools/make_short.sh` に追加します
- **3Dの設定値は `<shaderMaterial uniforms>` で渡さない**。値がコピーされ、連続の書き出しで更新されなくなります。1枚ずつの静止画では気づけないので、`--every-nth-frame` を付けた通し書き出しで確認してください

**クレジット:** 動画内には表示していません。VOICEVOX の規約でクレジットが必要なので、投稿の説明欄に必ず `VOICEVOX:玄野武宏` と書いてください。

### 根拠にした情報

- 自転: 赤道の速さと海の移動は [Esri ArcUser](https://www.esri.com/about/newsroom/arcuser/what-would-happen-if-earth-stopped-spinning)、暴風と津波は [Space.com](https://www.space.com/what-if-earth-stopped-spinning.html)、1日が延びる速さは [CORDIS](https://cordis.europa.eu/article/id/120604-trending-science-earths-days-are-getting-longer-by-two-milliseconds-a-century)。東京の速さは緯度からの計算
- 人類: 地下鉄と原発は A. ワイズマン『人類が消えた世界』の紹介記事（[Popular Science](https://www.popsci.com/science/earth-without-humans/) ほか）、道路と家は [Scientific American](https://www.scientificamerican.com/article/an-earth-without-people/)、オオカミは [Nature](https://www.nature.com/articles/526166a)。橋の「数百年後」は記憶にもとづく目安で、出典を確認できていません
- 太陽: [Popular Science](https://www.popsci.com/science/article/2013-07/if-sun-went-out-how-long-could-life-earth-survive/)、[Live Science](https://www.livescience.com/planet-earth/what-would-happen-to-earth-if-the-sun-suddenly-vanished)。1年後の気温は資料により幅があり、共通して言える「マイナス70度以下」とした
- ブラックホール: 430万倍と12.8秒は [NASA の可視化](https://science.nasa.gov/supermassive-black-holes/new-nasa-black-hole-visualization-takes-viewers-beyond-the-brink/)（天の川の中心と同じ規模の想定）、時間の遅れと小さいほど危険な理由は [NASA](https://science.nasa.gov/universe/what-happens-when-something-gets-too-close-to-a-black-hole/)、最寄りの Gaia BH1 は [ESA](https://www.esa.int/Science_Exploration/Space_Science/Gaia/Gaia_discovers_a_new_family_of_black_holes)。赤く暗くなる説明は一般的な物理の知識
- 海: 約67度と微生物は [HowStuffWorks](https://science.howstuffworks.com/science-vs-myth/what-if/what-if-oceans-disappeared.htm)、86%と97%は [NASA](https://gpm.nasa.gov/education/node/111)、塩の厚さは [USGS](https://www.usgs.gov/faqs/why-ocean-salty-0)、10億年は [ScienceDaily](https://www.sciencedaily.com/releases/2013/12/131216142310.htm)（最大18億年とする新しい試算もある）。マウナケア山の高さと山火事は一般的な知識で、出典は未確認
- 睡眠: 17時間・24時間は [CDC/NIOSH](https://archive.cdc.gov/www_cdc_gov/niosh/emres/longhourstraining/impaired.html)、幻覚は [Frontiers in Psychiatry](https://www.frontiersin.org/article/10.3389/fpsyt.2018.00303/full)、264時間の記録は [NPR](https://www.npr.org/2024/01/28/1227217274/sleep-deprivation-record)、脳の掃除は [NIH](https://www.nih.gov/news-events/news-releases/brain-may-flush-out-toxins-during-sleep)（主にマウスの研究）、日本の7時間22分は [nippon.com](https://www.nippon.com/ja/japan-data/h00424/)

次の5本は、検索結果の要約で確かめたもの（リンク先の本文は未読）。

- 酸素: 窒素も空を青くする話は [UCAR](https://scied.ucar.edu/learning-zone/atmosphere/appearance-sky) と [Met Office](https://metoffice.gov.uk/learning/optics/why-is-the-sky-blue)、酸素のない空気の危険は [CSB](https://www.csb.gov/assets/1/20/sb-nitrogen-6-11-03.pdf)、24億年は [ASM](https://asm.org/articles/2022/february/the-great-oxidation-event-how-cyanobacteria-change)。耳がツンとする・飛行機が滑空できる・数秒では大やけどにならない、は一般的な知識と自前の見積もり。「空が真っ暗になる」「建物が崩れる」などネットで有名な説は採用していない
- 1センチ: 落下と力の考え方は [Haldane の随筆](https://www.cs.utexas.edu/~witchel/380L/papers/right-size.html)、熱と声は [レスター大学の学生論文](https://journals.le.ac.uk/index.php/jist/article/download/813/765/1657)、トガリネズミは [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9633763/)、赤血球は [フロリダ大学](https://archive.news.ufl.edu/articles/2007/03/location-location-location-cell-sizes-lives-influenced-by-host-size.html)。170倍・アリや雨粒やネコの大きさは、身長170cmとした自前の計算
- 虫: 作物の約75%は [Our World in Data](https://ourworldindata.org/pollinator-dependence)（種類の割合。生産量への影響はずっと小さい）、約9割は [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10517183/)、鳥のヒナは [ABC](https://abcbirds.org/blog/insect-freefall)、オーストラリアのフンは [CSIRO](https://www.csiro.au/en/research/animals/livestock/dung-beetles)、年1〜2%は [PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC7812858)（地域や種類で差があり、増えている虫もいる）
- 恐竜: 4分の3と鳥1万種は [National Geographic](https://www.nationalgeographic.com/magazine/article/dinosaurs-survivors-birds-fossils) と [コーネル大学](https://news.cornell.edu/stories/2018/05/asteroid-impact-grounded-bird-ancestors)、数分の差は [Universe Today](https://www.universetoday.com/articles/dinosaur-killing-asteroid-hit-exactly-wrong-place)、人類がいなかっただろうという見方は [Live Science](https://www.livescience.com/animals/dinosaurs/what-if-a-giant-asteroid-had-not-wiped-out-the-dinosaurs)。絶滅しなかった場合の話は推測
- 火星: 気温と空気は [NASA](https://science.nasa.gov/mars/facts/)、26か月は [CSA](https://www.asc-csa.gc.ca/eng/astronomy/solar-system/mars.asp)、通信の遅れは [NASA](https://www.nasa.gov/missions/tech-demonstration/space-communications-7-things-you-need-to-know)、青い夕焼けは [NASA](https://svs.gsfc.nasa.gov/11875)、122gは [NASA](https://www.nasa.gov/missions/mars-2020-perseverance/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/)。「3年近く」（26か月＋7か月）、太陽の大きさ、ジャンプの高さは自前の計算
- 月: 潮は [Popular Science](https://www.popsci.com/what-would-happen-if-moon-suddenly-disappeared)、地軸は [NASA NTRS](https://ntrs.nasa.gov/citations/20040068133) と Laskar ほか 1993、年3.8cm は [NASA JPL](https://www.jpl.nasa.gov/news/apollo-11-experiment-continues-to-return-valuable-data/)
- 立体・重力: 空気が数秒では逃げ切らないことは [ScienceABC](https://www.scienceabc.com/pure-sciences/switching-off-earths-gravity-for-5-seconds-what-would-it-be-like.html)、海の盛り上がりは [FOX Weather](https://www.foxweather.com/earth-space/world-zero-without-gravity-disappear-apocalypse)。1.45m・30m・時速約90km・気圧約3割減・月のずれ14cmは「地面は動かない」と置いた自前の概算
- 立体・摩擦: 布と摩擦は [Physical Review Letters 2018](https://ui.adsabs.harvard.edu/abs/2018PhRvL.120o8001W)、砂山の角度は [DoITPoMS](https://doitpoms.ac.uk/tlplib/granular_materials/repose_angle.php)。時計の進み方（何分後に何が起きるか）は演出で、計算ではない
- 立体・地球の穴: 38分11秒は [Klotz 2013](https://arxiv.org/abs/1308.1342) の値で、`fall.ts` の計算（地球の密度分布 PREM の近似式）とも一致。空気があると真ん中で止まることは [イリノイ大学](https://van.physics.illinois.edu/ask/listing/21617)、12kmの穴と180℃は [Wikipedia](https://en.wikipedia.org/wiki/Kola_Superdeep_Borehole)、東京の裏側は [Geodatos](https://www.geodatos.net/en/antipodes/japan/tokyo)。途中の温度はおおよその推定
- 立体・停電: 295万戸は [経済産業省](https://www.meti.go.jp/shingikai/sankoshin/hoan_shohi/denryoku_anzen/pdf/018_s02_00.pdf)、基地局の24時間は [総務省](https://www.soumu.go.jp/main_content/000665002.pdf)、病院の3日分は [厚生労働省](https://www.mhlw.go.jp/content/10802000/000511801.pdf)、マンションの断水と水の備えは [札幌市](https://www.city.sapporo.jp/suido/riyosya/info/teiden.html)、冷蔵庫の約4時間は農林水産省の目安を引いた二次情報
- 立体・南極の氷: 58mと平均の厚さ約1,900mは [環境省](https://www.env.go.jp/nature/nankyoku/kankyohogo/kankyou_hogo/kichouna_shizen/index.html) と [Gizmodo（Bedmap3）](https://www.gizmodo.jp/article/how-does-south-pole-looks-wo-ice/)、約1万年は [Carnegie](https://carnegiescience.edu/news/burning-remaining-fossil-fuel-could-cause-60-meter-sea-level-rise)、砂浜の約9割は [国土交通省](https://www.mlit.go.jp/river/basic_info/yosan/kaigandukuri/h19gaisan/h19gaisan_1-7.pdf)（古い見積もり）、南極のそばの海が下がる話は [Harvard](https://news.harvard.edu/gazette/story/2020/11/when-ice-sheets-melt-its-a-seesaw-effect)、年約4ミリは [NASA](https://sealevel.nasa.gov/news/282)。駅前の標高は[国土地理院の標高API](https://maps.gsi.go.jp/development/elevation_s.html)で、東京駅 丸の内側2.9m・八重洲側3.3m、名古屋駅前1.7m、大阪駅前0.9m（各1地点）
- 立体・巨大化: 重さ1000倍・骨100倍・歩くと折れる話は [Haldane の随筆](https://www.cs.utexas.edu/~witchel/380L/papers/right-size.html)、キリンの心臓は [Giraffe Conservation Foundation](https://giraffeconservation.org/facts-about-giraffe/how-does-a-giraffes-heart-work/)、ゾウ約6トンは [Discover Wildlife](https://www.discoverwildlife.com/mammals/facts-about-elephants)。おにぎり約2000個は [Kleiber の法則](https://en.wikipedia.org/wiki/Kleiber%27s_law)、1歩7m・時速60キロ以上は身長と落下の式からの自前の計算
- 立体・深海: 光は [NOAA](https://oceanservice.noaa.gov/facts/light_travel.html)、332mは [Guinness](https://www.guinnessworldrecords.com/news/2014/9/ahmed-gabr-breaks-record-for-deepest-scuba-dive-at-more-than-1000-feet-60537.html)、8,336mの魚は [ロンドン自然史博物館](https://nhm.ac.uk/discover/news/2023/april/deepest-ever-fish-filmed-depth-8336-metres.html)、ヨコエビは [JAMSTEC](https://www.jamstec.go.jp/j/about/press_release/archive/1998/19980729.pdf)、プラスチックは [CNN](https://www.cnn.co.jp/fringe/35136886.html)、人数は [Wikipedia](https://en.wikipedia.org/wiki/List_of_people_who_descended_to_Challenger_Deep)（2022年まで。その後は増えている可能性がある）、発泡スチロールのカップは [Live Science](https://www.livescience.com/62782-styrofoam-cups-deep-sea-shrunkencupoff.html)。1平方センチに約1トンは自前の計算
- 立体・地球の輪: 緯度ごとの見え方と、氷が消えて岩が残ることは [Live Science](https://www.livescience.com/what-if-earth-had-rings.html)、厚さ約10mは [NASA](https://science.nasa.gov/mission/cassini/science/rings/)、4億6600万年前の輪は [Monash 大学](https://www.monash.edu/science/news-events/news/2024/earth-may-have-had-a-ring-system-466-million-years-ago)（仮説）。アーチの高さ・冬至の影・日ざし3割・秒速5〜7キロ・満月より明るいことは、土星の輪を地球の大きさに縮めた自前の計算
- 立体・宇宙服なし: 10〜15秒で気を失う・爆発しないことは [Live Science](https://www.livescience.com/human-body-no-spacesuit)、息を止める危険は [Scientific American](https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/)、日焼けは [Harvard](https://sites.harvard.edu/sitn//flash/2013/space-human-body)、約90秒は [Wikipedia](https://en.wikipedia.org/wiki/Space_exposure)、1966年の事故は [Guinness](https://guinnessworldrecords.com/world-records/447311-highest-equivalent-altitude-exposure-survived)（1965年とする資料もある）
- 立体・透明人間: 透明だと見えないことは [Atlas Obscura](https://atlasobscura.com/articles/the-problem-with-invisibility-is-the-blindness)、グラスフロッグが寝ている間に赤血球の約9割を肝臓へしまうことは [Duke](https://pratt.duke.edu/news/glassfrogs-hide-red-blood-cells-their-liver-become-transparent/) と [NPR](https://www.npr.org/2022/12/26/1145523973/glassfrog-hides-its-blood-glass-frogs)、マウスの皮ふ（2024年、人では未確認）は [Stanford](https://news.stanford.edu/stories/2024/09/using-a-common-food-dye-researchers-made-mouse-skin-transparent)
- 立体・四角い地球: 6つの海・分かれた空気・せまい岸辺は [arXiv 1206.3857](https://arxiv.org/pdf/1206.3857) と [Gizmodo](https://gizmodo.com/how-gravity-would-be-different-if-the-world-were-a-cube-1492018223)、丸くなる大きさは [Sky at Night](https://www.skyatnightmagazine.com/space-science/potato-radius)。角の高さ約3760km・重力0.64倍・ふちの坂45度は、地球と同じ体積の立方体（1辺約1万270km）で数えた自前の計算
- 立体・富士山: 電車・車・停電の目安は [内閣府の報告（国交省掲載）](https://www.mlit.go.jp/mizukokudo/sewerage/content/001574779.pdf) と [東京都の資料](https://www.bousai.metro.tokyo.lg.jp/_res/projects/default_project/_page_/001/030/932/0325_05.pdf)、約3時間・2週間・都心約10cmは [SoftBank News](https://www.softbank.jp/sbnews/entry/20240925_02)、1707年の16日間は [国立公文書館](https://www.archives.go.jp/exhibition/digital/tenkataihen/earthquake/contents/21/index.html)、灰がガラスや鉱物のかけらであることは [内閣府の資料](https://www.bousai.go.jp/kazan/kouikikouhaiworking/pdf/syutosanko_01.pdf)、24時間の監視は [気象庁](https://www.jma.go.jp/jma/kishou/know/kazan/volmonita/volmonita.html)、目は洗い流すことは [熊本県](https://www.pref.kumamoto.jp/soshiki/44/5022.html)。風が東へ吹いた場合の想定で、必ずそうなるという意味ではない
- 立体・光の速さ: 空気との衝突は [xkcd](https://what-if.xkcd.com/1/)、星が前に集まることは [PopSci](https://www.popsci.com/science/lightspeed-human-body/)、宇宙ステーションの時計は [Space.com](https://www.space.com/33411-astronaut-scott-kelly-relativity-twin-brother-ages.html)。光の99.99%での時間の遅れ約70倍・1秒に約7.5周・プロキシマまで約22日・体重65kgのエネルギーは自前の計算
- 立体・木星: イオの距離・火山は [NASA](https://science.nasa.gov/jupiter/jupiter-moons/io/facts/)、噴煙の高さと放射線は [Wikipedia](https://en.wikipedia.org/wiki/Io_(moon))。見かけの大きさ21度（月の約41倍）・明るさ約6800倍・1.54日で1周・日食約2時間・潮の力約2万5900倍は、木星を月の平均距離に置いた自前の計算
- 巨大隕石: [NSF（穴の大きさ・地震）](https://www.nsf.gov/science-matters/moment-changed-world) / [Smithsonian（熱・津波）](https://www.smithsonianmag.com/science-nature/what-happened-seconds-hours-weeks-after-dino-killing-asteroid-hit-earth-180960032/) / [Nature Geoscience（ちりと光合成）](https://www.nature.com/articles/s41561-023-01290-4) / [Nature（DARTの効果）](https://www.nature.com/articles/s41586-023-05878-z.pdf) / [ESA（Heraの到着）](https://www.esa.int/Space_Safety/Hera/ESA_s_Hera_targets_early_arrival_at_Didymos_asteroids) / [NASA（見つかった小惑星の数）](https://science.nasa.gov/science-research/planetary-science/planetary-defense/near-earth-asteroids) / [ALLFED（日光に頼らない食べ物）](https://allfed.info/resilient-foods)。富士山の約2.6倍・東京〜大阪20秒・重さ約30万倍・体当たり約100万回分・月の距離から約5時間は、直径10km・秒速20kmとしたこちらの計算
- 無人島（検索結果の要約で確認）: [CBS（33日間の3人）](https://www.cbsnews.com/amp/news/anguilla-cay-bahamas-us-coast-guard-rescue) / [NPR（HELPの3人）](https://www.npr.org/2024/04/12/1244265417/men-rescued-island-leaves-coast-guard) / [国土地理院（島の数）](https://www.gsi.go.jp/kihonjohochousa/pressrelease20230228.html) / [NOAA（海水）](https://oceanservice.noaa.gov/facts/drinksw.html) / [CDC（ふっとう1分）](https://www.cdc.gov/water-emergency/about/) / [CDC（シガテラ）](https://wwwnc.cdc.gov/travel/page/fish-poisoning-ciguatera-scombroid) / [World History（セルカーク）](https://www.worldhistory.org/Alexander_Selkirk/) / [StatPearls（急に食べる危険）](https://ncbi.nlm.nih.gov/books/NBK564513) / [政府広報（118番）](https://www.gov-online.go.jp/article/201608/entry-9827.html)。97%・10リットル・ヤシの実10個・ごま粒の比較は自分の計算
- 富士山のくわしい版（検索結果の要約で確認）: [山梨県（5600年で180回以上）](https://www.pref.yamanashi.jp/kazan/2025kazanbousai.html) / [気象庁（警戒レベルと前ぶれ）](https://www.data.jma.go.jp/vois/data/filing/level_kijunn/314_level_kaisetsu.pdf) / [静岡県（ハザードマップ）](https://www.pref.shizuoka.jp/bosaikinkyu/sonae/kazanfunka/fujisankazan/1030190.html) / [気象庁（火砕流・溶岩）](https://www.jma.go.jp/jma/kishou/know/kazan/volsaigai/saigai.html) / [国交省（青木ヶ原・西湖・精進湖）](https://www.mlit.go.jp/tagengo-db/en/R2-00069.html) / [内閣府（30cm以上は避難）](https://www.bousai.go.jp/kazan/shiryo/pdf/gaiyou.pdf) / [内閣府（灰の量）](https://www.bousai.go.jp/kazan/shutokenkouhai/pdf/kentokai2kai/shiryo2-4.pdf) / [内閣府（須走村）](https://www.bousai.go.jp/kyoiku/kyokun/kyoukunnokeishou/rep/1707_houei_fujisan_funka/pdf/1707-houei-fujisanFUNKA_12_sheet.pdf)。1m四方・30cmの重さ（300kg以上＝お相撲さん約2人分）は自分たちの計算
- 赤血球（立体版・検索結果の要約で確認）: 寿命と大きさは [看護roo!](https://www.kango-roo.com/learning/2192/)・[Stanford Blood Center](https://stanfordbloodcenter.org/how_long_do_red/)、血の速さは [Lumen Learning](https://courses.lumenlearning.com/suny-wmopen-biology2/chapter/blood-flow-and-blood-pressure-regulation/)、静脈にいる割合は [Guyton の要約](https://www.brainkart.com/article/Physical-Characteristics-of-the-Circulation_19262/)、肺の0.75秒は [BioNumbers](https://bionumbers.hms.harvard.edu/bionumber.aspx?id=101731)、静脈の色は [サイエンスポータル](https://scienceportal.jst.go.jp/newsflash/20140627_01/)。3000億個・体感の速さ・約40秒・17万周は計算
- 宇宙エレベーター（立体版・検索結果の要約で確認）: 高さと速さは [大林組の構想](https://www.obayashi.co.jp/kikan_obayashi/detail/digest_kikan_53_idea.html)、約50cmの糸は [Chemistry World](https://www.chemistryworld.com/research/nanotubes-grow-to-record-lengths/6365.article)（2013年の記録）、放射線の帯は [Wikipedia](https://en.wikipedia.org/wiki/Space_elevator_safety)。時間・体重・地球の見える大きさは計算
- 世界同時ジャンプ（立体版・検索結果の要約で確認）: 動きが打ち消し合うことは [Live Science](https://www.livescience.com/33383-everyone-on-earth-jumping-at-once.html)、地震の回数は [USGS](https://www.usgs.gov/programs/earthquake-hazards/lists-maps-and-statistics)、羽田の人数は [Aviation Wire](https://www.aviationwire.jp/archives/321538) など。広さ・体重・原子の4000分の1・マグニチュード・飲み水・190年は計算（体重60kg・高さ30cm・1日3リットル）。82億人は国連の推計にもとづく一般的な数字で、検索では確かめていません
- 恐竜の時代に1日（立体版・検索結果の要約で確認）: 1日の長さは [AGU](https://news.agu.org/press-release/ancient-shell-shows-days-were-half-hour-shorter-70-million-years-ago/)（約7000万年前の貝）、走る速さは [マンチェスター大学](https://www.manchester.ac.uk/about/news/tyrannosaurus-rex-couldnt-run-says-new-research/)、目の良さは [Science News](https://sciencenews.org/article/sight-saur-eyes-t-rex-vision-was-among-natures-best)、翼竜は [ロンドン自然史博物館](https://nhm.ac.uk/discover/news/2021/december/largest-ever-flying-animal-behaved-like-giant-heron.html)、北極の恐竜は [Smithsonian](https://www.smithsonianmag.com/science-nature/dinosaurs-nested-high-arctic-180978050/)、オリオン座は [EarthSky](https://earthsky.org/space/night-sky-in-the-time-of-the-dinosaurs/)、トリケラトプスの体重は [Science Focus](https://www.sciencefocus.com/nature/triceratops) ほか。生き物の色と動きは想像
- クジラ（立体版・検索結果の要約で確認）: のどの細さは [National Geographic](https://www.nationalgeographic.com/animals/article/most-whales-cant-really-swallow-a-human-heres-why)、2021年の漁師は [NPR](https://www.npr.org/2021/06/12/1005918788/humpback-whale-swallowed-lobster-diver-cape-cod-michael-packard)、歯と潜水は [NOAA](https://www.fisheries.noaa.gov/species/sperm-whale)、19世紀の話は [Wikipedia](https://en.wikipedia.org/wiki/James_Bartley)。胃の中に空気がないことは、一般的な説明で出典は未確認
- 台風の目（立体版・検索結果の要約で確認）: しくみと吹き返しは [気象庁](https://www.jma.go.jp/jma/kids/kids/faq/a4_09.html)、海面の上昇は [気象庁](https://www.jma.go.jp/jma/kishou/know/typhoon/4-1.html)、鳥と暖かさは [NOAA](https://www.aoml.noaa.gov/hrd/tcfaq/A11.html) ほか、2017年の観測飛行は [乗りものニュース](https://trafficnews.jp/post/123044)。1時間は直径40km・時速40kmとした計算

## 横型の長い動画（3〜5分）

通常投稿用の 1920×1080。章立てにして、1本で「何が起きるか」と「なぜか」を順番に追います。

| 題 | 台本 | 書き出し | 長さ |
| --- | --- | --- | --- |
| もしも巨大隕石が地球に向かってきたら？ | `stories/long-meteor.json` | `make_long.sh Meteor meteor` | 約3分52秒 |
| もしも無人島に1人で流されたら？ | `stories/long-island.json` | `make_long.sh Castaway island` | 約3分24秒 |
| もしも富士山が噴火したら？（ショートのくわしい版） | `stories/long-fuji.json` | `make_long.sh Eruption fuji` | 約4分46秒 |

```bash
.venv/bin/python tools/narrate.py --script stories/long-meteor.json --out public/meteor  # 音声と timeline.json
.venv/bin/python tools/short_sound.py public/meteor  # 音楽・効果音・合成（mix.wav）
bash tools/make_long.sh Meteor meteor                          # 章ごとに書き出して、つなぐ
bash tools/make_long.sh Meteor meteor 3                        # 3番目のかたまりだけ描き直す（0から数える）
```

- 台本: 場面に `"chapter": ["第1章","発見"]` を書くと、章カードが出ます。`"gap"` で前の間（秒）、`"prog"` で和音の流れ、`"arp"` でベルの間隔を決めます
- 画面の枠（章カード・場所・カウントダウン・字幕・フラッシュ）: `src/wide/Film.tsx`。場面は `src/wide/<名前>/`、隕石や探査機や恐竜の部品は `src/toy/rock.tsx`、砂浜・林・上空から見た島・船・ヘリ・ヤシの実は `src/toy/isle.tsx`
- 横型は字幕が下の約2割を使います。名札とゲージは、左上（場所）と右上（カウントダウン）をよけて置きます
- サムネイル: `src/wide/Thumb.tsx`（右下は再生時間が重なるので空けます）
- 説明文の章の時刻は `public/<名前>/timeline.json` の章の始まりから作ります

## YouTube のアイコンとバナー

`npm run brand` で `out/brand/icon.png`（800×800）と `out/brand/banner.png`（2560×1440）を作る。絵と文字は `src/brand/index.tsx`。
バナーはスマホで中央の 1546×423 だけが見えるので、題と主役はその中に置く。

## ニュース台本を作るときの注意

- 事実は各社の公式発表（ブログ・プレスリリース・規制当局の発表）で確かめ、`source` に出典を書く。
- 企業の自己申告の数字（性能など）は、その旨を画面か読み上げで明示する。
- 台本の最後の `note` に、情報の基準日を書く。
