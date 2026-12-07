import { Catalogo, CeldaMapaCalor, MuertesNivelCausa } from '../../core/api/tipos';

// EXCEPCIÓN al principio 3 de DISENO_DASHBOARD.md ("nada fijo en el frontend"), por pedido del
// equipo: en el dashboard, una causa del catálogo se muestra con otro nombre y absorbe a otras
// causas (S-73), algunos logros quitados del juego se esconden (S-74) y en algunos niveles solo
// se muestran ciertas causas en la gráfica y la tabla de Muertes (S-75). Solo cambia lo que se VE: la API y la base siguen guardando los ids originales.
// Este es el ÚNICO lugar con ids de catálogo escritos en el código Angular.
interface AliasCausa {
  slug: string; // juego al que aplica
  causa: string; // causa que se muestra (conserva su posición y su color)
  nombre: string; // nombre visible
  absorbe: string[]; // causas que se suman a ella y dejan de mostrarse por separado
}

export const ALIAS_CAUSAS: readonly AliasCausa[] = [
  // La Casa del Bosque: "lava" se muestra como "Fuego" y suma las muertes de "fuego".
  { slug: 'la-casa-del-bosque', causa: 'lava', nombre: 'Fuego', absorbe: ['fuego'] },
];

// Logros que el dashboard no muestra (S-74): se quitaron del juego, pero la base de ese juego
// todavía puede tenerlos en su catálogo o en datos viejos.
export const LOGROS_OCULTOS: readonly { slug: string; logroId: string }[] = [
  { slug: 'la-casa-del-bosque', logroId: 'tutorial_superado' },
];

export function logroVisible(slug: string | null, logroId: string): boolean {
  return !LOGROS_OCULTOS.some((o) => o.slug === slug && o.logroId === logroId);
}

// Niveles donde la gráfica y la tabla de Muertes solo muestran ciertas causas (S-75). El mapa de
// calor no se toca.
export const CAUSAS_SOLO_EN_NIVEL: readonly { slug: string; nivelId: string; causas: string[] }[] = [
  { slug: 'la-casa-del-bosque', nivelId: 'casa_abandonada', causas: ['fantasma'] },
];

function causaEnNivel(slug: string | null, nivelId: string, causa: string): boolean {
  const regla = CAUSAS_SOLO_EN_NIVEL.find((r) => r.slug === slug && r.nivelId === nivelId);
  return !regla || regla.causas.includes(causa);
}

function aliasDe(slug: string | null): readonly AliasCausa[] {
  return slug ? ALIAS_CAUSAS.filter((a) => a.slug === slug) : [];
}

// Causa con la que se muestra un id de la API (la propia si no hay alias).
export function causaVisible(slug: string | null, causa: string): string {
  return aliasDe(slug).find((a) => a.absorbe.includes(causa))?.causa ?? causa;
}

// Catálogo tal como lo ve el dashboard: renombra las causas con alias y quita las absorbidas.
// Las demás causas conservan su posición (y su color).
export function catalogoVisible(slug: string | null, catalogo: Catalogo): Catalogo {
  const alias = aliasDe(slug);
  const hayOcultos = catalogo.logros.some((l) => !logroVisible(slug, l.logroId));
  if (alias.length === 0 && !hayOcultos) {
    return catalogo;
  }
  const absorbidas = new Set(alias.flatMap((a) => a.absorbe));
  return {
    ...catalogo,
    logros: hayOcultos ? catalogo.logros.filter((l) => logroVisible(slug, l.logroId)) : catalogo.logros,
    causasMuerte: catalogo.causasMuerte
      .filter((c) => !absorbidas.has(c.causa))
      .map((c) => {
        const a = alias.find((x) => x.causa === c.causa);
        return a ? { ...c, nombre: a.nombre } : c;
      }),
  };
}

// /muertes con las causas absorbidas sumadas a la visible (por nivel) y sin las causas que un
// nivel esconde (S-75). Los jugadores se suman: si alguien murió por las dos causas en el mismo
// nivel cuenta dos veces (aproximación).
export function muertesVisibles(slug: string | null, datos: MuertesNivelCausa[]): MuertesNivelCausa[] {
  const unidas = unirMuertes(slug, datos);
  const filtradas = unidas.filter((d) => causaEnNivel(slug, d.nivelId, d.causa));
  return filtradas.length === unidas.length ? unidas : filtradas;
}

function unirMuertes(slug: string | null, datos: MuertesNivelCausa[]): MuertesNivelCausa[] {
  if (aliasDe(slug).length === 0) {
    return datos;
  }
  const unidas = new Map<string, MuertesNivelCausa>();
  for (const d of datos) {
    const causa = causaVisible(slug, d.causa);
    const clave = `${d.nivelId}|${causa}`;
    const previa = unidas.get(clave);
    if (!previa) {
      unidas.set(clave, { ...d, causa });
      continue;
    }
    const muertes = previa.muertes + d.muertes;
    const jugadores = previa.jugadores + d.jugadores;
    unidas.set(clave, { ...previa, muertes, jugadores, muertesPorJugador: jugadores > 0 ? Math.round((muertes / jugadores) * 100) / 100 : 0 });
  }
  return [...unidas.values()];
}

// Celdas del mapa de calor con las causas absorbidas sumadas a la visible (por celda).
export function celdasVisibles(slug: string | null, celdas: CeldaMapaCalor[]): CeldaMapaCalor[] {
  if (aliasDe(slug).length === 0) {
    return celdas;
  }
  const unidas = new Map<string, CeldaMapaCalor>();
  for (const c of celdas) {
    const causa = causaVisible(slug, c.causa);
    const clave = `${c.x}|${c.y}|${causa}`;
    const previa = unidas.get(clave);
    unidas.set(clave, previa ? { ...previa, muertes: previa.muertes + c.muertes } : { ...c, causa });
  }
  return [...unidas.values()];
}
