/**
 * Small hand-made word lists for the word details (grammar.ts). Rules cover most words;
 * these lists hold the common exceptions and words whose ending says nothing (la calle, el coche).
 * Spain Spanish, A1–B1 vocabulary. All lower case, accents kept.
 */

const set = (s: string) => new Set(s.trim().split(/\s+/))

/** Feminine nouns the endings get wrong or can't tell: -e, consonants, -o, short forms. */
export const FEMININE = set(`
  calle noche tarde leche carne gente llave clase nube fuente frase parte muerte suerte sangre torre nieve fiebre
  base nave frente mente serpiente especie superficie serie catástrofe gripe pirámide tilde corriente madre fe
  sede hélice higiene ingle estirpe elipse cohorte plebe urbe ubre intemperie barbarie índole carie lente
  cárcel miel piel sal señal catedral capital moral postal vocal col diagonal sucursal credencial
  red pared sed merced vid ley grey
  luz voz vez paz nariz cruz raíz perdiz codorniz lombriz actriz emperatriz cicatriz matriz directriz tez nuez hoz coz faz
  sien imagen virgen razón sazón sinrazón crin sartén
  flor labor coliflor mujer sor
  tos res mies crisis tesis dosis síntesis hipótesis diócesis metamorfosis psicosis neurosis prótesis sinopsis trombosis
  mano foto moto radio libido dinamo seo tribu
  bici tele peli uni web app
  lista vista pista revista entrevista conquista autopista arista
`)

/** Masculine nouns the endings get wrong or can't tell: -a, -e, -ión, -sis, -z, -d. */
export const MASCULINE = set(`
  día mapa sofá planeta cometa tranvía papá idioma problema tema sistema programa clima drama poema diploma esquema
  dilema enigma síntoma telegrama crucigrama panorama pijama fantasma aroma karma lema emblema estigma dogma carisma
  prisma trauma plasma magma puma teorema axioma diagrama holograma anagrama pentagrama organigrama fonema morfema
  coche café té hombre nombre padre viaje traje parque puente diente accidente aceite aire arte baile billete bosque
  cable cine deporte detalle diamante elefante equipaje garaje golpe guante informe juguete límite mensaje mueble
  norte paisaje paquete pasaje peine personaje pie postre restaurante sobre tomate transporte valle vinagre volante
  yate ambiente alambre bigote bloque borde cacahuete chiste chocolate cohete combate continente debate desastre
  desfile dulce eje enchufe envase escaparate estante filete fraude monte parche perfume poste rescate tanque trámite
  vientre aguacate alcalde ataque avance balance banquete broche cofre cheque coste empate enlace estanque estuche
  gabinete jaque lince mate oleaje peaje pliegue relieve remate sastre semestre trimestre ultraje vendaje cole finde
  cumple suéter ordenador este oeste
  lunes martes miércoles jueves viernes sábado domingo
  enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre
  avión camión gorrión sarampión aluvión centurión guion guión bastión
  análisis paréntesis énfasis oasis éxtasis apocalipsis chasis iris cutis tenis brindis
  lápiz pez arroz maíz disfraz ajedrez barniz cáliz tapiz antifaz avestruz capataz regaliz matiz desliz altavoz
  césped ataúd alud laúd abad récord
  examen origen margen volumen resumen crimen abdomen germen polen certamen dictamen régimen espécimen
`)

/** The same word for a man or a woman: el / la estudiante. (-ista person nouns follow a rule.) */
export const COMMON_GENDER = set(`
  estudiante cantante paciente agente gerente representante asistente ayudante cónyuge intérprete bebé rehén mártir
  joven adolescente habitante amante participante comerciante dibujante emigrante inmigrante manifestante
  principiante residente superviviente tripulante votante conferenciante
  colega compatriota atleta astronauta policía guía espía testigo modelo piloto homicida suicida pediatra psiquiatra
  terapeuta poeta soprano miembro portavoz guardia centinela recluta camarada demócrata burócrata pirata hipócrita
  idiota patriota profe huésped
`)

/** Person nouns and their feminine (the word's own feminine form, not a different word). */
export const FEMININE_OF: Record<string, string> = Object.fromEntries(
  `
  amigo:amiga hijo:hija hermano:hermana niño:niña chico:chica abuelo:abuela tío:tía primo:prima novio:novia
  vecino:vecina compañero:compañera camarero:camarera enfermero:enfermera abogado:abogada cocinero:cocinera
  secretario:secretaria maestro:maestra alumno:alumna ingeniero:ingeniera arquitecto:arquitecta peluquero:peluquera
  funcionario:funcionaria empleado:empleada médico:médica cartero:cartera panadero:panadera carnicero:carnicera
  farmacéutico:farmacéutica informático:informática psicólogo:psicóloga veterinario:veterinaria bombero:bombera
  dueño:dueña esposo:esposa sobrino:sobrina nieto:nieta cuñado:cuñada suegro:suegra
  jefe:jefa dependiente:dependienta cliente:clienta presidente:presidenta
  profesor:profesora doctor:doctora director:directora escritor:escritora pintor:pintora señor:señora
  trabajador:trabajadora vendedor:vendedora conductor:conductora investigador:investigadora jugador:jugadora
  entrenador:entrenadora diseñador:diseñadora traductor:traductora lector:lectora autor:autora
  agricultor:agricultora programador:programadora ganador:ganadora nadador:nadadora corredor:corredora
  comprador:compradora presentador:presentadora locutor:locutora embajador:embajadora inventor:inventora
  actor:actriz emperador:emperatriz rey:reina príncipe:princesa alcalde:alcaldesa duque:duquesa héroe:heroína
  español:española inglés:inglesa francés:francesa alemán:alemana italiano:italiana portugués:portuguesa
  búlgaro:búlgara ruso:rusa chino:china japonés:japonesa americano:americana griego:griega rumano:rumana
  gato:gata perro:perra
  `
    .trim()
    .split(/\s+/)
    .map((p) => p.split(':')),
)

/** Usually plural: los padres (parents), las gafas. */
export const PLURAL_ONLY = set(`gafas tijeras vacaciones deberes afueras víveres alicates prismáticos esposas pinzas`)

/** Rarely used in the plural. */
export const UNCOUNTABLE = set(`gente salud sed hambre dinero caos norte sur este oeste tráfico`)

/** Plurals the rules don't produce. */
export const IRREGULAR_PLURAL: Record<string, string> = {
  carácter: 'caracteres',
  régimen: 'regímenes',
  espécimen: 'especímenes',
  club: 'clubes',
  récord: 'récords',
  jersey: 'jerséis',
  espray: 'espráis',
  rubí: 'rubíes',
  jabalí: 'jabalíes',
  colibrí: 'colibríes',
  bambú: 'bambúes',
  tabú: 'tabúes',
  álbum: 'álbumes',
  sándwich: 'sándwiches',
  marroquí: 'marroquíes',
  iraní: 'iraníes',
  israelí: 'israelíes',
  hindú: 'hindúes',
}

/** Nouns that look like verbs (-ar, -er, -ir) or adjectives. Without an article they are still nouns. */
export const NOUNS = set(`
  mar lugar bar hogar collar altar azúcar dólar pilar mujer placer taller alquiler cáncer líder póster carácter cráter
  chófer máster súper militar
  mercado pescado helado vestido sonido partido apellido marido ruido sentido cuidado estado lado prado soldado abogado
  resultado recado puñado empleado invitado diputado cuñado
  oso esposo reposo mueble cable roble establo archivo motivo objetivo olivo
  animal hospital canal metal festival periódico médico informático músico químico técnico mecánico
  amigo enemigo vecino compañero
`)

/** Common adjectives (masculine singular), so they aren't taken for nouns. */
export const ADJECTIVES = set(`
  alto bajo grande pequeño gordo delgado guapo feo bonito joven viejo nuevo antiguo moderno largo corto ancho estrecho
  bueno malo mejor peor mayor menor fácil difícil caro barato rico pobre limpio sucio lleno vacío abierto cerrado
  rápido lento fuerte débil duro blando caliente frío fresco templado seco mojado claro oscuro alegre triste contento
  feliz cansado aburrido ocupado enfadado enfermo sano preocupado nervioso tranquilo divertido interesante simpático
  antipático amable inteligente listo tonto serio gracioso trabajador vago perezoso tímido abierto generoso educado
  maleducado sincero honesto valiente cobarde orgulloso celoso famoso importante necesario posible imposible
  verdadero falso cierto seguro peligroso tranquilo ruidoso silencioso cómodo incómodo útil inútil libre igual
  diferente distinto parecido mismo otro próximo último primero segundo tercero cuarto quinto siguiente anterior
  rojo azul verde amarillo blanco negro gris marrón rosa naranja morado violeta beige
  español inglés francés alemán italiano portugués búlgaro ruso chino japonés americano mexicano argentino griego
  rumano polaco sueco noruego danés holandés belga suizo irlandés escocés británico europeo catalán gallego vasco
  andaluz madrileño
  casado soltero divorciado separado viudo enamorado
  delicioso rico sabroso dulce salado amargo picante ácido
  agradable desagradable increíble terrible horrible maravilloso estupendo genial perfecto excelente normal raro
  especial típico tradicional popular conocido desconocido público privado propio personal social cultural natural
  internacional nacional local general principal final total actual real ideal central legal ilegal
  puntual impuntual responsable irresponsable optimista pesimista egoísta realista
  cercano lejano junto solo único entero medio doble
  sorprendido emocionado asustado dormido despierto vestido desnudo roto sentado tumbado
  precioso hermoso lindo encantado encantador hablador
  joven mayor adulto
  verde tibio suave ligero pesado profundo
`)

/** Adverbs (without -mente). */
export const ADVERBS = set(`
  muy bien mal mucho poco bastante demasiado más menos tan tanto siempre nunca jamás ya todavía aún hoy ayer mañana
  pronto tarde temprano ahora luego después antes entonces aquí ahí allí allá acá cerca lejos dentro fuera arriba abajo
  delante detrás encima debajo también tampoco quizás quizá casi sólo despacio deprisa así además incluso
  enseguida apenas anoche anteayer adentro afuera adelante atrás jamás bien regular
`)

/** Little words that never change much: pronouns, prepositions, conjunctions, question words, numbers… */
export const FUNCTION_WORDS = set(`
  a ante con contra de desde durante en entre hacia hasta mediante para por según sin sobre tras
  y e o u pero sino porque que si aunque cuando como mientras pues ni
  yo tú él ella usted nosotros nosotras vosotros vosotras ellos ellas ustedes me te se nos os lo le les mí ti
  conmigo contigo consigo
  el la los las un una unos unas este esta estos estas ese esa esos esas aquel aquella aquellos aquellas esto eso aquello
  mi tu su mis tus sus nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras
  qué quién quiénes cuál cuáles cuándo dónde adónde cómo cuánto cuánta cuántos cuántas
  alguien nadie algo nada algún alguno alguna algunos algunas ningún ninguno ninguna cada varios varias todo toda todos
  todas
  sí no hola adiós gracias perdón vale
  cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho
  diecinueve veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos quinientos mil
`)

/** Verbs used like gustar: me gusta, te gusta… */
export const GUSTAR_LIKE = set(`
  gustar encantar doler interesar importar molestar apetecer fascinar preocupar faltar sobrar quedar parecer aburrir
  agradar disgustar
`)

/** Feminine nouns that take "el" in the singular (stressed a- / ha-): el agua, el aula. */
export const STRESSED_A = set(`agua aula alma arma ave ala alga ancla asa arca aspa alba ansia asma aura hacha hambre habla hada haba hampa águila área`)

/** Shortened before a masculine singular noun (and gran before any singular noun). */
export const APOCOPE: Record<string, string> = {
  bueno: 'buen',
  malo: 'mal',
  grande: 'gran',
  primero: 'primer',
  tercero: 'tercer',
  alguno: 'algún',
  ninguno: 'ningún',
  santo: 'san',
  ciento: 'cien',
  cualquiera: 'cualquier',
}

/** Words that are also something else. */
export const ALSO: Record<string, string> = {
  mañana: 'Also a noun: la mañana = the morning.',
  tarde: 'Also a noun: la tarde = the afternoon / evening.',
  bien: 'Also a noun: el bien = the good.',
  poder: 'Also a noun: el poder = power.',
  deber: 'Also a noun: el deber = duty; los deberes = homework.',
  amanecer: 'Also a noun: el amanecer = sunrise.',
  atardecer: 'Also a noun: el atardecer = sunset.',
  joven: 'Also a noun: el / la joven = the young man / woman.',
}
