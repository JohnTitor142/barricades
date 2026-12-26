// Le plan du bourg, en mètres. x vers la droite, z vers le bas du plan (le sud), y en hauteur ; x, z = un coin, X, Z = le coin opposé.
// Même format que hd2d-world-builder (licence MIT) : son vérificateur peut relire ce plan. `look` et `stations` sont à nous.
import type { Town } from '../ville.ts';

const STONE = '6d655b';
const pine = (x: number, z: number, y = 0, h = 9) => ({ name: 'Sapin', kind: 'tree' as const, x: x - 0.4, z: z - 0.4, X: x + 0.4, Z: z + 0.4, y, top: y + h });
const lamp = (x: number, z: number, y = 0) => ({ name: 'Lanterne', kind: 'box' as const, look: 'lanterne' as const, x: x - 0.2, z: z - 0.2, X: x + 0.2, Z: z + 0.2, y, top: y + 3.6 });
const post = (x: number, z: number, y = 0, h = 3.6) => ({ name: 'Poteau', kind: 'box' as const, x: x - 0.2, z: z - 0.2, X: x + 0.2, Z: z + 0.2, y, top: y + h, tint: '5a3d28' });

export const BOURG: Town = {
  version: 1,
  name: 'Bourg des chasseurs',
  player: { height: 2.44, radius: 0.4, step: 0.35 },
  floors: [
    { name: 'Rue du sud', x: -5, z: 14, X: 5, Z: 28, y: 0, tint: '786c5c' },
    { name: 'Grand-place', x: -20, z: -11, X: 20, Z: 14, y: 0, tint: '7d7160' },
    { name: 'Grand-place', x: -20, z: -17, X: -5, Z: -11, y: 0, tint: '7d7160' },
    { name: 'Grand-place', x: 5, z: -17, X: 20, Z: -11, y: 0, tint: '7d7160' },
    { name: 'Escalier de la guilde', type: 'stairs', axis: 'z', x: -5, z: -17, X: 5, Z: -11, y: 3, end: 0, tint: '8d8272' },
    { name: 'Terrasse de la guilde', x: -19, z: -36, X: 19, Z: -17, y: 3, tint: '746a5e' },
    { name: 'Jardin', x: -46, z: -10, X: -20, Z: 14, y: 0, tint: '56663f' },
    { name: 'Pont du jardin', type: 'ramp', axis: 'z', x: -34.5, z: -4, X: -31.5, Z: 0, y: 0, end: 1.2, tint: '7a5638' },
    { name: 'Pont du jardin', type: 'bridge', x: -34.5, z: 0, X: -31.5, Z: 5, y: 1.2, tint: '7a5638' },
    { name: 'Pont du jardin', type: 'ramp', axis: 'z', x: -34.5, z: 5, X: -31.5, Z: 9, y: 1.2, end: 0, tint: '7a5638' },
    { name: 'Montée du belvédère', type: 'stairs', axis: 'x', x: 20, z: -3, X: 28, Z: 3, y: 0, end: 4, tint: '8d8272' },
    { name: 'Belvédère', x: 28, z: -10, X: 42, Z: 10, y: 4, tint: '746a5e' },
  ],
  solids: [
    // La guilde : le comptoir dans l'axe de l'entrée, on le voit dès l'arrivée.
    { name: 'Guilde', kind: 'house', look: 'guilde', x: -8, z: -35.5, X: 8, Z: -29, y: 3, top: 15, facing: 'S', tint: '8a5a44' },
    { name: 'Comptoir', kind: 'box', look: 'comptoir', x: -4, z: -26.6, X: 4, Z: -25.6, y: 3, top: 4.3, tint: '7a5638' },
    post(-5, -25.4, 3), post(5, -25.4, 3),
    { name: 'Panneau des primes', kind: 'box', look: 'panneau', x: -15.5, z: -32, X: -11.5, Z: -31.6, y: 3, top: 6.6, tint: '5a3d28' },
    { name: 'Portail', kind: 'box', x: 10.4, z: -33, X: 12, Z: -31.4, y: 3, top: 10.4, tint: '6a6470' },
    { name: 'Portail', kind: 'box', x: 15, z: -33, X: 16.6, Z: -31.4, y: 3, top: 10.4, tint: '6a6470' },
    { name: 'Portail', kind: 'box', x: 10, z: -33.2, X: 17, Z: -31.2, y: 10.4, top: 12, tint: '6a6470' },
    { name: 'Voile du portail', kind: 'box', look: 'voile', x: 12, z: -32.4, X: 15, Z: -32, y: 3, top: 10.4 },
    // La forge : un atelier ouvert devant la maison.
    { name: 'Forge', kind: 'house', look: 'forge', x: -20, z: -14, X: -14.5, Z: -4, y: 0, top: 9, facing: 'E', tint: '6d655b' },
    post(-10.5, -13.6), post(-10.5, -4.4),
    { name: 'Foyer', kind: 'box', look: 'foyer', x: -14.5, z: -13, X: -12.4, Z: -10.4, y: 0, top: 1.3, tint: '4b4038' },
    { name: 'Enclume', kind: 'box', look: 'enclume', x: -12.6, z: -8.4, X: -11.4, Z: -7.6, y: 0, top: 1.1, tint: '4a4a55' },
    { name: 'Armurerie', kind: 'house', look: 'coffre', x: -20, z: 4, X: -13.5, Z: 13, y: 0, top: 9, facing: 'E', tint: '7c6a58' },
    { name: 'Coffre', kind: 'box', look: 'malle', x: -13.3, z: 9.6, X: -12, Z: 11.8, y: 0, top: 1.4, tint: '7a5638' },
    { name: 'Échoppe', kind: 'house', look: 'echoppe', x: 13.5, z: 4, X: 20, Z: 13, y: 0, top: 8.6, facing: 'W', tint: '5f7a72' },
    { name: 'Étal', kind: 'box', look: 'etal', x: 11.6, z: 5.6, X: 12.6, Z: 11.4, y: 0, top: 1.2, tint: '7a5638' },
    { name: 'Taverne', kind: 'house', look: 'taverne', x: 12.5, z: -15, X: 20, Z: -4, y: 0, top: 11, facing: 'W', tint: 'a5835a' },
    { name: 'Table', kind: 'box', x: 9, z: -13.6, X: 10.4, Z: -11.4, y: 0, top: 1.1, tint: '7a5638' },
    { name: 'Tonneau', kind: 'box', look: 'tonneau', x: 11.2, z: -5.4, X: 12.4, Z: -4.2, y: 0, top: 1.5, tint: '7a5638' },
    { name: 'Fontaine', kind: 'box', look: 'fontaine', outline: [[2.8, 1], [1.4, 3.4], [-1.4, 3.4], [-2.8, 1], [-1.4, -1.4], [1.4, -1.4]], y: 0, top: 0.9, tint: '9fa6ab' },
    { name: 'Étang', kind: 'water', outline: [[-28, 0], [-27, 3], [-29, 6.5], [-33, 7.5], [-37.5, 6.8], [-40, 3.5], [-38.5, -0.5], [-34, -2.4], [-30, -2]], y: 0, top: 0.1, tint: '4b8f9c' },
    { name: 'Tour de guet', kind: 'tower', look: 'tour', x: 35, z: -9.5, X: 41, Z: -3.5, y: 4, top: 24, facing: 'W', tint: '7a7480' },
    { name: 'Porte du bourg', kind: 'box', x: -5, z: 14.6, X: -3.6, Z: 16.4, y: 0, top: 7, tint: STONE },
    { name: 'Porte du bourg', kind: 'box', x: 3.6, z: 14.6, X: 5, Z: 16.4, y: 0, top: 7, tint: STONE },
    { name: 'Porte du bourg', kind: 'box', x: -5.4, z: 14.4, X: 5.4, Z: 16.6, y: 7, top: 8.8, tint: STONE },
    { name: 'Banc', kind: 'box', x: -26, z: -7, X: -23, Z: -6.2, y: 0, top: 0.7, tint: '7a5638' },
    { name: 'Banc', kind: 'box', x: 39.6, z: 2, X: 40.4, Z: 5, y: 4, top: 4.7, tint: '7a5638' },
    lamp(-6.5, 12.6), lamp(6.5, 12.6), lamp(-6.5, -10), lamp(6.5, -10), lamp(-8, -20, 3), lamp(8, -20, 3), lamp(-22, -3), lamp(29.5, 8.5, 4),
    pine(-44, -7), pine(-39, -8, 0, 11), pine(-43, 11, 0, 10), pine(-38, 12, 0, 8), pine(-44.5, 3), pine(-17, -34, 3, 8), pine(17.6, -20, 3, 7),
  ],
  // Le premier est le point d'arrivée.
  spots: [['Arrivée', 0, 25, 0]],
  stations: [
    { id: 'quetes', name: 'Comptoir de quête', at: [0, -24, 3], text: 'Choisir un monstre, réunir l’équipe et préparer la chasse.' },
    { id: 'portail', name: 'Portail', at: [13.5, -29.4, 3], text: 'Partir : toute l’équipe prête passe ici vers l’arène.' },
    { id: 'primes', name: 'Panneau des primes', at: [-13.5, -30, 3], text: 'Plus tard : objectifs et chasses spéciales.' },
    { id: 'forge', name: 'Forge', at: [-9.5, -8, 0], text: 'Fabriquer armes, armures et accessoires.' },
    { id: 'coffre', name: 'Armurerie et coffre', at: [-10.8, 8, 0], text: 'Changer d’équipement. Plus tard : ranger accessoires et objets.' },
    { id: 'echoppe', name: 'Échoppe', at: [10.2, 8.5, 0], text: 'Plus tard : potions, pièges et munitions.' },
    { id: 'taverne', name: 'Taverne', at: [10.6, -8.5, 0], text: 'Lieu de rencontre. Son utilité reste à décider.' },
  ],
};
