import type { Item, Recipe } from './types';

// Precios en COBRES (100 cobres = 1 plata; 100 platas = 1 oro; 100 oros = 1 platino).
export const ITEMS: Item[] = [
  // Armas
  { id: 'daga', name: 'Daga', kind: 'arma', price: 200, weight: 0.5, description: 'Ligera y fácil de ocultar.', weapon: { damage: '1d4', type: 'perforante', ability: 'FIN', range: 'cuerpo' } },
  { id: 'espada-corta', name: 'Espada corta', kind: 'arma', price: 1000, weight: 1, description: 'Hoja versátil.', weapon: { damage: '1d6', type: 'perforante', ability: 'FIN', range: 'cuerpo' } },
  { id: 'espada-larga', name: 'Espada larga', kind: 'arma', price: 1500, weight: 1.5, description: 'Arma de caballero.', weapon: { damage: '1d8', type: 'cortante', ability: 'FUE', range: 'cuerpo' } },
  { id: 'sable', name: 'Sable de oficial', kind: 'arma', price: 2500, weight: 1.2, description: 'Sable con el sello real limado.', weapon: { damage: '1d8', type: 'cortante', ability: 'FIN', range: 'cuerpo' }, tags: ['prueba'] },
  { id: 'hacha-guerra', name: 'Hacha de guerra', kind: 'arma', price: 2000, weight: 3, description: 'Forjada en Kar-Dum.', weapon: { damage: '1d12', type: 'cortante', ability: 'FUE', range: 'cuerpo', twoHanded: true }, tags: ['metal'] },
  { id: 'maza', name: 'Maza', kind: 'arma', price: 500, weight: 2, description: 'Eficaz contra huesos y armaduras.', weapon: { damage: '1d6', type: 'contundente', ability: 'FUE', range: 'cuerpo' }, tags: ['metal'] },
  { id: 'baculo', name: 'Bastón de roble', kind: 'arma', price: 20, weight: 2, description: 'Apoyo y arma.', weapon: { damage: '1d6', type: 'contundente', ability: 'FUE', range: 'cuerpo' } },
  { id: 'arco-corto', name: 'Arco corto', kind: 'arma', price: 2500, weight: 1, description: 'Arco de cazador.', weapon: { damage: '1d6', type: 'perforante', ability: 'DES', range: 'larga', twoHanded: true } },
  { id: 'arco-largo', name: 'Arco largo élfico', kind: 'arma', price: 5000, weight: 1, description: 'Tejido con fibra de Silvaran.', weapon: { damage: '1d8', type: 'perforante', ability: 'DES', range: 'larga', twoHanded: true } },
  { id: 'hoz-ritual', name: 'Hoz ritual', kind: 'arma', price: 800, weight: 1, description: 'Usada en ritos de Morrath.', weapon: { damage: '1d6', type: 'cortante', ability: 'FIN', range: 'cuerpo' } },
  // Armaduras
  { id: 'ropa-acolchada', name: 'Armadura acolchada', kind: 'armadura', price: 500, weight: 4, description: 'Capas de tela gruesa.', armor: { def: 1 } },
  { id: 'cuero', name: 'Armadura de cuero', kind: 'armadura', price: 1000, weight: 5, description: 'Cuero endurecido.', armor: { def: 1 } },
  { id: 'cuero-tachonado', name: 'Cuero tachonado', kind: 'armadura', price: 4500, weight: 6, description: 'Remaches de acero.', armor: { def: 2 } },
  { id: 'cota-malla', name: 'Cota de malla', kind: 'armadura', price: 7500, weight: 20, description: 'Anillos entrelazados.', armor: { def: 6, maxDex: 0, stealthPenalty: true }, tags: ['metal'] },
  { id: 'cota-escamas', name: 'Cota de escamas', kind: 'armadura', price: 5000, weight: 20, description: 'Escamas de acero.', armor: { def: 4, maxDex: 2, stealthPenalty: true }, tags: ['metal'] },
  { id: 'escudo', name: 'Escudo de madera y hierro', kind: 'escudo', price: 1000, weight: 3, description: '+2 a la defensa.', shield: { def: 2 } },
  // Consumibles
  { id: 'pocion-curacion', name: 'Poción de curación', kind: 'consumible', price: 5000, weight: 0.2, description: 'Cura 2d4+2.', use: { heal: '2d4+2' } },
  { id: 'pocion-mana', name: 'Tónico de maná', kind: 'consumible', price: 6000, weight: 0.2, description: 'Recupera 8 de maná.', use: { mana: 8 } },
  { id: 'antidoto', name: 'Antídoto', kind: 'consumible', price: 2500, weight: 0.1, description: 'Elimina el veneno.', use: { cure: ['envenenado'] } },
  { id: 'racion', name: 'Ración de viaje', kind: 'consumible', price: 50, weight: 1, description: 'Pan, queso y carne seca. Necesaria para viajar.', use: { stamina: 2 } },
  { id: 'vendas', name: 'Vendas', kind: 'consumible', price: 100, weight: 0.1, description: 'Detiene el sangrado y cura 1d4.', use: { heal: '1d4', cure: ['sangrando'] } },
  { id: 'agua-bendita', name: 'Agua bendita', kind: 'consumible', price: 2500, weight: 0.5, description: 'Bendice durante 3 turnos.', use: { grant: 'bendecido', turns: 3 } },
  // Materiales
  { id: 'hierba-plata', name: 'Hierba de plata', kind: 'material', price: 150, weight: 0.1, description: 'Crece en Silvaran; base de pociones.', tags: ['hierba'] },
  { id: 'raiz-amarga', name: 'Raíz amarga', kind: 'material', price: 80, weight: 0.1, description: 'Antídoto básico.', tags: ['hierba'] },
  { id: 'piel', name: 'Piel', kind: 'material', price: 120, weight: 1, description: 'Piel curtible.' },
  { id: 'glandula-veneno', name: 'Glándula de veneno', kind: 'material', price: 400, weight: 0.2, description: 'Componente alquímico.' },
  { id: 'lingote-hierro', name: 'Lingote de hierro', kind: 'material', price: 300, weight: 1, description: 'Hierro de Kar-Dum.', tags: ['metal'] },
  { id: 'cristal-eco', name: 'Cristal de eco', kind: 'material', price: 3000, weight: 0.2, description: 'Fragmento Vhal que vibra débilmente.', tags: ['vhal'] },
  { id: 'frasco', name: 'Frasco vacío', kind: 'material', price: 20, weight: 0.1, description: 'Vidrio liriano.' },
  // Herramientas
  { id: 'ganzuas', name: 'Herramientas de ladrón', kind: 'herramienta', price: 2500, weight: 0.5, description: 'Ventaja para abrir cerraduras.' },
  { id: 'kit-herborista', name: 'Kit de herborista', kind: 'herramienta', price: 500, weight: 1.5, description: 'Necesario para preparar pociones.' },
  { id: 'simbolo-sagrado', name: 'Símbolo sagrado', kind: 'herramienta', price: 500, weight: 0.5, description: 'Foco divino.' },
  { id: 'grimorio', name: 'Grimorio', kind: 'herramienta', price: 5000, weight: 1.5, description: 'Tus hechizos anotados.' },
  { id: 'cuerda', name: 'Cuerda de cáñamo (15 m)', kind: 'herramienta', price: 100, weight: 5, description: 'Siempre útil.' },
  { id: 'antorcha', name: 'Antorcha', kind: 'herramienta', price: 1, weight: 0.5, description: 'Luz durante una hora.' },
  // Tesoros y claves
  { id: 'anillo-sello', name: 'Anillo con sello', kind: 'tesoro', price: 2000, weight: 0, description: 'Sello de una casa menor de Valdoria.' },
  { id: 'llave-almacen', name: 'Llave de almacén', kind: 'clave', price: 0, weight: 0, description: 'Lleva grabado el emblema de la Liga Mercantil.' },
  { id: 'runa-paso', name: 'Runa de paso de Kar-Dum', kind: 'clave', price: 0, weight: 0.2, description: 'Detiene a los guardianes rúnicos.' },
  { id: 'semilla-madre', name: 'Semilla del Árbol Madre', kind: 'clave', price: 0, weight: 0.1, description: 'Late como un corazón. Robada de Silvaran.' },
  { id: 'carta-moss', name: 'Carta cifrada', kind: 'clave', price: 0, weight: 0, description: 'Lacre imperial. Destinatario: "el jardinero".' },
];

export const RECIPES: Recipe[] = [
  { id: 'r-pocion', name: 'Poción de curación', output: 'pocion-curacion', qty: 1, inputs: [{ itemId: 'hierba-plata', qty: 2 }, { itemId: 'frasco', qty: 1 }], skill: 'medicina', dc: 13, station: 'kit-herborista' },
  { id: 'r-antidoto', name: 'Antídoto', output: 'antidoto', qty: 1, inputs: [{ itemId: 'raiz-amarga', qty: 2 }, { itemId: 'frasco', qty: 1 }], skill: 'naturaleza', dc: 10, station: 'kit-herborista' },
  { id: 'r-vendas', name: 'Vendas', output: 'vendas', qty: 2, inputs: [{ itemId: 'piel', qty: 1 }], skill: 'supervivencia', dc: 8 },
  { id: 'r-cuero', name: 'Armadura de cuero', output: 'cuero', qty: 1, inputs: [{ itemId: 'piel', qty: 4 }], skill: 'supervivencia', dc: 13 },
];

export const itemById = (id: string) => ITEMS.find(i => i.id === id);
