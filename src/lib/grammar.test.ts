import { describe, expect, it } from 'vitest'
import { adjectiveInfo, analyze, detectType, exampleQuery, explainGender, guessGender, nounInfo, pluralOf, syllables, verbInfo } from './grammar'

describe('pluralOf', () => {
  const cases: Record<string, string> = {
    casa: 'casas',
    coche: 'coches',
    libro: 'libros',
    taxi: 'taxis',
    tribu: 'tribus',
    café: 'cafés',
    sofá: 'sofás',
    mamá: 'mamás',
    menú: 'menús',
    esquí: 'esquís',
    rubí: 'rubíes',
    rey: 'reyes',
    ley: 'leyes',
    jersey: 'jerséis',
    luz: 'luces',
    lápiz: 'lápices',
    pez: 'peces',
    vez: 'veces',
    raíz: 'raíces',
    mes: 'meses',
    bus: 'buses',
    tos: 'toses',
    dios: 'dioses',
    autobús: 'autobuses',
    inglés: 'ingleses',
    país: 'países',
    lunes: 'lunes',
    crisis: 'crisis',
    paraguas: 'paraguas',
    cumpleaños: 'cumpleaños',
    virus: 'virus',
    hotel: 'hoteles',
    árbol: 'árboles',
    móvil: 'móviles',
    azúcar: 'azúcares',
    dólar: 'dólares',
    césped: 'céspedes',
    mujer: 'mujeres',
    flor: 'flores',
    ciudad: 'ciudades',
    pared: 'paredes',
    reloj: 'relojes',
    tren: 'trenes',
    pan: 'panes',
    canción: 'canciones',
    avión: 'aviones',
    razón: 'razones',
    corazón: 'corazones',
    jardín: 'jardines',
    alemán: 'alemanes',
    baúl: 'baúles',
    joven: 'jóvenes',
    examen: 'exámenes',
    imagen: 'imágenes',
    origen: 'orígenes',
    orden: 'órdenes',
    volumen: 'volúmenes',
    carácter: 'caracteres',
    régimen: 'regímenes',
    club: 'clubes',
    robot: 'robots',
    cómic: 'cómics',
    sándwich: 'sándwiches',
    'fin de semana': 'fines de semana',
    'tarjeta de crédito': 'tarjetas de crédito',
    'agua mineral': 'aguas minerales',
  }
  for (const [sg, pl] of Object.entries(cases)) it(`${sg} → ${pl}`, () => expect(pluralOf(sg).plural).toBe(pl))

  it('explains the rule', () => {
    expect(pluralOf('casa').why).toMatch(/vowel: add -s/)
    expect(pluralOf('canción').why).toMatch(/accent goes away/)
    expect(pluralOf('joven').why).toMatch(/written accent/)
    expect(pluralOf('lunes').why).toMatch(/same word/)
    expect(pluralOf('luz').why).toMatch(/-z becomes -c/)
  })
})

describe('syllables', () => {
  it('counts vowel groups (diphthongs are one, a-e-o pairs are two)', () => {
    expect(syllables('mes')).toBe(1)
    expect(syllables('dios')).toBe(1)
    expect(syllables('bueno')).toBe(2)
    expect(syllables('poeta')).toBe(3)
    expect(syllables('día')).toBe(2)
    expect(syllables('guitarra')).toBe(3)
    expect(syllables('queso')).toBe(2)
  })
})

describe('guessGender', () => {
  const sure: Record<string, 'm' | 'f' | 'mf'> = {
    lunes: 'm',
    septiembre: 'm',
    abril: 'm',
    casa: 'f',
    libro: 'm',
    canción: 'f',
    estación: 'f',
    ciudad: 'f',
    salud: 'f',
    costumbre: 'f',
    crisis: 'f',
    serie: 'f',
    viaje: 'm',
    color: 'm',
    corazón: 'm',
    jardín: 'm',
    café: 'm',
    día: 'm',
    mapa: 'm',
    problema: 'm',
    idioma: 'm',
    tema: 'm',
    sofá: 'm',
    mano: 'f',
    foto: 'f',
    moto: 'f',
    radio: 'f',
    calle: 'f',
    noche: 'f',
    leche: 'f',
    gente: 'f',
    clase: 'f',
    llave: 'f',
    coche: 'm',
    hombre: 'm',
    nombre: 'm',
    padre: 'm',
    madre: 'f',
    parque: 'm',
    puente: 'm',
    restaurante: 'm',
    flor: 'f',
    mujer: 'f',
    sal: 'f',
    piel: 'f',
    luz: 'f',
    voz: 'f',
    vez: 'f',
    lápiz: 'm',
    pez: 'm',
    arroz: 'm',
    avión: 'm',
    camión: 'm',
    razón: 'f',
    imagen: 'f',
    examen: 'm',
    análisis: 'm',
    tenis: 'm',
    agua: 'f',
    aula: 'f',
    estudiante: 'mf',
    artista: 'mf',
    turista: 'mf',
    periodista: 'mf',
    lista: 'f',
    revista: 'f',
    policía: 'mf',
    médico: 'm',
    profesor: 'm',
    vejez: 'f',
    ajedrez: 'm',
  }
  for (const [w, g] of Object.entries(sure)) {
    it(`${w}: ${g}`, () => expect(guessGender(w)).toMatchObject({ gender: g, sure: true }))
  }

  it('says when the ending can’t tell', () => {
    expect(guessGender('cumbre').gender).toBe('f') // -umbre rule
    expect(guessGender('estuche').gender).toBe('m') // listed
    expect(guessGender('tomate')).toMatchObject({ gender: 'm', sure: true })
    expect(guessGender('fraile').gender).toBeUndefined()
    expect(guessGender('fraile').sure).toBe(false)
    expect(guessGender('fraile').why).toMatch(/learn this one with its article/)
    expect(guessGender('papel')).toMatchObject({ gender: 'm', sure: false })
  })

  it('explains rules and exceptions', () => {
    expect(guessGender('casa').why).toMatch(/-a are feminine/)
    expect(guessGender('problema').why).toMatch(/Greek/)
    expect(guessGender('mano').why).toMatch(/exception/i)
    expect(guessGender('día').why).toMatch(/buenos días/)
    expect(guessGender('foto').why).toMatch(/fotografía/)
    expect(guessGender('agua').why).toMatch(/el agua, las aguas/)
    expect(guessGender('avión').why).toMatch(/exception.*-ión/i)
    expect(guessGender('estudiante').why).toMatch(/el estudiante \/ la estudiante/)
  })
})

describe('days and months', () => {
  it('explains why they are masculine', () => {
    expect(explainGender('lunes', 'm')).toMatch(/Days of the week/)
    expect(explainGender('julio', 'm')).toMatch(/Months are masculine/)
    expect(nounInfo({ spanish: 'lunes' }).plural?.def).toBe('los lunes')
  })
})

describe('detectType', () => {
  const cases: Record<string, string> = {
    escuchar: 'verb',
    vivir: 'verb',
    levantarse: 'verb',
    oír: 'verb',
    ir: 'verb',
    casa: 'noun',
    mar: 'noun',
    lugar: 'noun',
    mujer: 'noun',
    calle: 'noun',
    canción: 'noun',
    estudiante: 'noun',
    gafas: 'noun',
    bonito: 'adjective',
    bonita: 'adjective',
    alto: 'adjective',
    feliz: 'adjective',
    español: 'adjective',
    trabajador: 'adjective',
    cansado: 'adjective',
    maravilloso: 'adjective',
    joven: 'adjective',
    lunes: 'noun',
    amable: 'adjective',
    rápidamente: 'adverb',
    muy: 'adverb',
    siempre: 'adverb',
    mañana: 'adverb',
    con: 'other',
    nosotros: 'other',
    este: 'other',
    '¿Qué tal?': 'phrase',
    'por favor': 'phrase',
    'tener hambre': 'expression',
    'darse cuenta': 'expression',
    mercado: 'noun',
    helado: 'noun',
  }
  for (const [w, t] of Object.entries(cases)) it(`${w}: ${t}`, () => expect(detectType(w).type).toBe(t))

  it('is unsure about plain guesses', () => {
    expect(detectType('fraile').sure).toBe(false)
    expect(detectType('casa').sure).toBe(true)
    expect(detectType('escuchar').sure).toBe(true)
  })
})

describe('nounInfo', () => {
  it('la casa', () => {
    const n = nounInfo({ spanish: 'casa' })
    expect(n.gender).toBe('f')
    expect(n.singular).toEqual({ def: 'la casa', indef: 'una casa' })
    expect(n.plural).toMatchObject({ def: 'las casas', indef: 'unas casas' })
    expect(n.contraction).toBeUndefined()
  })

  it('el médico, with its feminine and al / del', () => {
    const n = nounInfo({ spanish: 'médico' })
    expect(n.singular.def).toBe('el médico')
    expect(n.feminine).toBe('médica')
    expect(n.plural?.def).toBe('los médicos')
    expect(n.contraction).toEqual({ al: 'al médico', del: 'del médico' })
  })

  it('el agua (feminine with el)', () => {
    const n = nounInfo({ spanish: 'agua' })
    expect(n.singular).toEqual({ def: 'el agua', indef: 'un agua' })
    expect(n.plural?.def).toBe('las aguas')
    expect(n.contraction).toBeUndefined()
  })

  it('the saved gender wins, and an exception is explained', () => {
    const n = nounInfo({ spanish: 'mano', gender: 'f' })
    expect(n.singular.def).toBe('la mano')
    expect(n.genderWhy).toMatch(/exception/i)
  })

  it('plural-only nouns and uncountable nouns', () => {
    expect(nounInfo({ spanish: 'gafas', gender: 'f', article: 'las' })).toMatchObject({
      pluralOnly: true,
      plural: { def: 'las gafas', indef: 'unas gafas' },
    })
    expect(nounInfo({ spanish: 'gente' }).uncountable).toBe(true)
    expect(nounInfo({ spanish: 'gente' }).plural).toBeUndefined()
  })

  it('el / la estudiante', () => {
    const n = nounInfo({ spanish: 'estudiante' })
    expect(n.singular).toEqual({ def: 'el / la estudiante', indef: 'un / una estudiante' })
    expect(n.plural?.def).toBe('los / las estudiantes')
  })

  it('uses a saved plural', () => {
    expect(nounInfo({ spanish: 'casa', gender: 'f', plural: 'las casitas' }).plural?.def).toBe('las casitas')
  })
})

describe('adjectiveInfo', () => {
  const cases: Record<string, [string, string, string, string]> = {
    alto: ['alto', 'alta', 'altos', 'altas'],
    grande: ['grande', 'grande', 'grandes', 'grandes'],
    feliz: ['feliz', 'feliz', 'felices', 'felices'],
    azul: ['azul', 'azul', 'azules', 'azules'],
    fácil: ['fácil', 'fácil', 'fáciles', 'fáciles'],
    joven: ['joven', 'joven', 'jóvenes', 'jóvenes'],
    español: ['español', 'española', 'españoles', 'españolas'],
    inglés: ['inglés', 'inglesa', 'ingleses', 'inglesas'],
    alemán: ['alemán', 'alemana', 'alemanes', 'alemanas'],
    trabajador: ['trabajador', 'trabajadora', 'trabajadores', 'trabajadoras'],
    mejor: ['mejor', 'mejor', 'mejores', 'mejores'],
    marrón: ['marrón', 'marrón', 'marrones', 'marrones'],
    optimista: ['optimista', 'optimista', 'optimistas', 'optimistas'],
    cortés: ['cortés', 'cortés', 'corteses', 'corteses'],
    gris: ['gris', 'gris', 'grises', 'grises'],
  }
  for (const [m, forms] of Object.entries(cases)) {
    it(m, () => {
      const a = adjectiveInfo(m)
      expect([a.ms, a.fs, a.mp, a.fp]).toEqual(forms)
    })
  }
  it('notes short forms', () => {
    expect(adjectiveInfo('bueno').short).toBe('buen')
    expect(adjectiveInfo('grande').short).toBe('gran')
  })
  it('uses a saved feminine', () => expect(adjectiveInfo('encantado', 'encantada').fp).toBe('encantadas'))
})

describe('verbInfo', () => {
  it('regular -ar', () => {
    const v = verbInfo('escuchar')!
    expect(v.regular).toBe(true)
    expect(v.label).toBe('Regular -ar verb')
    expect(v.why).toMatch(/like hablar/)
    expect(v.forms.every((f) => !f.odd)).toBe(true)
    expect(v.forms.map((f) => f.pre).join(' ')).toBe('escucho escuchas escucha escuchamos escucháis escuchan')
  })

  it('regular -ir', () => expect(verbInfo('vivir')).toMatchObject({ regular: true, label: 'Regular -ir verb' }))

  it('shoe verb: highlights the changed vowels', () => {
    const v = verbInfo('pensar')!
    expect(v.regular).toBe(false)
    expect(v.label).toBe('Irregular · shoe verb e → ie')
    expect(v.forms[0]).toEqual({ pronoun: undefined, pre: 'p', odd: 'ie', post: 'nso' })
    expect(v.forms[3].odd).toBe('')
  })

  it('-go and -zco', () => {
    expect(verbInfo('tener')!.label).toBe('Irregular in yo (-go)')
    expect(verbInfo('tener')!.forms[0]).toMatchObject({ pre: 'ten', odd: 'g', post: 'o' })
    expect(verbInfo('conocer')!.forms[0]).toMatchObject({ pre: 'cono', odd: 'z', post: 'co' })
  })

  it('fully irregular, spelling changes, accents, -uir', () => {
    expect(verbInfo('ser')!.label).toBe('Irregular · learn it by heart')
    expect(verbInfo('ser')!.forms[0]).toEqual({ pronoun: undefined, pre: '', odd: 'soy', post: '' })
    expect(verbInfo('jugar')!.forms[0]).toMatchObject({ pre: 'j', odd: 'ue', post: 'go' })
    expect(verbInfo('poder')!.forms[1]).toMatchObject({ pre: 'p', odd: 'ue', post: 'des' })
    expect(verbInfo('pedir')!.forms[0]).toMatchObject({ pre: 'p', odd: 'i', post: 'do' })
    expect(verbInfo('tener')!.forms[1]).toMatchObject({ pre: 't', odd: 'ie', post: 'nes' })
    expect(verbInfo('coger')).toMatchObject({ regular: true, label: 'Regular, with a spelling change' })
    expect(verbInfo('enviar')!.label).toBe('Written accent on the stem')
    expect(verbInfo('construir')!.label).toBe('Irregular · adds y')
    expect(verbInfo('adquirir')!.forms[0].odd).toBe('ie')
  })

  it('reflexive verbs keep their pronoun apart', () => {
    const v = verbInfo('levantarse')!
    expect(v.label).toBe('Regular -ar verb · reflexive')
    expect(v.forms[0]).toMatchObject({ pronoun: 'me', pre: 'levanto' })
    expect(verbInfo('acostarse')!.forms[0]).toMatchObject({ pronoun: 'me', pre: 'ac', odd: 'ue', post: 'sto' })
  })

  it('verb phrases conjugate the verb and keep the rest', () => {
    const v = verbInfo('tener hambre')!
    expect(v.rest).toBe('hambre')
    expect(v.forms[0]).toMatchObject({ pre: 'ten', odd: 'g', post: 'o' })
  })

  it('knows gustar-like verbs', () => {
    expect(verbInfo('gustar')!.gustar).toBe(true)
    expect(verbInfo('doler')!.gustar).toBe(true)
    expect(verbInfo('comer')!.gustar).toBe(false)
  })

  it('rejects non-verbs', () => expect(verbInfo('casa')).toBeUndefined())
})

describe('analyze', () => {
  it('adds notes for double-duty words and short adjectives', () => {
    expect(analyze({ spanish: 'mañana', type: 'adverb' }).notes.join(' ')).toMatch(/la mañana/)
    expect(analyze({ spanish: 'bueno', type: 'adjective' }).notes.join(' ')).toMatch(/buen/)
    expect(analyze({ spanish: 'gustar', type: 'verb' }).notes.join(' ')).toMatch(/me gusta/)
    expect(analyze({ spanish: 'rápidamente', type: 'adverb' }).notes.join(' ')).toMatch(/never change/)
    expect(analyze({ spanish: 'levantarse', type: 'verb' }).notes.join(' ')).toMatch(/yo me levanto/)
  })
  it('explains a saved feminine that follows the rule', () => {
    expect(adjectiveInfo('español', 'española').why).toMatch(/Nationalities/)
    expect(adjectiveInfo('simpático', 'simpática').why).toMatch(/-o for masculine/)
    expect(adjectiveInfo('azul', 'azul').why).toMatch(/same for masculine and feminine/)
  })
  it('determiners get their four forms', () => {
    expect(analyze({ spanish: 'este', type: 'other' }).adjective).toMatchObject({ ms: 'este', fs: 'esta', mp: 'estos', fp: 'estas' })
  })
})

describe('exampleQuery', () => {
  it('nouns: singular and plural (and the feminine of person nouns)', () => {
    expect(exampleQuery({ spanish: 'casa', type: 'noun' }).forms).toEqual(['casa', 'casas'])
    expect(exampleQuery({ spanish: 'médico', type: 'noun' }).forms).toEqual(['médico', 'médicos', 'médica', 'médicas'])
  })
  it('verbs: infinitive and present forms', () => {
    expect(exampleQuery({ spanish: 'tener', type: 'verb' }).forms).toEqual(['tener', 'tengo', 'tienes', 'tiene', 'tenemos', 'tenéis', 'tienen'])
    expect(exampleQuery({ spanish: 'levantarse', type: 'verb' }).forms).toContain('levanto')
    expect(exampleQuery({ spanish: 'tener hambre', type: 'expression' })).toMatchObject({ also: ['hambre'] })
  })
  it('phrases: every word', () => expect(exampleQuery({ spanish: '¿Qué tal?', type: 'phrase' })).toEqual({ forms: ['qué'], also: ['tal'] }))
  it('adjectives: all four forms', () => expect(exampleQuery({ spanish: 'alto', type: 'adjective' }).forms).toEqual(['alto', 'alta', 'altos', 'altas']))
})
