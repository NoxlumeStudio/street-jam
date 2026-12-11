export const roles = ['DRUM','BASS','SYNTH','MELODY','PERC','VOICE','HARM','AUX'];
const fashionStreet = [
 ['shutter','DRUM',190,0,'シャッター'],
 ['neon','BASS',355,0,'ネオン看板'],
 ['machine','SYNTH',535,1,'自動販売機'],
 ['cover','PERC',690,1,'マンホール'],
 ['window','MELODY',285,2,'ショップの窓',0],
 ['walker','VOICE',855,2,'クラブの通行人',2],
 ['shutter-east','DRUM',1200,0,'東側のシャッター'],
 ['neon-east','BASS',1365,0,'東側のネオン看板'],
 ['window-east','MELODY',1290,2,'スタジオの窓',1]
].map(([id,role,x,lane,label,gate],variant)=>({id,role,x,lane,label,gate,variant}));
export const laneY = [411,519,349];

export const areas = [
 {name:'HARAJUKU POP',color:'#ff75af',sky:['#211b37','#bb668b'],shops:['CUT / UP','MIX SHOP','POP MART','原宿 CLUB','LOOP ROOM','BEAT LAB','AFTER HOURS']},
 {name:'RETRO CULTURE',color:'#ffbf73',sky:['#251d46','#ae6d51'],shops:['8-BIT','HI SCORE','VINYL','REWIND','CAFÉ 45','BOOGIE','SIDE B']},
 {name:'UNDERGROUND',color:'#c6ef68',sky:['#202836','#6a7665'],shops:['BACK ALLEY','WALL JAM','RAIL SIDE','SKATE SHOP','B-SIDE','BASEMENT','AFTER DARK']},
 {name:'NEON FUTURE',color:'#73eefa',sky:['#111932','#47479b'],shops:['PIXEL','NEON GRID','SIGNAL','CHROMA','CYBER POP','FUTURE LAB','LIVE DISTRICT']}
];

const makeObjects = rows => rows.map(([id,role,x,lane,label,gate,variant=0,appearance])=>({id,role,x,lane,label,gate,variant,appearance}));
const route = (id,name,pair,from,to,entry=0,shortcut=false)=>({id,name,pair,from,to,entry,shortcut});
const task = (hits=[],opened=[],minRoles=0,minRestored=0)=>({hits,opened,minRoles,minRestored});
const soundtrack=(genre,bpm,key,tonic,chords,kick,hat,bass,lead,wave,extra={})=>({
 genre,bpm,key,tonic,chords,kick,hat,bass,lead,wave,beatsPerBar:4,loopBars:chords.length,beatsPerSwitch:1,...extra
});
const major=[0,4,7], minor=[0,3,7];
const am=[[0,minor],[-4,major],[3,major],[-2,major]];
const dm=[[0,minor],[-2,major],[3,major],[-5,minor]];
const cm=[[0,minor],[3,major],[-4,major],[-2,major]];
const pop=soundtrack('エレクトロポップ',120,'A minor',45,am,[0,4,8,12],[2,6,10,14],[0,3,6,10,12],[1,6,9,14],'triangle');
const stage=(name,seconds,theme,objective,music,objects,links,goals,tuning={})=>({
 name,seconds,theme,objective,music,objects,links,goals,length:1590,startX:126,speed:304,range:78,
 perfect:.055,good:.105,ranks:[2100,1500,1050,550],...tuning
});

export const stages = [
 stage('FASHION STREET',75,'歩道のショップか、車道のクラブか。',
   'MIX SHOPの窓、または原宿 CLUBのボーカルを復活',
   pop,fashionStreet.map(o=>({...o,art:o.id,gate:['mix','lab','club'][o.gate],variant:o.variant<5?0:1})),[
    route('mix','MIX SHOP',['shutter','neon'],165,395),
    route('lab','BEAT LAB',['shutter-east','neon-east'],1170,1405),
    route('club','原宿 CLUB',['machine','cover'],650,960,1)
   ],[task(['window'],['mix']),task(['walker'],['club'])],{range:86}),
 stage('DECORA MARKET',100,'密集した屋台を走り抜け、どちらかのマーケットを開こう。',
   '市場を1つ開放 ＋ 演奏対象を合計4個復活',
   soundtrack('ダンスポップ',124,'D minor',50,dm,[0,4,8,12],[2,6,10,13,14],[0,2,6,8,14],[0,5,8,10,14],'triangle'),
   makeObjects([
    ['a','DRUM',180,0,'バッジ店のシャッター'],['b','SYNTH',320,0,'アクセサリースタンド'],
    ['c','PERC',460,0,'ビーズドラム'],['d','BASS',265,1,'リボン屋台のスピーカー'],
    ['e','MELODY',407,1,'雑貨店のオルゴール'],['f','VOICE',545,1,'露店の呼び声'],
    ['g','HARM',405,2,'デコラ市場のコーラス','decora'],['h','AUX',680,2,'ナイト市場のライト','night']
   ]),[route('decora','デコラ市場',['a','b'],210,475),route('night','ナイト市場',['d','e'],490,760,1)],
   [task([],['decora'],0,4),task([],['night'],0,4)],{speed:314,length:1320}),
 stage('CANDY SQUARE',125,'ベースを選ぶと、同じシンセから開ける演奏台が変わる。',
   'シュガー台かソーダ台を開放し、台上の対象を復活',
   soundtrack('ハイパーポップ',148,'C minor',48,cm,[0,4,7,8,12],[2,3,6,10,11,14,15],[0,2,5,8,11,14],[1,3,6,8,11,13,15],'square'),
   makeObjects([
    ['a','SYNTH',185,0,'キャンディシンセ'],['b','BASS',355,0,'グミベース'],['c','BASS',525,1,'ソーダベース',undefined,1],
    ['d','MELODY',425,2,'シュガー台の鍵盤','sugar'],['e','HARM',720,2,'ソーダ台のコーラス','soda'],
    ['f','VOICE',810,0,'クレープ屋の掛け声'],['g','PERC',675,1,'スイーツドラム'],['h','DRUM',1030,0,'広場のシャッター']
   ]),[route('sugar','シュガー台',['a','b'],275,470),route('soda','ソーダ台',['a','c'],600,810,1)],
   [task(['d'],['sugar']),task(['e'],['soda'])],{speed:337}),
 stage('ARCADE STREET',105,'筐体を選び、部屋で得たパートを次の屋外リンクへ引き継ぐ。',
   'PIXEL室→屋外ステージ、またはBOSS室→勝利広場を開放',
   soundtrack('チップチューン',128,'A minor',45,am,[0,4,8,12],[2,5,6,10,13,14],[0,4,7,8,12,15],[0,2,4,6,8,11,12,14],'square'),
   makeObjects([
    ['a','PERC',190,0,'コインスロット'],['b','SYNTH',345,0,'PIXEL筐体',undefined,0,'cabinet'],['c','SYNTH',480,1,'BOSS筐体',undefined,1,'cabinet'],
    ['d','MELODY',510,2,'PIXEL室のサウンド台','pixel'],['e','VOICE',625,2,'BOSS室の勝利コール','boss'],
    ['f','DRUM',770,0,'リズム筐体'],['g','AUX',790,1,'ハイスコア表示機']
   ]),[route('pixel','PIXEL室',['a','b'],390,565),route('boss','BOSS室',['a','c'],545,700,1),
      route('pixel-live','屋外ステージ',['d','f'],850,1020),route('boss-live','勝利広場',['e','g'],870,1040,1)],
   [task(['d'],['pixel','pixel-live']),task(['e'],['boss','boss-live'])]),
 stage('VINTAGE AVENUE',115,'カフェ低音を維持してドラムを選ぶか、低音を切り替えてラウンジへ。',
   'ダンス・レコード・ラウンジのどれかを開き、内部の音を復活',
   soundtrack('ディスコ',116,'D minor',50,dm,[0,4,8,12],[2,6,10,14,15],[0,2,4,6,8,10,12,14],[1,4,7,9,12,15],'triangle',{beatsPerSwitch:2}),
   makeObjects([
    ['a','DRUM',175,0,'古着屋のドラム'],['b','BASS',345,0,'カフェのベース'],['c','DRUM',470,1,'レコードのドラム',undefined,1],
    ['d','MELODY',400,2,'ダンス鍵盤','dance'],['e','MELODY',640,2,'レコードプレーヤー','records',1,'vinyl'],
    ['f','BASS',825,1,'ヴィンテージアンプ',undefined,1],['g','HARM',970,2,'ラウンジのコーラス','lounge']
   ]),[route('dance','ダンスフロア',['a','b'],230,470),route('records','レコード店',['c','b'],520,745,1),
      route('lounge','ラウンジ',['c','f'],865,1050,1)],
   [task(['d'],['dance']),task(['e'],['records']),task(['g'],['lounge'])]),
 stage('RETRO MUSIC PLAZA',135,'三つの役割を重ねて音響を開き、住民のコーラスを迎える。',
   '屋外音響とダンス広場を開放 ＋ 住民コーラスを復活',
   soundtrack('フューチャーファンク',122,'C minor',48,cm,[0,4,7,8,12],[2,6,9,10,14],[0,3,5,7,8,11,14],[1,2,6,10,12,14],'triangle'),
   makeObjects([
    ['a','DRUM',180,0,'屋外ドラム'],['b','BASS',345,0,'低音スピーカー'],['c','SYNTH',465,1,'ファンク鍵盤'],
    ['d','MELODY',680,2,'広場のスピーカー','sound',0,'speaker'],['e','HARM',1060,2,'住民コーラス','dance'],
    ['f','PERC',840,1,'ダンスパッド'],['g','AUX',990,0,'DJブースのライト']
   ]),[route('sound','屋外音響',['a','b','c'],550,750),route('dance','ダンス広場',['d','f'],910,1160,1)],
   [task(['e'],['sound','dance'],4)],{length:1710}),
 stage('GRAFFITI ALLEY',110,'壁画の回廊か、高架下の抜け道を開いて奥の演奏空間へ。',
   '壁画回廊か高架下を開通し、その先の演奏対象を復活',
   soundtrack('ヒップホップ',96,'A minor',45,am,[0,7,10],[2,5,8,12,14],[0,6,10,13],[3,7,11,14],'sine',{swing:.16}),
   makeObjects([
    ['a','DRUM',185,0,'グラフィティシャッター'],['b','BASS',350,0,'壁画アンプ',undefined,0,'mural'],['c','PERC',260,1,'ペイント缶'],
    ['d','SYNTH',435,1,'高架下のキーボード'],['e','MELODY',640,2,'壁画ステージ','mural'],
    ['f','VOICE',860,2,'高架下のMC','under'],['g','AUX',635,2,'高架下の照明','under']
   ]),[route('mural','壁画回廊',['a','b'],390,735,0,true),route('under','高架下',['c','d'],485,940,1,true)],
   [task(['e'],['mural']),task(['f'],['under'])],{speed:278,length:1740}),
 stage('SKATE PARK',115,'ランプ側のドラムと、手すり側の打楽器・ベースを組ませる。',
   'ランプ、レール、低音を重ねて中央パークを開放し、PAを復活',
   soundtrack('ブレイクビーツ',136,'D minor',50,dm,[0,3,8,11,14],[2,5,6,9,10,13,15],[0,3,7,10,13],[0,4,7,9,13,15],'triangle'),
   makeObjects([
    ['a','DRUM',185,0,'スケートランプ'],['b','SYNTH',345,0,'階段シンセ'],['c','MELODY',515,0,'ボウルの鍵盤'],
    ['d','PERC',320,1,'レールパーカッション'],['e','BASS',610,1,'手すりの低音'],['f','HARM',775,2,'中央パークのPA','park'],
    ['g','AUX',915,1,'ラインライト']
   ]),[route('park','中央パーク',['a','d','e'],650,875,1)],
   [task(['f'],['park'])],{speed:330}),
 stage('UNDERGROUND CLUB',130,'二つの地下フロアから、残り時間と作りたい構成に合わせて選ぶ。',
   'VENUE AのPA、またはVENUE Bのボーカルを復活',
   soundtrack('UKガラージ',132,'C minor',48,cm,[0,6,10,13],[2,5,7,10,14,15],[0,3,6,9,14],[1,5,7,11,14],'triangle',{swing:.14}),
   makeObjects([
    ['a','BASS',170,0,'サブウーファー A'],['b','BASS',290,1,'サブウーファー B',undefined,1],
    ['c','DRUM',435,0,'クラブシャッター'],['d','SYNTH',610,1,'ガラージの鍵盤'],
    ['e','HARM',705,2,'VENUE AのPA','venue-a'],['f','VOICE',1050,2,'VENUE Bのボーカル','venue-b'],
    ['g','PERC',795,1,'地下の金属ドラム'],['h','AUX',1160,0,'サウンドチェック灯']
   ]),[route('venue-a','VENUE A',['a','c'],540,800),route('venue-b','VENUE B',['b','c','d'],880,1175,1)],
   [task(['e'],['venue-a']),task(['f'],['venue-b'])]),
 stage('NEON STREET',115,'ピンクPAを起動し、シアン低音へ切り替えて音を次の区画へ渡す。',
   'ピンクPA→シアンPAの順でつなぎ、屋上のハーモニーを復活',
   soundtrack('ハウス',126,'A minor',45,am,[0,4,8,12],[2,6,10,14],[0,3,6,8,11,14],[2,6,10,14],'triangle',{beatsPerSwitch:2}),
   makeObjects([
    ['a','BASS',190,0,'ピンクのネオン'],['b','AUX',340,0,'照明コントローラー'],
    ['c','BASS',475,1,'シアンのネオン',undefined,1],['d','DRUM',600,1,'ナイトビート'],
    ['e','SYNTH',495,2,'ピンク区画のPA','pink'],['f','SYNTH',805,2,'シアン区画のPA','cyan',1],
    ['g','HARM',990,2,'屋上のハーモニー','roof']
   ]),[route('pink','ピンク区画',['a','b'],385,580),route('cyan','シアン区画',['c','b','e'],700,890,1),
      route('roof','屋上ステージ',['c','f'],920,1080,1)],
   [task(['e','f','g'],['pink','cyan','roof'])]),
 stage('CYBER POP CITY',145,'西の電源パートを維持したまま、広告網と東のアンプを接続。',
   '西・東の地区をリンクし、東地区のハーモニーを復活',
   soundtrack('テクノ',140,'D minor',50,dm,[0,4,8,12],[2,6,9,10,14],[0,4,6,8,10,12,14],[0,3,6,9,12,15],'sawtooth'),
   makeObjects([
    ['a','DRUM',175,0,'西地区の電源'],['b','SYNTH',385,1,'デジタル広告',undefined,0,'display'],['c','MELODY',620,2,'西地区の信号塔','west'],
    ['d','DRUM',845,0,'東地区の電源',undefined,1],['e','BASS',1120,1,'東地区のアンプ'],
    ['f','HARM',1420,2,'東地区の中継塔','east'],['g','AUX',1030,0,'都市照明']
   ]),[route('west','西地区',['a','b'],490,725,1),route('east','地区間リンク',['a','c','e'],1250,1520,1)],
   [task(['c','f'],['west','east'],4)],{length:1810,speed:318}),
 stage('FINAL FESTIVAL',165,'原宿・レトロ・地下・ネオンからリレー。低音を切り替えて会場をつなぐ。',
   '原宿ゲート・地下ゲート・最終会場を開放し、フェスのボーカルを復活',
   soundtrack('フェスティバル・エレクトロ',134,'A minor',45,[...am,...cm],[0,4,7,8,12],[2,6,9,10,14,15],[0,3,6,8,11,14],[1,4,6,8,11,14],'triangle',{sections:[
      {kick:[0,4,8,12],wave:'triangle'},
      {kick:[0,4,8,12],wave:'square'},
      {kick:[0,6,10,13],wave:'sine'},
      {kick:[0,4,7,8,12],wave:'sawtooth'}
    ]}),
   makeObjects([
    ['a','DRUM',180,0,'原宿シャッター'],['b','BASS',340,0,'原宿ネオン'],['c','SYNTH',495,2,'レトロ筐体','fashion',0,'cabinet'],
    ['d','PERC',780,1,'地下レール'],['e','MELODY',995,2,'地下のPA','street'],
    ['f','BASS',1180,0,'未来の低音',undefined,1],['g','AUX',1370,1,'ネオンの信号灯'],
    ['h','VOICE',1610,2,'フェスのボーカル','final'],['i','HARM',1765,0,'フェスのコーラス']
   ]),[route('fashion','原宿ゲート',['a','b'],380,590),route('street','地下ゲート',['c','d'],860,1080,1),
      route('final','最終会場',['e','f','g'],1495,1720,1)],
   [task(['h'],['fashion','street','final'],5)],{length:1980,speed:322,shops:['HARAJUKU','MIX SHOP','ARCADE','UNDERGROUND','NIGHT CLUB','NEON GRID','FINAL LIVE'],ranks:[3600,2900,2000,900]})
].map((s,i)=>({...s,number:i+1,area:Math.floor(i/3),byId:Object.fromEntries(s.objects.map(o=>[o.id,o])),
  beat:60/s.music.bpm,step:15/s.music.bpm}));
