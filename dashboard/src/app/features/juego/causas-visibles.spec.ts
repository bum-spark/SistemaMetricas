import { Catalogo } from '../../core/api/tipos';
import { catalogoVisible, causaVisible, celdasVisibles, logroVisible, muertesVisibles } from './causas-visibles';

// Prueba la excepción S-73 con sus ids reales (es lo único que este archivo hace).
const CASA = 'la-casa-del-bosque';
const CATALOGO: Catalogo = {
  tiposEvento: [],
  niveles: [],
  logros: [],
  coleccionables: [],
  causasMuerte: [
    { causa: 'caida', nombre: 'Caída' },
    { causa: 'lava', nombre: 'Lava' },
    { causa: 'enemigo', nombre: 'Enemigo' },
    { causa: 'fuego', nombre: 'Fuego' },
  ],
};

describe('causas visibles (S-73)', () => {
  it('en La Casa del Bosque lava se llama Fuego, conserva su posición y fuego desaparece', () => {
    expect(catalogoVisible(CASA, CATALOGO).causasMuerte).toEqual([
      { causa: 'caida', nombre: 'Caída' },
      { causa: 'lava', nombre: 'Fuego' },
      { causa: 'enemigo', nombre: 'Enemigo' },
    ]);
  });

  it('en otro juego (o sin juego) el catálogo no cambia', () => {
    expect(catalogoVisible('otro-juego', CATALOGO)).toBe(CATALOGO);
    expect(catalogoVisible(null, CATALOGO)).toBe(CATALOGO);
    expect(causaVisible('otro-juego', 'fuego')).toBe('fuego');
  });

  it('causaVisible lleva fuego a lava y deja las demás igual', () => {
    expect(causaVisible(CASA, 'fuego')).toBe('lava');
    expect(causaVisible(CASA, 'lava')).toBe('lava');
    expect(causaVisible(CASA, 'caida')).toBe('caida');
  });

  it('suma las muertes de fuego a las de lava por nivel y recalcula muertes por jugador', () => {
    const datos = [
      { nivelId: 'n1', causa: 'lava', muertes: 6, jugadores: 3, muertesPorJugador: 2 },
      { nivelId: 'n1', causa: 'fuego', muertes: 4, jugadores: 1, muertesPorJugador: 4 },
      { nivelId: 'n2', causa: 'fuego', muertes: 2, jugadores: 2, muertesPorJugador: 1 },
      { nivelId: 'n1', causa: 'caida', muertes: 1, jugadores: 1, muertesPorJugador: 1 },
    ];
    expect(muertesVisibles(CASA, datos)).toEqual([
      { nivelId: 'n1', causa: 'lava', muertes: 10, jugadores: 4, muertesPorJugador: 2.5 },
      { nivelId: 'n2', causa: 'lava', muertes: 2, jugadores: 2, muertesPorJugador: 1 },
      { nivelId: 'n1', causa: 'caida', muertes: 1, jugadores: 1, muertesPorJugador: 1 },
    ]);
    expect(muertesVisibles('otro-juego', datos)).toBe(datos);
  });

  it('suma las celdas del mapa de calor de fuego a las de lava', () => {
    const celdas = [
      { x: 0, y: 0, causa: 'lava', muertes: 3 },
      { x: 0, y: 0, causa: 'fuego', muertes: 2 },
      { x: 1, y: 0, causa: 'fuego', muertes: 1 },
    ];
    expect(celdasVisibles(CASA, celdas)).toEqual([
      { x: 0, y: 0, causa: 'lava', muertes: 5 },
      { x: 1, y: 0, causa: 'lava', muertes: 1 },
    ]);
  });

  it('esconde tutorial_superado solo en La Casa del Bosque (S-74)', () => {
    const conLogros = { ...CATALOGO, logros: [{ logroId: 'tutorial_superado', nombre: 'Tutorial superado' }, { logroId: 'otro', nombre: 'Otro' }] };
    expect(catalogoVisible(CASA, conLogros).logros).toEqual([{ logroId: 'otro', nombre: 'Otro' }]);
    expect(catalogoVisible('otro-juego', conLogros)).toBe(conLogros);
    expect(logroVisible(CASA, 'tutorial_superado')).toBe(false);
    expect(logroVisible(CASA, 'otro')).toBe(true);
    expect(logroVisible('otro-juego', 'tutorial_superado')).toBe(true);
  });

  it('en casa_abandonada solo deja fantasma; los demás niveles igual (S-75)', () => {
    const datos = [
      { nivelId: 'casa_abandonada', causa: 'fantasma', muertes: 5, jugadores: 2, muertesPorJugador: 2.5 },
      { nivelId: 'casa_abandonada', causa: 'caida', muertes: 3, jugadores: 1, muertesPorJugador: 3 },
      { nivelId: 'casa_abandonada', causa: 'fuego', muertes: 1, jugadores: 1, muertesPorJugador: 1 },
      { nivelId: 'bosque', causa: 'caida', muertes: 2, jugadores: 1, muertesPorJugador: 2 },
    ];
    expect(muertesVisibles(CASA, datos)).toEqual([datos[0], datos[3]]);
    expect(muertesVisibles('otro-juego', datos)).toBe(datos);
  });
});
