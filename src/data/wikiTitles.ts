/**
 * 21 位哲学家的维基百科肖像直链(预先用 PowerShell + 维基 REST summary API 抓取,
 * 静态化到这里,避免运行时跨网络问题)。
 *
 * 抓取命令参考 .fetch_portraits.ps1 流程。
 *
 * URL 都已清洗 utm 参数,直接是 upload.wikimedia.org 的 raw 文件链接。
 */
export const wikiPortraits: Record<string, string | null> = {
  socrates:
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Socrates_Louvre.jpg",
  plato:
    "https://upload.wikimedia.org/wikipedia/commons/d/da/Plato_Pio-Clemetino_Inv305.jpg",
  laozi:
    "https://upload.wikimedia.org/wikipedia/commons/e/e8/Zhang_Lu-Laozi_Riding_an_Ox.jpg",
  zhuangzi:
    "https://upload.wikimedia.org/wikipedia/commons/d/d4/%E7%8E%84%E9%96%80%E5%8D%81%E5%AD%90%E5%9C%96_%E8%8E%8A%E5%AD%90.jpg",
  siddhartha:
    "https://upload.wikimedia.org/wikipedia/commons/f/ff/Buddha_in_Sarnath_Museum_%28Dhammajak_Mutra%29.jpg",
  wangyangming:
    "https://upload.wikimedia.org/wikipedia/commons/7/7a/%E7%8E%8B%E5%AE%88%E4%BB%81.jpg",
  kant:
    "https://upload.wikimedia.org/wikipedia/commons/7/79/Immanuel_Kant_-_Gemaelde_1.jpg",
  hegel:
    "https://upload.wikimedia.org/wikipedia/commons/c/cc/Jakob_Schlesinger_-_Hegel_1831.jpg",
  feuerbach:
    "https://upload.wikimedia.org/wikipedia/commons/f/f6/Feuerbach_Ludwig.jpg",
  marx:
    "https://upload.wikimedia.org/wikipedia/commons/e/e5/Karl_Marx%2C_1875.jpg",
  schelling:
    "https://upload.wikimedia.org/wikipedia/commons/e/ee/Nb_pinacoteca_stieler_friedrich_wilhelm_joseph_von_schelling.jpg",
  husserl:
    "https://upload.wikimedia.org/wikipedia/commons/8/8d/Edmund_Husserl_1910s.jpg",
  heidegger:
    "https://upload.wikimedia.org/wikipedia/commons/1/12/Freiburg%2C_Z%C3%A4hringen-_Jahnhalle%2C_Prof._Martin_Heidegger_w%C3%A4hrend_eines_Vortrags_-_LABW_-_Staatsarchiv_Freiburg_W_134_Nr._023740f_%28cropped%29.jpeg",
  merleauponty:
    "https://upload.wikimedia.org/wikipedia/commons/9/98/Maurice_Merleau-Ponty.jpg",
  foucault:
    "https://upload.wikimedia.org/wikipedia/commons/c/ca/Photo_of_Michel_Foucault_on_1970_dustjacket_of_The_Order_of_Things.jpg",
  derrida:
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Derrida_EHESS_%28cropped%29.png",
  nietzsche:
    "https://upload.wikimedia.org/wikipedia/commons/1/1b/Nietzsche187a.jpg",
  sartre:
    "https://upload.wikimedia.org/wikipedia/commons/e/e9/Jean_Paul_Sartre_1965.jpg",
  camus:
    "https://upload.wikimedia.org/wikipedia/commons/0/08/Albert_Camus%2C_gagnant_de_prix_Nobel%2C_portrait_en_buste%2C_pos%C3%A9_au_bureau%2C_faisant_face_%C3%A0_gauche%2C_cigarette_de_tabagisme.jpg",
  russell:
    "https://upload.wikimedia.org/wikipedia/commons/f/f4/Bertrand_Russell_in_1936.jpg",
  wittgenstein:
    "https://upload.wikimedia.org/wikipedia/commons/4/45/Ludwig_Wittgenstein_1929.jpg",

  // ===== 文学家 / 诗人 / 思想者 =====
  hesse:
    "https://upload.wikimedia.org/wikipedia/commons/d/da/Hermann_Hesse_2.jpg",
  kafka:
    "https://upload.wikimedia.org/wikipedia/commons/2/26/Franz_Kafka%2C_1923.jpg",
  borges:
    "https://upload.wikimedia.org/wikipedia/commons/8/89/Jorge_Luis_Borges_1951%2C_by_Grete_Stern_%28full%29.jpg",
  rilke:
    "https://upload.wikimedia.org/wikipedia/commons/5/5d/Rainer_Maria_Rilke_1900.jpg",
};
