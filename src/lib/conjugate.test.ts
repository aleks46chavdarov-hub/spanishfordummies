import { describe, expect, it } from 'vitest'
import { checkForm, conjugate } from './conjugate'

const table: Record<string, string> = {
  hablar: 'hablo hablas habla hablamos habláis hablan',
  comer: 'como comes come comemos coméis comen',
  vivir: 'vivo vives vive vivimos vivís viven',
  estudiar: 'estudio estudias estudia estudiamos estudiáis estudian',
  presentar: 'presento presentas presenta presentamos presentáis presentan',
  pensar: 'pienso piensas piensa pensamos pensáis piensan',
  empezar: 'empiezo empiezas empieza empezamos empezáis empiezan',
  preferir: 'prefiero prefieres prefiere preferimos preferís prefieren',
  querer: 'quiero quieres quiere queremos queréis quieren',
  poder: 'puedo puedes puede podemos podéis pueden',
  dormir: 'duermo duermes duerme dormimos dormís duermen',
  encontrar: 'encuentro encuentras encuentra encontramos encontráis encuentran',
  devolver: 'devuelvo devuelves devuelve devolvemos devolvéis devuelven',
  pedir: 'pido pides pide pedimos pedís piden',
  repetir: 'repito repites repite repetimos repetís repiten',
  despedir: 'despido despides despide despedimos despedís despiden',
  seguir: 'sigo sigues sigue seguimos seguís siguen',
  conseguir: 'consigo consigues consigue conseguimos conseguís consiguen',
  elegir: 'elijo eliges elige elegimos elegís eligen',
  jugar: 'juego juegas juega jugamos jugáis juegan',
  conocer: 'conozco conoces conoce conocemos conocéis conocen',
  traducir: 'traduzco traduces traduce traducimos traducís traducen',
  conducir: 'conduzco conduces conduce conducimos conducís conducen',
  parecer: 'parezco pareces parece parecemos parecéis parecen',
  tener: 'tengo tienes tiene tenemos tenéis tienen',
  mantener: 'mantengo mantienes mantiene mantenemos mantenéis mantienen',
  venir: 'vengo vienes viene venimos venís vienen',
  decir: 'digo dices dice decimos decís dicen',
  hacer: 'hago haces hace hacemos hacéis hacen',
  poner: 'pongo pones pone ponemos ponéis ponen',
  proponer: 'propongo propones propone proponemos proponéis proponen',
  salir: 'salgo sales sale salimos salís salen',
  traer: 'traigo traes trae traemos traéis traen',
  ser: 'soy eres es somos sois son',
  estar: 'estoy estás está estamos estáis están',
  ir: 'voy vas va vamos vais van',
  dar: 'doy das da damos dais dan',
  ver: 'veo ves ve vemos veis ven',
  saber: 'sé sabes sabe sabemos sabéis saben',
  oír: 'oigo oyes oye oímos oís oyen',
  coger: 'cojo coges coge cogemos cogéis cogen',
  vencer: 'venzo vences vence vencemos vencéis vencen',
  distinguir: 'distingo distingues distingue distinguimos distinguís distinguen',
  construir: 'construyo construyes construye construimos construís construyen',
  enviar: 'envío envías envía enviamos enviáis envían',
  continuar: 'continúo continúas continúa continuamos continuáis continúan',
  reunir: 'reúno reúnes reúne reunimos reunís reúnen',
  prohibir: 'prohíbo prohíbes prohíbe prohibimos prohibís prohíben',
  vestir: 'visto vistes viste vestimos vestís visten',
}

describe('conjugate (present, Spain)', () => {
  for (const [verb, forms] of Object.entries(table)) {
    it(verb, () => expect(conjugate(verb)?.forms.join(' ')).toBe(forms))
  }

  it('reflexive verbs get their pronouns', () => {
    expect(conjugate('levantarse')?.forms).toEqual(['me levanto', 'te levantas', 'se levanta', 'nos levantamos', 'os levantáis', 'se levantan'])
    expect(conjugate('acostarse')?.forms[0]).toBe('me acuesto')
    expect(conjugate('vestirse')?.forms[4]).toBe('os vestís')
    expect(conjugate('llamarse')?.reflexive).toBe(true)
  })

  it('groups verbs for practice', () => {
    expect(conjugate('hablar')?.group).toBe('regular')
    expect(conjugate('pensar')).toMatchObject({ group: 'stem', stem: 'e-ie' })
    expect(conjugate('jugar')).toMatchObject({ group: 'stem', stem: 'u-ue' })
    expect(conjugate('conocer')?.group).toBe('zco')
    expect(conjugate('tener')?.group).toBe('go')
    expect(conjugate('ser')?.group).toBe('irregular')
  })

  it('rejects things that are not infinitives', () => {
    expect(conjugate('casa')).toBeUndefined()
    expect(conjugate('llamarse la atención')).toBeUndefined()
  })
})

describe('conjugate edge cases', () => {
  it('irse', () => expect(conjugate('irse')?.forms[0]).toBe('me voy'))
})

describe('checkForm', () => {
  it('grades a typed form', () => {
    expect(checkForm('vivimos', 'vivimos')).toBe('correct')
    expect(checkForm(' Vivís ', 'vivís')).toBe('correct')
    expect(checkForm('vivis', 'vivís')).toBe('accent')
    expect(checkForm('levanto', 'me levanto')).toBe('pronoun')
    expect(checkForm('vivo', 'vives')).toBe('wrong')
  })

  it('explains shoe verbs with their own forms', () => {
    expect(conjugate('volver')!.rule).toBe('Shoe verb o → ue: vuelvo, vuelves…, but nosotros/vosotros keep o: volvemos, volvéis.')
    expect(conjugate('jugar')!.rule).toBe('Shoe verb u → ue: juego, juegas…, but nosotros/vosotros keep u: jugamos, jugáis.')
    expect(conjugate('acostarse')!.rule).toContain('acuesto, acuestas…')
    expect(conjugate('acostarse')!.rule).toContain('Reflexive')
    expect(conjugate('seguir')!.rule).toBe('Shoe verb e → i: sigo, sigues…, but nosotros/vosotros keep e: seguimos, seguís. Spelling: gu → g before o (sigo).')
  })
})
