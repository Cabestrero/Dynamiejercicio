import { BEASTS } from './beasts';
// El mundo de Orvane en el juego: regiones del mapa, Códice y Bestiario. Fuente: docs/MUNDO.md.
// Regla: lo que el personaje no ha descubierto NO se muestra (ni siquiera el título de una verdad oculta).
import type { OriginId } from './creation';

// ---------------- Regiones ----------------
export interface Region {
  id: string; name: string; epithet: string;
  /** Lo que sabe cualquiera de las Tierras Amuralladas. */
  common: string;
  /** Lo que solo sabes tras haber estado allí. */
  detail: string;
  danger: 1 | 2 | 3 | 4 | 5;
  path: string; label: [number, number];
  islands?: string[];
}

export const REGIONS: Region[] = [
  { id: 'hjaldmark', name: 'Hjaldmark', epithet: 'Los Fiordos del Norte', danger: 4, label: [520, 140],
    common: 'Clanes guerreros, drakkares e inviernos que matan. Allí la Niebla está más cerca que en ningún otro sitio.',
    detail: 'Los Jarls gobiernan con honor y con deuda: en las granjas del sur trabajan siervos que heredan lo que deben sus padres.',
    path: 'M240,150 C300,95 420,70 520,72 C640,74 760,100 810,160 C770,190 720,205 650,210 C560,200 470,205 400,215 C330,222 280,215 240,150Z' },
  { id: 'vaskar', name: 'Vaskar', epithet: 'Las Llanuras de la Tormenta', danger: 4, label: [190, 330],
    common: 'Cada pocas semanas una Gran Tormenta barre la región desde la Niebla. Entre tormenta y tormenta se alzan ruinas antiguas.',
    detail: 'Las plantas se esconden bajo tierra cuando llega la tormenta. Las ruinas son de las Nueve Órdenes, y los Ecos son más fuertes aquí.',
    path: 'M110,260 C140,200 200,170 250,160 C280,215 300,230 285,300 C275,360 280,420 250,470 C200,490 140,470 115,420 C95,370 95,310 110,260Z' },
  { id: 'mirr', name: 'El Silencio de Mirr', epithet: 'La región de piedra', danger: 3, label: [358, 300],
    common: 'Hace cien años toda la gente de Mirr se convirtió en piedra en un instante. Nadie entra. Nadie sabe por qué.',
    detail: 'Personas, animales y pájaros en pleno vuelo, todos de piedra. Algunas estatuas tienen lágrimas talladas que antes no estaban.',
    path: 'M285,235 C330,222 380,216 430,222 L440,300 C420,350 380,375 330,380 C300,370 282,340 280,300 C282,270 284,250 285,235Z' },
  { id: 'aurelia', name: 'Aurelia', epithet: 'La Ciudad del Anillo', danger: 2, label: [536, 285],
    common: 'La capital del Imperio. Torres doradas, las estatuas de los Doce Anillos y los Juegos de la Ascensión cada siete años.',
    detail: 'Bajo la ciudad dorada están los Bajos: barrios sin sol, archivos sellados y gente que vive con papeles prestados.',
    path: 'M430,222 C480,206 560,204 640,212 C650,270 645,330 630,380 C600,410 560,430 510,430 C470,420 445,395 432,360 C440,320 445,270 430,222Z' },
  { id: 'kirasame', name: 'Kirasame', epithet: 'La Provincia de la Lluvia Eterna', danger: 3, label: [762, 262],
    common: 'Bosques de bambú, montañas con santuarios y aldeas que no salen de noche. Es la cuna de los Vigías.',
    detail: 'Llueve trescientos días al año. Cada puerta tiene un farol de estelita y la ley más antigua dice que ningún farol se apaga de noche. Aquí los Huecos son más numerosos que en ninguna otra parte.',
    path: 'M640,212 C700,206 760,195 812,165 C860,210 895,280 890,350 C880,420 840,470 780,485 C720,490 670,470 640,440 C632,420 630,400 630,380 C645,330 650,270 640,212Z' },
  { id: 'ishmer', name: 'Ishmer', epithet: 'La Provincia de Ceniza', danger: 4, label: [352, 470],
    common: 'Hace quince años el Imperio la purgó por esconder algo prohibido. Hoy es un desierto gris. Se dice que allí se esconden rebeldes.',
    detail: 'Ciudades quemadas, refugiados y desertores. La Hermandad de la Ceniza tiene aquí su casa.',
    path: 'M250,470 C280,420 280,385 330,380 C380,375 420,350 440,300 C445,350 450,395 470,420 C460,470 430,520 380,545 C320,560 260,540 230,510 C235,495 242,482 250,470Z' },
  { id: 'vael', name: 'Isla de Vael', epithet: 'La Academia', danger: 1, label: [574, 552],
    common: 'Una isla con un castillo-universidad donde se estudia el Trazado y los Pactos. Entrar es difícil; pagarla, más.',
    detail: 'La Academia se levanta sobre los restos de un dios caído. Su biblioteca tiene secciones que no salen en los planos.',
    path: 'M535,478 C560,462 600,466 612,488 C620,512 596,530 566,528 C540,526 524,500 535,478Z' },
  { id: 'velas', name: 'Las Mil Velas', epithet: 'El archipiélago libre', danger: 3, label: [620, 640],
    common: 'Cientos de islas sin rey bajo el Código de la Vela. Piratas, cartógrafos y soñadores que quieren cruzar la Niebla.',
    detail: 'Hay una ciudad-mercado flotante y la Torre del Desafío: cien pisos de combates por dinero y fama.',
    path: 'M420,585 C480,560 640,555 760,575 C790,600 770,640 700,650 C600,660 480,655 430,635 C405,620 405,598 420,585Z',
    islands: ['M440,600 q14,-10 26,0 q-6,12 -26,0Z', 'M488,612 q20,-14 36,0 q-10,14 -36,0Z', 'M545,594 q12,-8 22,0 q-4,10 -22,0Z',
      'M590,618 q22,-12 40,2 q-14,14 -40,-2Z', 'M652,598 q14,-9 26,0 q-6,10 -26,0Z', 'M700,624 q18,-10 32,0 q-8,12 -32,0Z', 'M742,596 q10,-7 18,0 q-4,8 -18,0Z'] },
];
export const regionById = (id: string) => REGIONS.find(r => r.id === id);

/** Lugares señalados en el mapa (solo se muestran si la región está visitada o el lugar es de dominio público). */
export const PLACES: { id: string; region: string; name: string; at: [number, number]; public: boolean }[] = [
  { id: 'aurelia-capital', region: 'aurelia', name: 'Aurelia', at: [536, 312], public: true },
  { id: 'tsuyuno', region: 'kirasame', name: 'Tsuyuno', at: [790, 330], public: false },
  { id: 'amagiri', region: 'kirasame', name: 'Amagiri (a cuatro días)', at: [700, 380], public: false },
  { id: 'academia', region: 'vael', name: 'Academia', at: [574, 496], public: true },
  { id: 'campamento-cuervo', region: 'hjaldmark', name: 'Campamento del Cuervo', at: [430, 200], public: false },
  { id: 'los-bajos', region: 'aurelia', name: 'Los Bajos', at: [500, 345], public: false },
  { id: 'garza-terca', region: 'velas', name: 'La Garza Terca', at: [700, 600], public: false },
  { id: 'valdren', region: 'mirr', name: 'Valdren', at: [340, 340], public: false },
];

export const START_REGION: Record<OriginId, string> = { kirasame: 'kirasame', hjaldmark: 'hjaldmark', ceniza: 'aurelia', velas: 'velas', vael: 'vael', mirr: 'mirr' };

// ---------------- Códice ----------------
export type CodexCat = 'El mundo' | 'Historia' | 'El poder' | 'Facciones' | 'Lugares';
export interface CodexEntry {
  id: string; cat: CodexCat; title: string;
  /** Lo que se cuenta: la versión que conoce la gente. */
  text: string;
  /** Capas de verdad, que solo se ven al descubrirlas. */
  layers?: { id: string; title: string; text: string }[];
}

export const CODEX: CodexEntry[] = [
  { id: 'anillo', cat: 'El mundo', title: 'El Anillo',
    text: 'Un aro inmenso de piedra y luz rodea el cielo. Está roto: le falta un tramo y sus bordes se deshacen. A veces caen fragmentos ardientes; el metal que traen es la estelita.',
    layers: [{ id: 'anillo-carcel', title: 'Lo que es en realidad', text: 'El Anillo es la cárcel de los Siete. Cuando caiga el último fragmento, volverán.' }] },
  { id: 'niebla', cat: 'El mundo', title: 'La Niebla',
    text: 'Una pared gris de tormenta perpetua rodea las Tierras Amuralladas. Quien entra no vuelve. El Imperio enseña que más allá solo hay vacío y monstruos.',
    layers: [
      { id: 'niebla-mundo', title: 'Al otro lado', text: 'Más allá de la Niebla hay otro mundo, enorme, con sus propios reinos.' },
      { id: 'niebla-corazon', title: 'Lo que la sostiene', text: 'La Niebla es uno de los Siete Corazones, encadenado por el Pacto del Emperador. Su Precio son vidas.' }] },
  { id: 'tierras', cat: 'El mundo', title: 'Las Tierras Amuralladas',
    text: 'Las tierras bajo el Anillo, encerradas por la Niebla: Aurelia, Hjaldmark, Kirasame, Vaskar, Ishmer, el Silencio de Mirr, la isla de Vael y el archipiélago de las Mil Velas. Es todo el mundo que existe. O eso dicen.' },
  { id: 'estelita', cat: 'El mundo', title: 'La estelita',
    text: 'El metal que cae del Anillo. Arde frío, guarda el Aliento y no se oxida. Un farol de estelita aleja a los Huecos; un arma de estelita vale una fortuna.' },
  { id: 'huecos', cat: 'El mundo', title: 'Los Huecos',
    text: 'Criaturas que parecen talladas en sombra, con una grieta brillante donde debería estar el corazón. Salen de noche. Temen la luz de la estelita.',
    layers: [
      { id: 'huecos-personas', title: 'Lo que fueron', text: 'Los Huecos fueron personas: portadores que rompieron su Pacto tres veces y fueron devorados por su Eco.' },
      { id: 'huecos-fabricados', title: 'Quién los hace', text: 'El Imperio fuerza Pactos a presos y a los perdedores de los Juegos, y los suelta cerca de la Niebla.' },
      { id: 'huecos-recuerdan', title: 'Lo que queda', text: 'Un Hueco todavía recuerda. Si se pronuncia su nombre verdadero, puede volver por un instante.' }] },
  { id: 'ley-precio', cat: 'El poder', title: 'La Ley del Precio',
    text: '«Nada nace de la nada. Todo poder se paga.» Con Aliento, que se recupera; con Juramentos, que se cumplen o se rompen; o con Huella, que no vuelve jamás.' },
  { id: 'aliento', cat: 'El poder', title: 'El Aliento y las Formas',
    text: 'Todo ser vivo tiene Aliento. Se entrena con Formas, escuelas de respiración y movimiento, cuyos Movimientos se aprenden de uno en uno.' },
  { id: 'rito', cat: 'El poder', title: 'El Rito de la Vela',
    text: 'Al cumplir los quince años, cada persona sostiene una vela de estelita sobre la palma. La llama revela su Tono: Ceniza, Céfiro, Roca, Trueno o Marea. Cada uno domina al siguiente.',
    layers: [{ id: 'rito-ocultos', title: 'Los Tonos que no se nombran', text: 'Existen dos Tonos más. Alba, que aparece una vez por generación. Y Vacío, que desde la Purga se castiga con la muerte.' }] },
  { id: 'ecos', cat: 'El poder', title: 'Los Ecos y los Pactos',
    text: 'Se dice que en los lugares cargados de emoción viven Ecos: voces, animales de luz, sombras. Quien pacta con uno recibe un Don, a cambio de un Juramento. Romperlo tiene un precio terrible.',
    layers: [{ id: 'ecos-dioses', title: 'De dónde vienen', text: 'Los Ecos son las mentes rotas de los siete dioses que la humanidad mató.' }] },
  { id: 'lazos', cat: 'El poder', title: 'Los Lazos',
    text: 'Hay quien camina con una criatura que vive en su sombra y acude cuando la llaman. Los Vigías los llaman Lazos. Se necesita el Rito de Llamada, y que la criatura te acepte.' },
  { id: 'imperio', cat: 'Facciones', title: 'La Corona Áurea',
    text: 'El Imperio protege las Tierras Amuralladas desde hace cuatrocientos años. Lo gobierna el Emperador Eterno; sus Doce Anillos son los portadores más fuertes del mundo.',
    layers: [{ id: 'imperio-emperador', title: 'El rostro del Emperador', text: 'El Emperador lleva cuatrocientos años en el trono con el mismo rostro. Su vida la pagan otros.' }] },
  { id: 'vigias', cat: 'Facciones', title: 'La Orden de los Vigías',
    text: 'Cazan Huecos y protegen las aldeas. Para entrar hay que superar el Examen de Vigía, que se celebra cada año y del que no todos vuelven.' },
  { id: 'juegos', cat: 'Facciones', title: 'Los Juegos de la Ascensión',
    text: 'Cada siete años, cada región envía dos tributos de quince a diecinueve años a la arena del Cráter de Estelita. Solo puede quedar uno, y el ganador recibe un Pacto con un Eco mayor.',
    layers: [{ id: 'juegos-verdad', title: 'Lo que recibe el ganador', text: 'El ganador no recibe un Eco mayor: es entregado a uno.' }] },
  { id: 'quiebra', cat: 'Historia', title: 'La Quiebra',
    text: 'Hace mil años, los primeros humanos con poder mataron a los siete dioses. El Anillo se rompió. Nadie recuerda por qué lo hicieron.' },
  { id: 'abandono', cat: 'Historia', title: 'El Abandono',
    text: 'Hace cuatrocientos años, las Nueve Órdenes de caballeros rompieron sus Pactos en un solo día y desaparecieron. Ese mismo día surgió la Niebla y el Primer Emperador unificó las tierras.',
    layers: [{ id: 'abandono-razon', title: 'Por qué lo hicieron', text: 'Descubrieron que cuanto más poder se usa, más cerca están los Siete de renacer. Rompieron sus Pactos para frenarlo.' }] },
  { id: 'purga', cat: 'Historia', title: 'La Purga de Ceniza',
    text: 'Hace quince años el Imperio arrasó Ishmer, acusada de esconder un poder prohibido. Pocos sobrevivieron.' },
  { id: 'kirasame', cat: 'Lugares', title: 'Kirasame',
    text: 'La provincia de la lluvia. Bosques de bambú, montañas con santuarios y aldeas ocultas donde se enseñan las Formas más antiguas. Nadie sale de noche sin farol.' },
  { id: 'hjaldmark', cat: 'Lugares', title: 'Hjaldmark',
    text: 'El Norte de fiordos y nieve. Lo gobiernan los Jarls, y sus guerras las pelean compañías mercenarias. Allí un siervo es una propiedad que se compra con grano.' },
  { id: 'compania-cuervo', cat: 'Facciones', title: 'La Compañía del Cuervo',
    text: 'Mercenarios al servicio del Jarl que mejor pague. Los manda Hrafn el Tuerto, que nunca pierde un asedio.',
    layers: [{ id: 'cuervo-plan', title: 'Lo que prepara Hrafn', text: 'Hrafn lleva veinte años preparando la caída de todos los Jarls.' }] },
  { id: 'aurelia', cat: 'Lugares', title: 'Aurelia',
    text: 'La capital del Imperio: torres doradas, la Academia de Inquisidores y el palacio del Emperador Eterno. Debajo, sin sol, están los Bajos.' },
  { id: 'los-bajos', cat: 'Lugares', title: 'Los Bajos',
    text: 'Barrios construidos bajo los cimientos de Aurelia. Viven allí los refugiados, los pobres y los que no quieren ser encontrados.' },
  { id: 'hermandad', cat: 'Facciones', title: 'La Hermandad de la Ceniza',
    text: 'Supervivientes de Ishmer que se esconden en los Bajos. El Imperio los llama terroristas.',
    layers: [{ id: 'hermandad-precio', title: 'Lo que pide a cambio', text: 'La Hermandad no ayuda gratis: recluta portadores de Vacío.' }] },
  { id: 'velas', cat: 'Lugares', title: 'Las Mil Velas',
    text: 'Archipiélago libre al sur. No hay rey: manda el Código de la Vela y cada capitán en su barco. El Imperio cobra impuestos a quien puede alcanzar.' },
  { id: 'codigo-vela', cat: 'Facciones', title: 'El Código de la Vela',
    text: 'Las leyes de los barcos libres: el botín se reparte, el capitán se vota y nadie abandona a un tripulante en el agua.' },
  { id: 'vael', cat: 'Lugares', title: 'La isla de Vael',
    text: 'Una isla entera dedicada al estudio. Su Academia forma a los mejores Trazadores y artífices del Imperio. Sus becas son pocas y caras de mantener.',
    layers: [{ id: 'vael-biblioteca', title: 'La biblioteca', text: 'Hay secciones de la biblioteca que no salen en ningún plano, y alumnos que entraron en ellas y no volvieron.' }] },
  { id: 'fracturas', cat: 'El poder', title: 'Las Fracturas',
    text: 'Lo que le pasa a quien rompe un Juramento: el Eco se cobra parte de su cuerpo o de su mente. Se dice que no tienen cura.' },
  { id: 'mirr', cat: 'Lugares', title: 'El Silencio de Mirr',
    text: 'Hace cien años una mañana blanca convirtió en piedra a todo un reino. Nadie entra. Bueno, casi nadie.',
    layers: [{ id: 'mirr-nombre', title: 'Lo que ocurrió', text: 'Alguien intentó pronunciar el Nombre del Anillo.' }] },
  { id: 'valdren', cat: 'Lugares', title: 'Valdren',
    text: 'La ciudad de los artífices de Mirr, cubierta de hiedra. Sus habitantes siguen en las calles, de piedra, haciendo lo que hacían aquella mañana.' },
  { id: 'tsuyuno', cat: 'Lugares', title: 'Tsuyuno',
    text: 'Aldea de cultivo de té en la ladera de una montaña. Unas cuarenta casas, un templo, el taller del alfarero y la linde del bosque de bambú. La ciudad más cercana, Amagiri, está a cuatro días.' },
];
export const codexById = (id: string) => CODEX.find(c => c.id === id);

/** Lo que cada origen sabe al empezar. Las capas (verdades) no se saben al empezar, salvo que tu vida dependa de ellas (el Hijo de la Ceniza sabe que existe el Vacío). */
export const START_CODEX: Record<OriginId, string[]> = {
  kirasame: ['anillo', 'niebla', 'tierras', 'estelita', 'huecos', 'ley-precio', 'aliento', 'rito', 'ecos', 'lazos', 'imperio', 'vigias', 'juegos', 'quiebra', 'purga', 'kirasame', 'tsuyuno'],
  hjaldmark: ['anillo', 'niebla', 'tierras', 'estelita', 'huecos', 'ley-precio', 'aliento', 'rito', 'imperio', 'juegos', 'quiebra', 'hjaldmark', 'compania-cuervo', 'aurelia'],
  ceniza: ['anillo', 'niebla', 'tierras', 'estelita', 'huecos', 'ley-precio', 'rito', 'rito-ocultos', 'imperio', 'juegos', 'quiebra', 'purga', 'aurelia', 'los-bajos', 'hermandad'],
  velas: ['anillo', 'niebla', 'tierras', 'estelita', 'huecos', 'ley-precio', 'rito', 'imperio', 'juegos', 'quiebra', 'velas', 'codigo-vela'],
  vael: ['anillo', 'niebla', 'tierras', 'estelita', 'huecos', 'ley-precio', 'aliento', 'rito', 'ecos', 'fracturas', 'imperio', 'juegos', 'quiebra', 'abandono', 'purga', 'aurelia', 'vael'],
  mirr: ['anillo', 'tierras', 'estelita', 'ley-precio', 'rito', 'quiebra', 'mirr', 'valdren'],
};

// ---------------- Bestiario ----------------
export interface Creature {
  id: string; name: string; kind: 'hueco' | 'bestia' | 'lazo';
  region: string; size: 'pequena' | 'mediana' | 'grande' | 'colosal';
  /** Lo que se aprende al estudiarla, por niveles (1 = vista, 2 = estudiada, 3 = comprendida). */
  lore: [string, string, string];
  tame?: 'vencerla' | 'ganartela' | 'entenderla' | 'nunca';
}
export const SIZE_NAME = { pequena: 'pequeña', mediana: 'mediana', grande: 'grande', colosal: 'colosal' } as const;
export const TAME_NAME = { vencerla: 'Vencerla', ganartela: 'Ganártela', entenderla: 'Entenderla', nunca: 'No se doma' } as const;

export const CREATURES: Creature[] = [
  { id: 'hueco-menor', name: 'Hueco menor', kind: 'hueco', region: 'kirasame', size: 'mediana',
    lore: ['Sombra con forma vagamente humana y una grieta de luz en el pecho. Rápido y silencioso.',
      'Caza en manada, de noche, y evita la luz directa de la estelita. Huye al amanecer.',
      'Vuelve a los mismos lugares. Como si buscara algo que perdió.'] },
  { id: 'zorro-lluvia', name: 'Zorro de lluvia', kind: 'lazo', region: 'kirasame', size: 'pequena', tame: 'ganartela',
    lore: ['Un zorro de pelaje gris azulado que no se moja nunca. Lo ves en los bosques de bambú cuando llueve.',
      'Rastrea cualquier olor bajo la lluvia. Desconfía de quien lo mira a los ojos.',
      'Acepta a quien lo cuida sin pedir nada a cambio. Su vínculo sensorial es de los más claros.'] },
  { id: 'lobo-ceniciento', name: 'Lobo ceniciento', kind: 'lazo', region: 'kirasame', size: 'mediana', tame: 'vencerla',
    lore: ['Lobos grises de las montañas, con ceniza en el lomo.', 'Muerden para derribar. Solo siguen al alfa.',
      'Si vences al alfa tú solo, la manada te reconoce; si muere, la manada se dispersa.'] },
  { id: 'cuervo-dos-voces', name: 'Cuervo de dos voces', kind: 'lazo', region: 'hjaldmark', size: 'pequena', tame: 'entenderla',
    lore: ['Un cuervo que habla con dos voces a la vez.', 'Imita cualquier voz que haya oído una vez.', 'Busca a alguien que le devuelva su tercera voz. Nadie sabe qué significa.'] },
  { id: 'ciervo-estelita', name: 'Ciervo de estelita', kind: 'lazo', region: 'vaskar', size: 'grande', tame: 'entenderla',
    lore: ['Un ciervo con la cornamenta brillante, en los claros donde cayó el Anillo.', 'Su luz revela Huecos y Ecos ocultos.', 'Solo se acerca a quien ha perdido algo que no puede recuperar.'] },
  { id: 'serpiente-niebla', name: 'Serpiente de niebla', kind: 'lazo', region: 'hjaldmark', size: 'grande', tame: 'vencerla',
    lore: ['Una serpiente enorme y pálida en los bordes de la Niebla.', 'Se vuelve invisible dentro de la niebla y constriñe.', 'Respeta solo a quien la vence sin huir de la niebla.'] },
  { id: 'cabra-fiordo', name: 'Cabra de los fiordos', kind: 'lazo', region: 'hjaldmark', size: 'mediana', tame: 'vencerla',
    lore: ['Una cabra enorme de cuernos en espiral que trepa paredes de hielo.', 'Embiste a cualquiera que se ponga por encima de ella en la ladera.', 'Sigue a quien aguanta su embestida sin caer.'] },
  { id: 'rata-farolera', name: 'Rata farolera', kind: 'lazo', region: 'aurelia', size: 'pequena', tame: 'ganartela',
    lore: ['Ratas de los Bajos con los ojos que brillan como estelita.', 'Conocen cada túnel y huyen del fuego antes de que nadie lo huela.', 'Se quedan con quien comparte su comida cuando no le sobra.'] },
  { id: 'raya-niebla', name: 'Raya de niebla', kind: 'lazo', region: 'velas', size: 'grande', tame: 'entenderla',
    lore: ['Una raya gigante que planea sobre el agua en los días de bruma.', 'Sigue corrientes que ningún mapa marca.', 'Solo se acerca a los barcos que entran en la Niebla, y a nadie más.'] },
  { id: 'buho-biblioteca', name: 'Búho de biblioteca', kind: 'lazo', region: 'vael', size: 'pequena', tame: 'entenderla',
    lore: ['Un búho pálido que anida en las estanterías más altas de Vael.', 'Ulula delante de los libros que alguien ha escondido.', 'Acepta a quien responde una pregunta que él mismo no sabe.'] },
  { id: 'lagarto-piedra', name: 'Lagarto de piedra', kind: 'lazo', region: 'mirr', size: 'pequena', tame: 'ganartela',
    lore: ['Un lagarto gris que se queda tan quieto que parece una estatua más.', 'Se alimenta de líquenes y nota la estelita bajo tierra.', 'Despertó al mismo tiempo que tú. No sabe estar solo.'] },
  { id: 'guardian-eclipse', name: 'El Guardián del Último Eclipse', kind: 'lazo', region: '?', size: 'colosal', tame: 'nunca',
    lore: ['Una leyenda: una bestia que nadie ha domado jamás.', 'Quien la llama sin Lazo la arrastra al combate, y ataca a todos.', 'Si alguien la vence en ese mismo combate, acepta al que la llamó.'] },
];
// Las bestias salvajes (data/beasts) también van al bestiario.
CREATURES.push(...BEASTS.map(b => ({ id: b.id, name: b.name, kind: 'bestia' as const, region: b.regions[0] ?? '?', size: b.size, lore: b.lore, tame: 'nunca' as const })));
export const creatureById = (id: string) => CREATURES.find(c => c.id === id);
export const START_BESTIARY: Record<OriginId, Record<string, number>> = {
  kirasame: { 'hueco-menor': 2, 'zorro-lluvia': 1, 'lobo-ceniciento': 1 },
  hjaldmark: { 'cuervo-dos-voces': 1, 'cabra-fiordo': 2, 'serpiente-niebla': 1 },
  ceniza: { 'rata-farolera': 2, 'hueco-menor': 1 },
  velas: { 'raya-niebla': 1 },
  vael: { 'hueco-menor': 1, 'buho-biblioteca': 1, 'guardian-eclipse': 1 },
  mirr: { 'lagarto-piedra': 1 },
};
