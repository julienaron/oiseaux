// Fiches des oiseaux de Provence. Photos et chants : iNaturalist, auteurs cités dans chaque fiche.
const OISEAUX = [
 {
  "id": "rougegorge-familier",
  "nom": "Rougegorge familier",
  "latin": "Erithacus rubecula",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Graines, flocons d'avoine et miettes de graisse, posés au sol ou à plat.",
  "voir": "Gorge et front orange, ventre clair, petit corps tout rond.",
  "vie": "Très attaché à son coin de jardin, il le défend même contre les autres rougegorges. Il s'approche volontiers des jardiniers pour attraper les vers qu'ils déterrent.",
  "mange": "Insectes, vers et araignées ; des baies en hiver.",
  "nid": "Un nid de feuilles et de mousse caché près du sol, dans le lierre ou un talus.",
  "secret": "Le mâle et la femelle chantent tous les deux, même en plein hiver.",
  "photos": [
   "naturpel (CC BY-NC)",
   "jorgepi209232 (CC BY-NC)",
   "Sean (CC BY-NC)"
  ],
  "chant": "ericd02"
 },
 {
  "id": "mesange-charbonniere",
  "nom": "Mésange charbonnière",
  "latin": "Parus major",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Tournesol et boules de graisse sans filet.",
  "voir": "Tête noire, joues blanches et une cravate noire sur le ventre jaune.",
  "vie": "Curieuse et acrobate, c'est souvent la première à trouver une mangeoire. La cravate du mâle est plus large que celle de la femelle.",
  "mange": "Chenilles et insectes au printemps, graines en hiver.",
  "nid": "Dans un trou d'arbre, un mur ou un nichoir.",
  "secret": "Pour nourrir une nichée, les parents rapportent des centaines de chenilles par jour.",
  "photos": [
   "Oscar Valencoso - Salomé Planas (CC BY-NC)",
   "hedera.baltica (CC BY-SA)",
   "Jon J. Laysell (CC BY-NC)"
  ],
  "chant": "francescocecere"
 },
 {
  "id": "mesange-bleue",
  "nom": "Mésange bleue",
  "latin": "Cyanistes caeruleus",
  "cm": 12,
  "saison": "annee",
  "mangeoire": "Tournesol et boules de graisse sans filet.",
  "voir": "Calotte bleue, trait noir sur l'œil, ventre jaune.",
  "vie": "Légère comme une lettre, elle se suspend la tête en bas au bout des branches les plus fines.",
  "mange": "Pucerons, chenilles, petites graines.",
  "nid": "Dans une cavité ou un nichoir à petite entrée.",
  "secret": "Son bleu brille en ultraviolet : les mésanges y voient des nuances invisibles pour nous.",
  "photos": [
   "rorygardner79 (CC BY-NC)",
   "pete beard (CC BY)",
   "hedera.baltica (CC BY-SA)"
  ],
  "chant": "blueybirdy"
 },
 {
  "id": "mesange-huppee",
  "nom": "Mésange huppée",
  "latin": "Lophophanes cristatus",
  "cm": 12,
  "saison": "annee",
  "mangeoire": "Tournesol et graisse, surtout s'il y a des pins tout près.",
  "voir": "Une huppe pointue noire et blanche, une joue bordée de noir.",
  "vie": "Elle vit dans les pinèdes, toute l'année au même endroit. Son petit trille roulé la trahit souvent avant qu'on la voie.",
  "mange": "Insectes, araignées et graines de pin.",
  "nid": "Elle creuse elle-même son trou dans le bois mort et tendre.",
  "secret": "Elle cache des graines dans l'écorce en automne pour les retrouver en hiver.",
  "photos": [
   "Erik Eckstein (CC BY-NC)",
   "anonymous (CC BY)",
   "domaine public"
  ],
  "chant": "ahabo"
 },
 {
  "id": "mesange-a-longue-queue",
  "nom": "Mésange à longue queue",
  "latin": "Aegithalos caudatus",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Boules de graisse, en petite bande.",
  "voir": "Une boule de plumes rose, noire et blanche avec une très longue queue.",
  "vie": "Elle se déplace en famille, sans arrêt, en s'appelant par de petits cris. La nuit, toute la bande dort serrée sur une branche pour se tenir chaud.",
  "mange": "Minuscules insectes et leurs œufs.",
  "nid": "Un nid en forme de boule, tissé de mousse, de lichen et de toiles d'araignée.",
  "secret": "Son nid peut contenir plus de mille plumes.",
  "photos": [
   "caroline legg (CC BY)",
   "Ken Billington (CC BY-SA)",
   "Luca Boscain (CC BY-NC)"
  ],
  "chant": "margherita_bg"
 },
 {
  "id": "mesange-noire",
  "nom": "Mésange noire",
  "latin": "Periparus ater",
  "cm": 11,
  "saison": "annee",
  "mangeoire": "Tournesol, qu'elle emporte pour le cacher.",
  "voir": "Tête noire, joues blanches et une tache blanche sur la nuque.",
  "vie": "C'est la plus petite de nos mésanges. Elle préfère les conifères et descend parfois en plaine en hiver.",
  "mange": "Insectes et graines de conifères.",
  "nid": "Dans un trou, souvent près du sol.",
  "secret": "La tache blanche de sa nuque suffit à la distinguer de la charbonnière.",
  "photos": [
   "Luiz Lapa (CC BY)",
   "Leonid (CC BY-NC)",
   "yury-redkin (CC BY-NC)"
  ],
  "chant": "sastreo"
 },
 {
  "id": "moineau-domestique",
  "nom": "Moineau domestique",
  "latin": "Passer domesticus",
  "cm": 15,
  "saison": "annee",
  "mangeoire": "Mélange de graines, en bande.",
  "voir": "Le mâle a une calotte grise et une bavette noire ; la femelle est brun clair avec un sourcil beige.",
  "vie": "Il vit près des humains depuis des milliers d'années. Il aime la compagnie : repas, disputes et siestes se font en groupe.",
  "mange": "Graines, et insectes pour les petits.",
  "nid": "Sous les tuiles, dans les trous des murs, souvent en colonie.",
  "secret": "Il prend des bains de poussière pour nettoyer ses plumes.",
  "photos": [
   "Esteban Poveda (CC BY)",
   "Deepak Sundar (CC BY-SA)",
   "David M. Gascoigne (CC BY-NC)"
  ],
  "chant": "ngoomie"
 },
 {
  "id": "moineau-friquet",
  "nom": "Moineau friquet",
  "latin": "Passer montanus",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Petites graines, millet.",
  "voir": "Calotte marron et une tache noire sur la joue blanche.",
  "vie": "Plus discret que son cousin domestique, il préfère les vergers et les campagnes. Mâle et femelle se ressemblent.",
  "mange": "Graines et insectes.",
  "nid": "Dans un trou d'arbre ou un nichoir.",
  "secret": "Ses effectifs ont beaucoup baissé en France : le voir est une chance.",
  "photos": [
   "Дмитрий Осипов (CC BY-NC)",
   "莲子 (CC BY-NC-SA)",
   "Yiwenyiwen (CC BY-SA)"
  ],
  "chant": "jeremybarker"
 },
 {
  "id": "pinson-des-arbres",
  "nom": "Pinson des arbres",
  "latin": "Fringilla coelebs",
  "cm": 15,
  "saison": "annee",
  "mangeoire": "Graines tombées au sol, tournesol.",
  "voir": "Le mâle a la poitrine rosée et la tête gris bleu ; deux barres blanches sur l'aile.",
  "vie": "Il marche par petits pas sous les mangeoires. En hiver, des bandes venues du nord rejoignent ceux de Provence.",
  "mange": "Graines, bourgeons, et insectes au printemps.",
  "nid": "Une coupe parfaite de mousse et de lichen, à la fourche d'une branche.",
  "secret": "Son chant se termine toujours par une petite pirouette.",
  "photos": [
   "Jonny Andrews (CC BY-NC)",
   "William Stephens (CC BY)",
   "Caiden (CC BY-NC)"
  ],
  "chant": "francescocecere"
 },
 {
  "id": "pinson-du-nord",
  "nom": "Pinson du Nord",
  "latin": "Fringilla montifringilla",
  "cm": 15,
  "saison": "hiver",
  "mangeoire": "Tournesol et graines au sol.",
  "voir": "Poitrine et épaules orange, croupion blanc bien visible en vol.",
  "vie": "Il niche en Scandinavie et en Russie, et ne vient chez nous que pour l'hiver, souvent mêlé aux pinsons des arbres.",
  "mange": "Faînes de hêtre et graines.",
  "nid": "Dans les bouleaux du Grand Nord, jamais en Provence.",
  "secret": "Certains hivers, il arrive par millions en Europe.",
  "photos": [
   "Геннадий Колотин (CC BY-NC)",
   "Greg Lasley (CC BY-NC)",
   "Dina Nesterkova (CC BY-NC)"
  ],
  "chant": "yehoryatsiuk"
 },
 {
  "id": "chardonneret-elegant",
  "nom": "Chardonneret élégant",
  "latin": "Carduelis carduelis",
  "cm": 13,
  "saison": "annee",
  "mangeoire": "Graines de tournesol et de chardon.",
  "voir": "Masque rouge et large bande jaune d'or sur l'aile noire.",
  "vie": "Il danse au sommet des chardons pour en tirer les graines. Dans une bande, tout le monde bavarde en même temps.",
  "mange": "Graines de chardon, de pissenlit et de tournesol.",
  "nid": "Une petite coupe douce au bout d'une branche.",
  "secret": "Il est protégé, mais encore capturé illégalement pour son chant, surtout dans le sud.",
  "photos": [
   "Antti Henttonen (CC BY-NC)",
   "Росица Делчева ППМГ Сливен (CC BY-NC)",
   "Caiden (CC BY-NC)"
  ],
  "chant": "sadyfox"
 },
 {
  "id": "verdier-d-europe",
  "nom": "Verdier d'Europe",
  "latin": "Chloris chloris",
  "cm": 15,
  "saison": "annee",
  "mangeoire": "Tournesol : il s'installe et ne laisse pas facilement la place.",
  "voir": "Vert olive, avec une bande jaune vif au bord de l'aile et un gros bec clair.",
  "vie": "Au printemps, le mâle chante en vol, avec des battements d'ailes lents comme un papillon.",
  "mange": "Graines et bourgeons.",
  "nid": "Dans un buisson épais ou une haie de cyprès.",
  "secret": "Il est sensible à une maladie transmise aux mangeoires : un nettoyage régulier le protège.",
  "photos": [
   "Martin Kunz (CC BY)",
   "Elizaveta Volkova (CC BY-NC)",
   "Paulo Martins (CC BY-SA)"
  ],
  "chant": "christiansw"
 },
 {
  "id": "serin-cini",
  "nom": "Serin cini",
  "latin": "Serinus serinus",
  "cm": 12,
  "saison": "annee",
  "mangeoire": "Petites graines, au sol.",
  "voir": "Tout petit, jaune et rayé, avec un bec minuscule.",
  "vie": "Cousin sauvage du canari, il aime la chaleur, les pins et les cyprès des jardins de Provence.",
  "mange": "Toutes petites graines d'herbes.",
  "nid": "Une coupe minuscule dans un conifère ou un olivier.",
  "secret": "Son chant ressemble à du verre que l'on froisse.",
  "photos": [
   "brian fisher (CC BY-NC)",
   "janofonsagrada (CC BY-NC)",
   "hedera.baltica (CC BY-SA)"
  ],
  "chant": "euqirneto"
 },
 {
  "id": "tarin-des-aulnes",
  "nom": "Tarin des aulnes",
  "latin": "Spinus spinus",
  "cm": 12,
  "saison": "hiver",
  "mangeoire": "Tournesol et graines de chardon.",
  "voir": "Jaune et noir, rayé, le mâle avec une petite calotte noire.",
  "vie": "Il arrive avec le froid, en bandes serrées, et mange suspendu la tête en bas comme une mésange.",
  "mange": "Graines d'aulne et de bouleau.",
  "nid": "Haut dans les sapins de montagne.",
  "secret": "Certaines années on en voit partout, d'autres presque aucun.",
  "photos": [
   "caroline legg (CC BY)",
   "Baresi franco (CC BY-SA)",
   "Hennie Cuper (CC BY-NC)"
  ],
  "chant": "twig777"
 },
 {
  "id": "grosbec-casse-noyaux",
  "nom": "Grosbec casse-noyaux",
  "latin": "Coccothraustes coccothraustes",
  "cm": 18,
  "saison": "hiver",
  "mangeoire": "Tournesol et noyaux de cerises.",
  "voir": "Un bec énorme, une grosse tête rousse, le tour du bec noir.",
  "vie": "Impressionnant mais très timide, il reste en haut des arbres et file au moindre bruit.",
  "mange": "Graines dures et noyaux.",
  "nid": "En haut d'un arbre, en forêt.",
  "secret": "Son bec est assez puissant pour casser un noyau de cerise.",
  "photos": [
   "Александр (CC BY-NC-SA)",
   "dirkey (CC BY-NC)",
   "Mikhail Ezdakov (CC BY-NC)"
  ],
  "chant": "jeremybarker"
 },
 {
  "id": "merle-noir",
  "nom": "Merle noir",
  "latin": "Turdus merula",
  "cm": 25,
  "saison": "annee",
  "mangeoire": "Pommes abîmées et raisins secs, au sol.",
  "voir": "Le mâle est noir au bec orange ; la femelle est toute brune.",
  "vie": "Il court sur la pelouse, s'arrête, penche la tête et tire un ver. Au crépuscule, il chante du haut d'un toit.",
  "mange": "Vers de terre, insectes, baies et fruits.",
  "nid": "Une coupe d'herbes et de boue dans une haie.",
  "secret": "Chaque merle compose son propre chant et l'enrichit au fil des ans.",
  "photos": [
   "Luiz Lapa (CC BY)",
   "johanni (CC BY-NC)",
   "Alexis Tinker-Tsavalas (CC BY)"
  ],
  "chant": "damiano_oldoni"
 },
 {
  "id": "grive-musicienne",
  "nom": "Grive musicienne",
  "latin": "Turdus philomelos",
  "cm": 22,
  "saison": "hiver",
  "mangeoire": "Pommes et baies, au sol.",
  "voir": "Dos brun, poitrine crème couverte de petites taches en pointe.",
  "vie": "En Provence, on la voit surtout de l'automne au printemps, sous les haies et les oliviers.",
  "mange": "Escargots, vers et baies.",
  "nid": "Une coupe tapissée de boue bien lisse.",
  "secret": "Elle casse les escargots sur une pierre, toujours la même : on l'appelle son enclume.",
  "photos": [
   "Ximo Galarza (CC BY-NC-SA)",
   "Samuel Amaris (CC BY-NC)",
   "Sid Mosdell (CC BY)"
  ],
  "chant": "shahrzadasa"
 },
 {
  "id": "rougequeue-noir",
  "nom": "Rougequeue noir",
  "latin": "Phoenicurus ochruros",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Il vient peu aux graines ; il préfère les insectes et les baies.",
  "voir": "Gris sombre à noir, avec une queue rousse qui tremble sans arrêt.",
  "vie": "Perché sur un toit ou un muret, il fait des révérences. En hiver, il descend des montagnes vers la côte.",
  "mange": "Insectes, araignées, quelques baies.",
  "nid": "Dans un trou de mur ou sous un toit.",
  "secret": "Son chant contient un bruit de papier froissé.",
  "photos": [
   "Paul Cools (CC BY-NC)",
   "Paul Cools (CC BY-NC)",
   "Ben Deito (CC BY-NC-SA)"
  ],
  "chant": "plucian"
 },
 {
  "id": "rougequeue-a-front-blanc",
  "nom": "Rougequeue à front blanc",
  "latin": "Phoenicurus phoenicurus",
  "cm": 14,
  "saison": "ete",
  "mangeoire": "Il ne vient pas aux mangeoires : il chasse les insectes.",
  "voir": "Le mâle a le front blanc, la gorge noire et le ventre orange ; la queue est rousse.",
  "vie": "Il revient d'Afrique en avril et repart à la fin de l'été. Il aime les vieux jardins et leurs arbres creux.",
  "mange": "Insectes et araignées, baies en fin d'été.",
  "nid": "Dans un trou d'arbre ou un nichoir.",
  "secret": "Il traverse le Sahara deux fois par an.",
  "photos": [
   "Pablo Pozo (CC BY-NC)",
   "Александр (CC BY-NC-SA)",
   "Саша Козырев (CC BY-NC)"
  ],
  "chant": "paul_luap"
 },
 {
  "id": "fauvette-a-tete-noire",
  "nom": "Fauvette à tête noire",
  "latin": "Sylvia atricapilla",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Fruits, baies et graisse en hiver.",
  "voir": "Le mâle a une calotte noire, la femelle une calotte brun roux.",
  "vie": "Discrète dans les feuillages, elle chante merveilleusement bien dès la fin de l'hiver.",
  "mange": "Insectes, puis baies de lierre et figues.",
  "nid": "Une coupe légère dans un buisson ou des ronces.",
  "secret": "Son chant flûté est l'un des plus beaux des jardins.",
  "photos": [
   "Ad Konings (CC BY-NC)",
   "albissers_grund (CC BY-NC)",
   "Nik Borrow (CC BY-NC)"
  ],
  "chant": "ahabo"
 },
 {
  "id": "fauvette-melanocephale",
  "nom": "Fauvette mélanocéphale",
  "latin": "Curruca melanocephala",
  "cm": 13,
  "saison": "annee",
  "mangeoire": "Elle ne vient pas aux graines ; elle aime les baies.",
  "voir": "Le mâle a la tête noire et un cercle rouge vif autour de l'œil.",
  "vie": "C'est la petite reine de la garrigue. On entend surtout son cri sec et rapide, comme un moulinet, caché dans un buisson.",
  "mange": "Insectes, baies et figues.",
  "nid": "Bas dans un buisson épineux ou un chêne kermès.",
  "secret": "Elle vit presque uniquement autour de la Méditerranée.",
  "photos": [
   "António Terra (CC BY-NC)",
   "Agustín Povedano (CC BY-NC-SA)",
   "Carles Pastor (CC BY-SA)"
  ],
  "chant": "anna_c56"
 },
 {
  "id": "accenteur-mouchet",
  "nom": "Accenteur mouchet",
  "latin": "Prunella modularis",
  "cm": 14,
  "saison": "hiver",
  "mangeoire": "Petites graines, sous la mangeoire.",
  "voir": "Tête et poitrine gris bleu, dos brun rayé, bec très fin.",
  "vie": "On le prend souvent pour un moineau. Il avance au ras du sol, presque comme une souris, le long des haies.",
  "mange": "Insectes, et petites graines en hiver.",
  "nid": "Une coupe de mousse dans une haie ; ses œufs sont bleu turquoise.",
  "secret": "Une femelle peut avoir deux compagnons, qui nourrissent ensemble les petits.",
  "photos": [
   "Ben Ackerley (CC BY-NC)",
   "Jonny Andrews (CC BY-NC)",
   "In Memoriam: Mark Kilner (CC BY-NC-SA)"
  ],
  "chant": "euqirneto"
 },
 {
  "id": "troglodyte-mignon",
  "nom": "Troglodyte mignon",
  "latin": "Troglodytes troglodytes",
  "cm": 10,
  "saison": "annee",
  "mangeoire": "Il vient rarement ; laissez-lui un tas de bois et du lierre.",
  "voir": "Minuscule boule brune, la queue dressée.",
  "vie": "Il se faufile dans les tas de bois et les racines. Pour sa taille, sa voix est incroyablement forte.",
  "mange": "Insectes et araignées.",
  "nid": "Une boule de mousse avec une petite entrée sur le côté.",
  "secret": "Le mâle construit plusieurs nids, et la femelle choisit celui qu'elle préfère.",
  "photos": [
   "William Stephens (CC BY)",
   "Imran Shah (CC BY-SA)",
   "Samuel Beyertt (CC BY-NC)"
  ],
  "chant": "euqirneto"
 },
 {
  "id": "sittelle-torchepot",
  "nom": "Sittelle torchepot",
  "latin": "Sitta europaea",
  "cm": 14,
  "saison": "annee",
  "mangeoire": "Tournesol et noisettes, qu'elle emporte une à une.",
  "voir": "Dos gris bleu, ventre orangé et bandeau noir sur l'œil.",
  "vie": "C'est l'un des rares oiseaux capables de descendre un tronc la tête en bas.",
  "mange": "Insectes, graines et noisettes.",
  "nid": "Dans un trou d'arbre, dont elle réduit l'entrée avec de la boue.",
  "secret": "Elle coince les noisettes dans l'écorce pour les casser à coups de bec.",
  "photos": [
   "Frank Vassen (CC BY)",
   "© \nFrank Vassen, some rights reserved (CC BY)",
   "hedera.baltica (CC BY-SA)"
  ],
  "chant": "euqirneto"
 },
 {
  "id": "grimpereau-des-jardins",
  "nom": "Grimpereau des jardins",
  "latin": "Certhia brachydactyla",
  "cm": 12,
  "saison": "annee",
  "mangeoire": "Un peu de graisse étalée sur l'écorce.",
  "voir": "Brun tacheté comme l'écorce, ventre blanc, bec fin et courbé.",
  "vie": "Il monte le tronc en spirale, comme une petite souris, puis s'envole au pied de l'arbre suivant.",
  "mange": "Insectes et araignées cachés dans l'écorce.",
  "nid": "Derrière un morceau d'écorce décollée.",
  "secret": "Il est si bien camouflé qu'on le voit surtout quand il bouge.",
  "photos": [
   "Luigi Andena (CC BY-NC)",
   "Ina Siebert (CC BY-NC)",
   "naturpel (CC BY-NC)"
  ],
  "chant": "euqirneto"
 },
 {
  "id": "pic-epeiche",
  "nom": "Pic épeiche",
  "latin": "Dendrocopos major",
  "cm": 23,
  "saison": "annee",
  "mangeoire": "Graisse et noix.",
  "voir": "Noir et blanc, le dessous de la queue rouge vif. Le mâle a une tache rouge sur la nuque.",
  "vie": "Il tambourine sur les branches sèches pour annoncer que l'arbre est à lui.",
  "mange": "Larves dans le bois, graines de pin, noix.",
  "nid": "Il creuse sa loge dans un tronc.",
  "secret": "Son tambour peut dépasser dix coups par seconde.",
  "photos": [
   "Li Jianong (CC BY-NC)",
   "Paul Cools (CC BY-NC)",
   "hedera.baltica (CC BY-SA)"
  ],
  "chant": "jeremybarker"
 },
 {
  "id": "pic-vert",
  "nom": "Pic vert",
  "latin": "Picus viridis",
  "cm": 32,
  "saison": "annee",
  "mangeoire": "Il ne vient pas à la mangeoire : il cherche les fourmis sur la pelouse.",
  "voir": "Grand, vert, avec une calotte rouge et un masque sombre.",
  "vie": "On le surprend au sol, occupé à fouiller les fourmilières. Son cri ressemble à un grand éclat de rire.",
  "mange": "Des fourmis, presque uniquement.",
  "nid": "Dans une loge creusée dans un arbre.",
  "secret": "Sa langue collante dépasse son bec d'une dizaine de centimètres.",
  "photos": [
   "Steven Schulting (CC BY-NC)",
   "toppieronnie77 (CC BY-NC)",
   "Andrea Poggi (CC BY)"
  ],
  "chant": "bettina149"
 },
 {
  "id": "etourneau-sansonnet",
  "nom": "Étourneau sansonnet",
  "latin": "Sturnus vulgaris",
  "cm": 21,
  "saison": "annee",
  "mangeoire": "Graisse et pommes, en bande bruyante.",
  "voir": "Noir à reflets verts et violets, couvert de points blancs en hiver.",
  "vie": "Il marche d'un pas pressé sur les pelouses. En hiver, des nuées entières dansent dans le ciel du soir.",
  "mange": "Insectes, vers, fruits et olives.",
  "nid": "Dans un trou de mur, de toit ou d'arbre.",
  "secret": "Il imite les autres oiseaux, et parfois une sonnerie ou une alarme.",
  "photos": [
   "ildikorab (CC BY-NC)",
   "Timothy Lindsey (CC BY)",
   "Соколков Юрий Павлович (CC BY-NC)"
  ],
  "chant": "kalvinchan"
 },
 {
  "id": "tourterelle-turque",
  "nom": "Tourterelle turque",
  "latin": "Streptopelia decaocto",
  "cm": 32,
  "saison": "annee",
  "mangeoire": "Graines au sol, en couple.",
  "voir": "Beige rosé, avec un demi-collier noir sur la nuque.",
  "vie": "Fidèle et tranquille, elle roucoule en trois temps sur les antennes et les pins.",
  "mange": "Graines et bourgeons.",
  "nid": "Quelques brindilles posées sur une branche.",
  "secret": "Elle n'est arrivée en France que vers 1950, depuis les Balkans.",
  "photos": [
   "mattecasti (CC BY-NC)",
   "Евгений Попов (CC BY-NC)",
   "Iruka (CC BY-SA)"
  ],
  "chant": "richard54205"
 },
 {
  "id": "pigeon-ramier",
  "nom": "Pigeon ramier",
  "latin": "Columba palumbus",
  "cm": 41,
  "saison": "annee",
  "mangeoire": "Graines au sol ; il mange beaucoup.",
  "voir": "Gros pigeon gris, avec une tache blanche de chaque côté du cou.",
  "vie": "C'est le plus grand de nos pigeons. Autrefois forestier, il s'est installé dans les parcs et les jardins.",
  "mange": "Glands, graines, bourgeons et feuilles.",
  "nid": "Un plateau de brindilles dans un arbre.",
  "secret": "Quand il décolle, ses ailes claquent bruyamment.",
  "photos": [
   "hedera.baltica (CC BY-SA)",
   "Will George (CC BY-NC)",
   "frankielee91 (CC BY-NC)"
  ],
  "chant": "jeremybarker"
 },
 {
  "id": "pie-bavarde",
  "nom": "Pie bavarde",
  "latin": "Pica pica",
  "cm": 45,
  "saison": "annee",
  "mangeoire": "Un peu de tout ; elle fait fuir les plus petits.",
  "voir": "Noire et blanche, longue queue à reflets verts et bleus.",
  "vie": "Très intelligente, elle observe, se souvient et s'organise. Elle vit en couple toute l'année.",
  "mange": "Insectes, fruits, graines et restes.",
  "nid": "Un gros nid de branches avec un toit.",
  "secret": "Elle fait partie des rares animaux qui se reconnaissent dans un miroir.",
  "photos": [
   "Agustín Povedano (CC BY-NC-SA)",
   "Марина Горбунова-Ëлкина (CC BY-NC)",
   "Julio (CC BY-NC)"
  ],
  "chant": "paolasiligardi"
 },
 {
  "id": "geai-des-chenes",
  "nom": "Geai des chênes",
  "latin": "Garrulus glandarius",
  "cm": 34,
  "saison": "annee",
  "mangeoire": "Glands, noix et arachides non salées.",
  "voir": "Beige rosé, moustache noire et plumes bleu vif sur l'aile.",
  "vie": "C'est la sentinelle des bois : dès que quelqu'un approche, il crie pour prévenir tout le monde.",
  "mange": "Glands, insectes et fruits.",
  "nid": "Une coupe de brindilles bien cachée dans un arbre.",
  "secret": "Il enterre des milliers de glands et en oublie : c'est un grand planteur de chênes.",
  "photos": [
   "Luc Viatour (CC BY-SA)",
   "Mikhail Ezdakov (CC BY-NC)",
   "Fomanu (CC BY-SA)"
  ],
  "chant": "vewra"
 },
 {
  "id": "choucas-des-tours",
  "nom": "Choucas des tours",
  "latin": "Coloeus monedula",
  "cm": 33,
  "saison": "annee",
  "mangeoire": "Graines et restes, parfois en bande.",
  "voir": "Petit corbeau à la nuque grise et à l'œil très clair.",
  "vie": "Joyeux et sociable, il tourne autour des clochers et des falaises en criant son nom.",
  "mange": "Insectes, graines et fruits.",
  "nid": "Dans un trou de falaise, une cheminée ou un clocher.",
  "secret": "Les couples restent unis toute leur vie.",
  "photos": [
   "hedera.baltica (CC BY-SA)",
   "Gergely Nigg (CC BY)",
   "nwinograd (CC BY-NC)"
  ],
  "chant": "hdegaetano"
 },
 {
  "id": "huppe-fasciee",
  "nom": "Huppe fasciée",
  "latin": "Upupa epops",
  "cm": 27,
  "saison": "ete",
  "mangeoire": "Elle ne vient pas à la mangeoire : elle fouille la pelouse.",
  "voir": "Orange clair, ailes rayées noir et blanc, grande huppe et long bec courbé.",
  "vie": "Elle revient au printemps et répète son doux « houp-houp-houp » du haut d'un arbre ou d'un cabanon.",
  "mange": "Grosses larves et insectes tirés du sol.",
  "nid": "Dans un trou de mur ou de vieil arbre.",
  "secret": "Son nid sent très mauvais, ce qui éloigne les gourmands.",
  "photos": [
   "Andrej Chudý (CC BY-NC-SA)",
   "Антон Волков (CC BY-NC)",
   "Jean-Marc Linder (CC BY-NC)"
  ],
  "chant": "jacqueline_jeanne"
 },
 {
  "id": "roitelet-a-triple-bandeau",
  "nom": "Roitelet à triple bandeau",
  "latin": "Regulus ignicapilla",
  "cm": 9,
  "saison": "annee",
  "mangeoire": "Il ne vient pas aux graines ; il aime les conifères et le lierre.",
  "voir": "Minuscule et vert, sourcil blanc et couronne orange.",
  "vie": "Il pèse à peine cinq ou six grammes et ne s'arrête jamais de bouger.",
  "mange": "De tout petits insectes.",
  "nid": "Un hamac de mousse suspendu sous une branche.",
  "secret": "Avec son cousin huppé, c'est le plus petit oiseau d'Europe.",
  "photos": [
   "Ad Konings (CC BY-NC)",
   "egorbirder (CC BY)",
   "naturpel (CC BY-NC)"
  ],
  "chant": "gunnerpoulsen"
 },
 {
  "id": "pouillot-veloce",
  "nom": "Pouillot véloce",
  "latin": "Phylloscopus collybita",
  "cm": 11,
  "saison": "annee",
  "mangeoire": "Il ne vient pas aux graines ; il chasse dans les arbustes.",
  "voir": "Petit, vert brun, sourcil pâle et pattes sombres.",
  "vie": "Très présent en Provence en hiver, il s'agite dans les tamaris et les jardins en remuant la queue.",
  "mange": "Moucherons, pucerons et petites araignées.",
  "nid": "Une boule d'herbes près du sol.",
  "secret": "Il chante son surnom : « tchif, tchaf, tchif, tchaf ».",
  "photos": [
   "Mikhail Ezdakov (CC BY-NC)",
   "Rails and roadtrips (CC BY-NC)",
   "egorbirder (CC BY)"
  ],
  "chant": "cjoynson"
 },
 {
  "id": "bergeronnette-grise",
  "nom": "Bergeronnette grise",
  "latin": "Motacilla alba",
  "cm": 18,
  "saison": "annee",
  "mangeoire": "Miettes de graines au sol, sur les terrasses.",
  "voir": "Grise, noire et blanche, avec une longue queue qui se balance.",
  "vie": "Elle trottine sur les parkings, les terrasses et le bord de l'eau. En hiver, elle dort en groupe dans les arbres des villes.",
  "mange": "Moucherons et petits insectes.",
  "nid": "Dans un trou de mur ou sous une tuile.",
  "secret": "On l'appelle aussi hochequeue, parce que sa queue ne s'arrête jamais.",
  "photos": [
   "ZTSurvival (CC BY-NC)",
   "Mikhail Ezdakov (CC BY-NC)",
   "Greg Lasley (CC BY-NC)"
  ],
  "chant": "svetlanarussia"
 },
 {
  "id": "hirondelle-rustique",
  "nom": "Hirondelle rustique",
  "latin": "Hirundo rustica",
  "cm": 18,
  "saison": "ete",
  "mangeoire": "Elle ne vient pas à la mangeoire : elle attrape ses repas en vol.",
  "voir": "Dos bleu nuit, gorge rouge brique et deux longs filets à la queue.",
  "vie": "Elle revient d'Afrique au début du printemps, souvent dans la même grange et dans le même nid.",
  "mange": "Mouches et moustiques.",
  "nid": "Une coupe de boue collée à une poutre.",
  "secret": "Pour bâtir son nid, elle transporte un bon millier de boulettes de boue.",
  "photos": [
   "Donald Davesne (CC BY)",
   "Ad Konings (CC BY-NC)",
   "Jing-Yi Lu (CC BY-NC)"
  ],
  "chant": "sadyfox"
 },
 {
  "id": "petit-duc-scops",
  "nom": "Petit-duc scops",
  "latin": "Otus scops",
  "cm": 20,
  "saison": "ete",
  "mangeoire": "Il ne vient pas à la mangeoire : il chasse la nuit.",
  "voir": "Petit hibou couleur d'écorce, aux yeux jaunes et aux petites aigrettes.",
  "vie": "C'est la voix des nuits d'été en Provence : un « tiou » doux, répété toutes les deux ou trois secondes.",
  "mange": "Sauterelles, papillons de nuit et gros insectes.",
  "nid": "Dans un trou de platane, de mur ou un vieux nid de pie.",
  "secret": "Il passe l'hiver en Afrique.",
  "photos": [
   "naturpel (CC BY-NC)",
   "Светлана Медведева (CC BY-NC)",
   "Aleksey Levashkin (CC BY-NC)"
  ],
  "chant": "pia_stermann"
 },
 {
  "id": "guepier-d-europe",
  "nom": "Guêpier d'Europe",
  "latin": "Merops apiaster",
  "cm": 28,
  "saison": "ete",
  "mangeoire": "Il ne vient pas à la mangeoire : il chasse en plein vol.",
  "voir": "Turquoise, jaune et marron : le plus coloré de Provence.",
  "vie": "Il arrive en mai et vit en colonie près des rivières et des talus de sable.",
  "mange": "Abeilles, guêpes et libellules.",
  "nid": "Un tunnel d'un mètre ou plus, creusé dans un talus.",
  "secret": "Avant de manger une guêpe, il la frotte sur sa branche pour retirer le venin.",
  "photos": [
   "brugorraiztelefonicanet (CC BY-NC)",
   "Paul Cools (CC BY-NC)",
   "Paul Cools (CC BY-NC)"
  ],
  "chant": "puffi_thebikingnaturalist"
 },
 {
  "id": "goeland-leucophee",
  "nom": "Goéland leucophée",
  "latin": "Larus michahellis",
  "cm": 60,
  "saison": "annee",
  "mangeoire": "Ne le nourrissez pas : il s'habitue vite et devient insistant.",
  "voir": "Grand, dos gris, tête blanche, bec et pattes jaunes.",
  "vie": "À Marseille, on l'appelle le gabian. Il niche sur les îles, et de plus en plus sur les toits de la ville.",
  "mange": "Poissons, restes et petits animaux.",
  "nid": "Un tas d'herbes sur un rocher ou un toit.",
  "secret": "Il met environ quatre ans à prendre son plumage d'adulte ; les jeunes sont bruns.",
  "photos": [
   "JÃ¶rg Hempel (CC BY-SA)",
   "Diego González Dopico (CC BY)",
   "Ron + Sandy (CC BY-NC)"
  ],
  "chant": "andrawaag"
 },
 {
  "id": "bruant-zizi",
  "nom": "Bruant zizi",
  "latin": "Emberiza cirlus",
  "cm": 16,
  "saison": "annee",
  "mangeoire": "Petites graines au sol, près d'une haie.",
  "voir": "Le mâle a la tête rayée de jaune et de noir, avec une gorge noire.",
  "vie": "Il aime les restanques, les vignes et les haies. Il chante tout droit perché, une seule note répétée très vite.",
  "mange": "Graines, et sauterelles pour les petits.",
  "nid": "Bas dans un buisson ou une haie.",
  "secret": "Son nom vient de son petit cri : « zi ».",
  "photos": [
   "Paco Gómez (CC BY-SA)",
   "Paul Cools (CC BY-NC)",
   "Tânia Araújo (CC BY-NC)"
  ],
  "chant": "concannonjm"
 }
];
