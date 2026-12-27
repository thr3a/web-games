// 壁画に使った画像の出典。どれも Wikimedia Commons でパブリックドメインか CC0 と表記されているもの。
// key は tools/sistineTextures.ts と tools/sistineCloseUps.py に渡す元画像のファイル名（拡張子を除く）と同じ。
export type Credit = { key: string; title: string; page: string; license: string };

export const CREDITS: Credit[] = [
  {
    key: 'ceiling',
    title: '天井画（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Sistine_ceiling.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingAdam',
    title: '天井画「アダムの創造」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:A_Cria%C3%A7%C3%A3o_de_Ad%C3%A3o_-_Michelangelo_Buonarroti.jpg',
    license: 'CC0'
  },
  {
    key: 'ceilingDeluge',
    title: '天井画「大洪水」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:El_Diluvio.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingLibyan',
    title: '天井画「リビアの巫女」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Sibila_L%C3%ADbica.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingDelphic',
    title: '天井画「デルポイの巫女」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Sibila_D%C3%A9lfica.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingNoah',
    title: '天井画「ノアの泥酔」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:EmbriaguezNoe.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingSacrifice',
    title: '天井画「ノアの燔祭」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo,_Sacrifice_of_Noah_00.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingFall',
    title: '天井画「原罪と楽園追放」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Expulsion_del_para%C3%ADso.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingEve',
    title: '天井画「イヴの創造」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:The_Creation_of_Eve_(1).png',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingWaters',
    title: '天井画「大地と水の分離」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Separaci%C3%B3n.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingSun',
    title: '天井画「太陽と月の創造」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Creaci%C3%B3n_del_sol,_luna_y_planetas.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingLight',
    title: '天井画「光と闇の分離」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_019.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingJeremiah',
    title: '天井画「預言者エレミヤ」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:%D0%9F%D1%80%D0%BE%D1%80%D0%BE%D0%BA_%D0%98%D0%B5%D1%80%D0%B5%D0%BC%D0%B8%D1%8F,_%D0%9C%D0%B8%D0%BA%D0%B5%D0%BB%D0%B0%D0%BD%D0%B6%D0%B5%D0%BB%D0%BE_%D0%91%D1%83%D0%BE%D0%BD%D0%B0%D1%80%D0%BE%D1%82%D1%82%D0%B8.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingPersian',
    title: '天井画「ペルシャの巫女」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_036.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingEzekiel',
    title: '天井画「預言者エゼキエル」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Ezekiel_by_Michelangelo,_restored_-_large.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingErythraean',
    title: '天井画「エリュトライの巫女」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_033.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingJoel',
    title: '天井画「預言者ヨエル」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_029.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingDaniel',
    title: '天井画「預言者ダニエル」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_026.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingCumaean',
    title: '天井画「クマエの巫女」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:CumaeanSibylByMichelangelo.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingIsaiah',
    title: '天井画「預言者イザヤ」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_028.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingJonah',
    title: '天井画「預言者ヨナ」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_030.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'ceilingZechariah',
    title: '天井画「預言者ゼカリヤ」（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_Buonarroti_031.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'judgment',
    title: '最後の審判（ミケランジェロ）',
    page: 'https://commons.wikimedia.org/wiki/File:Last_Judgement_(Michelangelo).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'mosesEgypt',
    title: 'モーセのエジプトへの旅（ペルジーノ）',
    page: 'https://commons.wikimedia.org/wiki/File:Pietro_Perugino_cat13d.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'mosesTrials',
    title: 'モーセの試練（ボッティチェッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Eventos_de_la_vida_de_Mois%C3%A9s_(Sandro_Botticelli).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'redSea',
    title: '紅海の横断（コジモ・ロッセッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Cosimo_Rosselli_Attraversamento_del_Mar_Rosso.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'goldenCalf',
    title: '十戒の石板と金の子牛（コジモ・ロッセッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Cosimo_Rosselli_le_Tavole_della_Legge.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'korah',
    title: 'コラの懲罰（ボッティチェッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Sandro_Botticelli_031.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'mosesDeath',
    title: 'モーセの遺言と死（シニョレッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Signorelli,_Luca_-_Moses%27s_Testament_and_Death_-_1481-82.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'mosesBody',
    title: 'モーセの遺体をめぐる争い（マッテオ・ダ・レッチェ）',
    page: 'https://commons.wikimedia.org/wiki/File:Matteo_da_Lecce_-_Disputa_junto_al_cuerpo_de_Mois%C3%A9s_(Capilla_Sixtina,_Roma,_1572-85).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'baptism',
    title: 'キリストの洗礼（ペルジーノ）',
    page: 'https://commons.wikimedia.org/wiki/File:Pietro_Perugino_037.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'temptations',
    title: 'キリストの試練（ボッティチェッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:05_Tentaciones_de_Cristo_(Botticelli).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'apostles',
    title: '最初の使徒の召命（ギルランダイオ）',
    page: 'https://commons.wikimedia.org/wiki/File:Domenico_Ghirlandaio_-_Llamada_a_los_primeros_ap%C3%B3stoles_(Capilla_Sixtina,_Roma,_1481-82).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'sermon',
    title: '山上の垂訓（コジモ・ロッセッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Cosimo_Rosselli_Sermone_della_Montagna.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'keys',
    title: '聖ペテロへの天国の鍵の授与（ペルジーノ）',
    page: 'https://commons.wikimedia.org/wiki/File:Pietro_Perugino_034.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'supper',
    title: '最後の晩餐（コジモ・ロッセッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Cosimo_Rosselli_Ultima_cena.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'resurrection',
    title: 'キリストの復活（ヘンドリック・ファン・デン・ブルック）',
    page: 'https://commons.wikimedia.org/wiki/File:Hendrick_van_den_Broeck_-_Resurrecci%C3%B3n_de_Cristo_(Capilla_Sixtina,_Roma,_1572-85).jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'pope1',
    title: '教皇像 1',
    page: 'https://commons.wikimedia.org/wiki/File:Pietro_Perugino_cat13c.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'pope2',
    title: '教皇像 2',
    page: 'https://commons.wikimedia.org/wiki/File:Pietro_Perugino_cat13b.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'pope3',
    title: '教皇シクストゥス 2 世（ボッティチェッリ）',
    page: 'https://commons.wikimedia.org/wiki/File:Sandro_Botticelli_-_Sixte_II.jpg',
    license: 'パブリックドメイン'
  },
  {
    key: 'pope4',
    title: '教皇アナクレトゥス（ギルランダイオ）',
    page: 'https://commons.wikimedia.org/wiki/File:Il_pontefice_Anacleto_Ateniese_(Ghirlandaio).webp',
    license: 'パブリックドメイン'
  },
  {
    key: 'pope5',
    title: '教皇クレメンス 1 世（ギルランダイオ）',
    page: 'https://commons.wikimedia.org/wiki/File:Il_pontefice_Clemente_I_Romano_(Ghirlandaio).webp',
    license: 'パブリックドメイン'
  }
];
