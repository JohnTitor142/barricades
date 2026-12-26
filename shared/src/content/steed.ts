// La monture : elle accourt quand on l'appelle, on saute en selle, on file. Invincible ; son cavalier, lui, reste vulnérable.
export const STEED = {
  from: 16, // m : elle surgit d'aussi loin, derrière lui
  comeMs: 1500, // le temps d'arriver : à prévoir, ce n'est pas une esquive
  aside: 1.3, // m : elle s'arrête à côté de lui
  reach: 3.5, // m : d'aussi près, il peut monter
  mountMs: 350, // en selle ; on peut encore l'interrompre d'une roulade
  waitMs: 8000, // elle l'attend, puis s'en va
  strayed: 14, // m : trop loin d'elle, elle s'en va aussi
  leaveMs: 900,
  trot: 10, // m/s ; à pied : 6,5, et 9 en sprint
  gallop: 15,
  start: 45, // m/s² : elle bondit, c'est un sauvetage…
  brake: 30, // …et s'arrête sur quelques mètres
  turn: [14, 3.4], // rad/s : à l'arrêt, au galop
} as const;
