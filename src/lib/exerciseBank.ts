/**
 * Built-in A1 exercises, following the topics of the owner's grammar sheets (ser/estar, hay/tener,
 * articles, al/del, demonstratives, question words, possessives, prepositions, y/e o/u, también/tampoco,
 * weather, muy/mucho, the time, numbers, present-tense verbs). Generic Spanish, written for this app.
 *
 * - Choice: a sentence with one gap (___), 2–3 options, the answer and a one-line "why".
 * - Verb: a sentence with one gap; the answer comes from the conjugation engine (person 0 yo … 5 ellos).
 * - Translate: Bulgarian / English → Spanish, with every accepted answer.
 */

export type Topic =
  | 'ser-estar'
  | 'hay'
  | 'articles'
  | 'al-del'
  | 'demonstratives'
  | 'questions'
  | 'possessives'
  | 'prepositions'
  | 'y-o'
  | 'tambien'
  | 'weather'
  | 'muy-mucho'
  | 'time'
  | 'numbers'

export const topicLabels: Record<Topic, string> = {
  'ser-estar': 'ser / estar',
  hay: 'hay / tener / está',
  articles: 'el / un / —',
  'al-del': 'al / del',
  demonstratives: 'este / ese / aquel',
  questions: 'Question words',
  possessives: 'mi / tu / su…',
  prepositions: 'en / de / a / con',
  'y-o': 'y → e, o → u',
  tambien: 'también / tampoco',
  weather: 'The weather: hace',
  'muy-mucho': 'muy / mucho',
  time: 'The time',
  numbers: 'cien / -cientas',
}

export interface ChoiceItem {
  topic: Topic
  text: string
  options: string[]
  answer: string
  why: string
  bg: string
  en: string
}

export interface VerbItem {
  text: string
  verb: string
  person: 0 | 1 | 2 | 3 | 4 | 5
  bg: string
  en: string
}

export interface TranslateItem {
  bg: string
  en: string
  es: string[]
}

const c = (topic: Topic, text: string, options: string[], answer: string, why: string, bg: string, en: string): ChoiceItem => ({
  topic,
  text,
  options,
  answer,
  why,
  bg,
  en,
})

export const CHOICE: ChoiceItem[] = [
  // SER o ESTAR
  c('ser-estar', 'Madrid ___ en España.', ['es', 'está'], 'está', 'Where something is → estar, even a city that never moves.', 'Мадрид се намира в Испания.', 'Madrid is in Spain.'),
  c('ser-estar', 'Yo ___ de Sofía.', ['soy', 'estoy'], 'soy', 'Where you are from (de) → ser.', 'Аз съм от София.', "I'm from Sofia."),
  c('ser-estar', 'Mi hermano ___ médico.', ['es', 'está'], 'es', 'Jobs → ser.', 'Брат ми е лекар.', 'My brother is a doctor.'),
  c('ser-estar', '¿Cómo ___ (tú)? —Bien, gracias.', ['eres', 'estás'], 'estás', 'How you feel → estar.', 'Как си? — Добре, благодаря.', 'How are you? —Fine, thanks.'),
  c('ser-estar', 'Pedro ___ casado.', ['es', 'está'], 'está', 'casado (married) → estar: Pedro está casado.', 'Педро е женен.', 'Pedro is married.'),
  c('ser-estar', 'Nosotros ___ en casa.', ['somos', 'estamos'], 'estamos', 'Where you are (en) → estar.', 'Ние сме вкъщи.', "We're at home."),
  c('ser-estar', 'Las chicas ___ españolas.', ['son', 'están'], 'son', 'Nationality → ser.', 'Момичетата са испанки.', 'The girls are Spanish.'),
  c('ser-estar', 'La sopa ___ fría.', ['es', 'está'], 'está', 'How something is right now (a state) → estar.', 'Супата е студена.', 'The soup is cold.'),
  c('ser-estar', 'Hoy ___ lunes.', ['es', 'está'], 'es', 'Days and dates → ser.', 'Днес е понеделник.', 'Today is Monday.'),
  c('ser-estar', 'Vosotros ___ muy simpáticos.', ['sois', 'estáis'], 'sois', 'What someone is like (character) → ser.', 'Вие сте много симпатични.', "You're very nice."),
  c('ser-estar', '¿Dónde ___ el baño?', ['es', 'está'], 'está', 'Where is…? → estar.', 'Къде е тоалетната?', 'Where is the bathroom?'),
  c('ser-estar', '(Yo) ___ muy cansada hoy.', ['soy', 'estoy'], 'estoy', 'Tired is a state → estar.', 'Днес съм много уморена.', "I'm very tired today."),
  c('ser-estar', 'Mi casa ___ grande.', ['es', 'está'], 'es', 'What something is like → ser.', 'Къщата ми е голяма.', 'My house is big.'),

  // HAY / TENER / ESTÁ
  c('hay', 'En mi calle ___ una farmacia.', ['hay', 'está'], 'hay', 'Something exists somewhere (with un / una or a number) → hay.', 'На моята улица има аптека.', "There's a pharmacy on my street."),
  c('hay', 'La farmacia ___ al lado del banco.', ['hay', 'está'], 'está', 'The one you know (la farmacia): where it is → está.', 'Аптеката е до банката.', 'The pharmacy is next to the bank.'),
  c('hay', 'Yo ___ dos hermanos.', ['hay', 'tengo'], 'tengo', 'A person has → tener.', 'Имам двама братя.', 'I have two brothers.'),
  c('hay', '¿___ un supermercado cerca?', ['Hay', 'Está'], 'Hay', 'Is there…? → ¿Hay…?', 'Има ли супермаркет наблизо?', 'Is there a supermarket nearby?'),
  c('hay', 'En la clase ___ veinte estudiantes.', ['hay', 'están'], 'hay', 'A number of people or things → hay.', 'В класа има двадесет студенти.', 'There are twenty students in the class.'),
  c('hay', 'Mi piso ___ tres habitaciones.', ['hay', 'tiene'], 'tiene', 'The flat has → tener. (Or: En mi piso hay tres habitaciones.)', 'Апартаментът ми има три стаи.', 'My flat has three rooms.'),
  c('hay', '¿Cuántos años ___ (tú)?', ['eres', 'tienes'], 'tienes', 'Age → tener … años.', 'На колко години си?', 'How old are you?'),
  c('hay', 'Los niños ___ en el parque.', ['hay', 'están'], 'están', 'The children you know (los niños): where they are → están.', 'Децата са в парка.', 'The children are in the park.'),
  c('hay', '___ niños en el parque.', ['Hay', 'Están'], 'Hay', 'Some children, no article → hay.', 'В парка има деца.', 'There are children in the park.'),
  c('hay', 'Nosotros ___ hambre.', ['estamos', 'tenemos'], 'tenemos', 'Hunger → tener hambre (not estar).', 'Гладни сме.', "We're hungry."),
  c('hay', 'En la nevera no ___ leche.', ['hay', 'está'], 'hay', 'There is no… → no hay.', 'В хладилника няма мляко.', "There's no milk in the fridge."),

  // Articles
  c('articles', '___ problema es muy grande.', ['El', 'La'], 'El', 'problema is masculine (like el tema, el idioma).', 'Проблемът е много голям.', 'The problem is very big.'),
  c('articles', 'Tengo ___ coche rojo.', ['un', 'una'], 'un', 'coche is masculine.', 'Имам червена кола.', 'I have a red car.'),
  c('articles', 'Soy ___ profesora.', ['—', 'una', 'la'], '—', 'Your job after ser: no article. Soy profesora.', 'Аз съм учителка.', "I'm a teacher."),
  c('articles', 'Hay ___ farmacia en la plaza.', ['una', 'la'], 'una', 'After hay: un / una, not el / la.', 'На площада има аптека.', "There's a pharmacy in the square."),
  c('articles', '___ agua está fría.', ['El', 'La'], 'El', 'agua is feminine, but takes el before its stressed a-. (fría stays feminine.)', 'Водата е студена.', 'The water is cold.'),
  c('articles', 'Me gusta ___ música.', ['la', 'una', '—'], 'la', 'With gustar, things in general take the article: me gusta la música.', 'Харесва ми музиката.', 'I like music.'),
  c('articles', 'Tengo ___ mano fría.', ['la', 'el'], 'la', 'mano is feminine, even with -o.', 'Ръката ми е студена.', 'My hand is cold.'),
  c('articles', 'Es ___ día muy bonito.', ['un', 'una'], 'un', 'día is masculine, even with -a.', 'Много хубав ден е.', "It's a very nice day."),
  c('articles', 'Juan es ___ español.', ['—', 'un'], '—', 'Nationality after ser: no article.', 'Хуан е испанец.', 'Juan is Spanish.'),
  c('articles', 'Tengo clase todos ___ lunes.', ['los', 'el', 'en'], 'los', 'Every Monday → todos los lunes (no en with days).', 'Имам час всеки понеделник.', 'I have class every Monday.'),
  c('articles', 'Vivo en ___ ciudad muy bonita.', ['un', 'una'], 'una', 'ciudad is feminine (words in -dad are feminine).', 'Живея в много красив град.', 'I live in a very beautiful city.'),
  c('articles', '___ mapa está en la mesa.', ['El', 'La'], 'El', 'mapa is masculine (like el día).', 'Картата е на масата.', 'The map is on the table.'),

  // al / del
  c('al-del', 'Voy ___ cine.', ['al', 'a el', 'a la'], 'al', 'a + el = al.', 'Отивам на кино.', "I'm going to the cinema."),
  c('al-del', 'Vengo ___ trabajo.', ['del', 'de el', 'de la'], 'del', 'de + el = del.', 'Идвам от работа.', "I'm coming from work."),
  c('al-del', 'Vamos ___ playa.', ['al', 'a la'], 'a la', 'Only a + el joins; a + la stays.', 'Отиваме на плажа.', "We're going to the beach."),
  c('al-del', 'Es la casa ___ profesor.', ['del', 'de el', 'de la'], 'del', 'de + el = del.', 'Това е къщата на учителя.', "It's the teacher's house."),
  c('al-del', 'Los niños juegan ___ fútbol.', ['al', 'el', 'a el'], 'al', 'jugar a + game, and a + el = al.', 'Децата играят футбол.', 'The children play football.'),
  c('al-del', 'Soy ___ El Salvador.', ['de', 'del'], 'de', 'When El is part of a name, it doesn’t join: de El Salvador.', 'Аз съм от Салвадор.', "I'm from El Salvador."),
  c('al-del', 'La parada ___ autobús está ahí.', ['del', 'de la'], 'del', 'autobús is masculine: de + el = del.', 'Спирката на автобуса е ей там.', 'The bus stop is there.'),
  c('al-del', 'Llamo ___ médico.', ['al', 'a la', 'el'], 'al', 'llamar a + person, and a + el = al.', 'Обаждам се на лекаря.', "I'm calling the doctor."),
  c('al-del', 'Salgo ___ oficina a las seis.', ['de la', 'del'], 'de la', 'oficina is feminine: de la stays.', 'Излизам от офиса в шест.', 'I leave the office at six.'),
  c('al-del', 'Vamos ___ parque.', ['al', 'a la'], 'al', 'parque is masculine: a + el = al.', 'Отиваме в парка.', "We're going to the park."),

  // Demonstratives
  c('demonstratives', '___ chico es mi hermano.', ['Este', 'Esto', 'Esta'], 'Este', 'Masculine singular → este (never esto + noun).', 'Това момче е брат ми.', 'This boy is my brother.'),
  c('demonstratives', '¿Qué es ___?', ['esto', 'este'], 'esto', 'Something unknown, with no noun → esto.', 'Какво е това?', 'What is this?'),
  c('demonstratives', '___ es la señora García.', ['Esta', 'Esto'], 'Esta', 'Introducing a woman → esta.', 'Това е госпожа Гарсия.', 'This is Mrs García.'),
  c('demonstratives', '___ libros son míos.', ['Estos', 'Estas', 'Esto'], 'Estos', 'libros is masculine plural → estos.', 'Тези книги са мои.', 'These books are mine.'),
  c('demonstratives', '___ casas son muy antiguas.', ['Estas', 'Estos'], 'Estas', 'casas is feminine plural → estas.', 'Тези къщи са много стари.', 'These houses are very old.'),
  c('demonstratives', '¿Te gusta ___ camisa?', ['esta', 'este'], 'esta', 'camisa is feminine → esta.', 'Харесва ли ти тази риза?', 'Do you like this shirt?'),
  c('demonstratives', 'Mira ___ montaña, allí, al fondo.', ['aquella', 'esta'], 'aquella', 'Far away (allí) → aquel / aquella.', 'Виж онази планина там, в далечината.', 'Look at that mountain over there, in the distance.'),
  c('demonstratives', '___ bolígrafo de ahí es mío.', ['Ese', 'Esa'], 'Ese', 'Near the person you talk to (ahí) → ese / esa; bolígrafo is masculine.', 'Химикалката ей там е моя.', 'That pen there is mine.'),

  // Question words
  c('questions', '¿___ te llamas?', ['Cómo', 'Qué'], 'Cómo', 'Asking a name → cómo, not qué.', 'Как се казваш?', "What's your name?"),
  c('questions', '¿___ eres? —De Bulgaria.', ['De dónde', 'Dónde'], 'De dónde', 'Where from → de dónde.', 'Откъде си? — От България.', 'Where are you from? —From Bulgaria.'),
  c('questions', '¿___ vives? —En Madrid.', ['Dónde', 'De dónde'], 'Dónde', 'Where → dónde.', 'Къде живееш? — В Мадрид.', 'Where do you live? —In Madrid.'),
  c('questions', '¿___ estudias español? —Porque me gusta.', ['Por qué', 'Porque'], 'Por qué', 'Why = por qué (two words, accent). Because = porque.', 'Защо учиш испански? — Защото ми харесва.', 'Why do you study Spanish? —Because I like it.'),
  c('questions', '¿___ cuesta? —Diez euros.', ['Cuánto', 'Cuántos', 'Qué'], 'Cuánto', 'How much (a price) → cuánto.', 'Колко струва? — Десет евро.', 'How much is it? —Ten euros.'),
  c('questions', '¿___ hermanos tienes?', ['Cuántos', 'Cuántas', 'Cuánto'], 'Cuántos', 'It agrees with the noun: hermanos → cuántos.', 'Колко братя и сестри имаш?', 'How many brothers and sisters do you have?'),
  c('questions', '¿___ es tu cumpleaños?', ['Cuándo', 'Cuánto', 'Qué'], 'Cuándo', 'When → cuándo.', 'Кога е рожденият ти ден?', 'When is your birthday?'),
  c('questions', '¿___ es ese chico? —Es mi primo.', ['Quién', 'Qué'], 'Quién', 'Who → quién.', 'Кое е онова момче? — Братовчед ми е.', 'Who is that boy? —He’s my cousin.'),
  c('questions', '¿___ hora es?', ['Qué', 'Cuánta'], 'Qué', 'The time → ¿Qué hora es?', 'Колко е часът?', 'What time is it?'),
  c('questions', '¿___ quieres, té o café?', ['Qué', 'Cómo'], 'Qué', 'What (which thing) → qué.', 'Какво искаш – чай или кафе?', 'What would you like, tea or coffee?'),

  // Possessives
  c('possessives', '___ hermanas viven en Varna.', ['Mis', 'Mi'], 'Mis', 'More than one thing → mis.', 'Сестрите ми живеят във Варна.', 'My sisters live in Varna.'),
  c('possessives', 'Señor López, ¿este es ___ coche?', ['su', 'tu'], 'su', 'usted → su (the polite "your").', 'Господин Лопес, това ли е Вашата кола?', 'Mr López, is this your car?'),
  c('possessives', 'Vivimos con ___ padres.', ['nuestros', 'nuestras', 'nuestro'], 'nuestros', 'padres is masculine plural → nuestros.', 'Живеем с родителите си.', 'We live with our parents.'),
  c('possessives', 'Chicos, ¿cómo se llama ___ ciudad?', ['vuestra', 'vuestro'], 'vuestra', 'It agrees with the thing (la ciudad), not with the owners.', 'Момчета, как се казва вашият град?', 'Guys, what is your town called?'),
  c('possessives', 'Este libro es ___.', ['mío', 'mi'], 'mío', 'With no noun after it → mío.', 'Тази книга е моя.', 'This book is mine.'),
  c('possessives', '¿Es ___ mochila? —Sí, es mía.', ['tu', 'tú'], 'tu', 'tu (your) has no accent; tú = you.', 'Твоята раница ли е? — Да, моя е.', 'Is it your backpack? —Yes, it’s mine.'),
  c('possessives', 'Los niños juegan con ___ perro.', ['su', 'sus'], 'su', 'One dog → su (even with many owners).', 'Децата си играят с кучето си.', 'The children play with their dog.'),
  c('possessives', 'Ana vive con ___ abuelos.', ['sus', 'su'], 'sus', 'More than one → sus.', 'Ана живее с баба си и дядо си.', 'Ana lives with her grandparents.'),

  // Prepositions
  c('prepositions', 'Vivo ___ Sofía.', ['en', 'a', 'de'], 'en', 'Where you live → en.', 'Живея в София.', 'I live in Sofia.'),
  c('prepositions', 'Mañana voy ___ Madrid.', ['a', 'en'], 'a', 'Going to a place → ir a.', 'Утре отивам в Мадрид.', "Tomorrow I'm going to Madrid."),
  c('prepositions', 'Soy ___ Bulgaria.', ['de', 'en'], 'de', 'Where you are from → ser de.', 'Аз съм от България.', "I'm from Bulgaria."),
  c('prepositions', 'Trabajo ___ un banco.', ['en', 'a'], 'en', 'Where you work → en.', 'Работя в банка.', 'I work in a bank.'),
  c('prepositions', 'Vivo ___ mi familia.', ['con', 'de'], 'con', 'With → con.', 'Живея със семейството си.', 'I live with my family.'),
  c('prepositions', 'Voy al trabajo ___ autobús.', ['en', 'con'], 'en', 'Transport → en (en autobús, en metro), but a pie.', 'Ходя на работа с автобус.', 'I go to work by bus.'),
  c('prepositions', 'El libro ___ Ana está aquí.', ['de', 'con'], 'de', 'Whose → de: el libro de Ana.', 'Книгата на Ана е тук.', "Ana's book is here."),
  c('prepositions', 'Vuelvo a casa ___ pie.', ['a', 'en'], 'a', 'On foot → a pie.', 'Връщам се вкъщи пеша.', 'I walk back home.'),

  // y → e, o → u
  c('y-o', 'Hablo español ___ inglés.', ['e', 'y'], 'e', 'Before an i- sound (i-, hi-), y becomes e.', 'Говоря испански и английски.', 'I speak Spanish and English.'),
  c('y-o', '¿Siete ___ ocho?', ['u', 'o'], 'u', 'Before an o- sound (o-, ho-), o becomes u.', 'Седем или осем?', 'Seven or eight?'),
  c('y-o', 'Padre ___ hijo.', ['e', 'y'], 'e', 'hijo starts with an i- sound (the h is silent).', 'Баща и син.', 'Father and son.'),
  c('y-o', '¿China ___ Japón?', ['o', 'u'], 'o', 'o becomes u only before o- / ho-.', 'Китай или Япония?', 'China or Japan?'),
  c('y-o', 'Ana ___ Isabel son hermanas.', ['e', 'y'], 'e', 'Isabel starts with i-: y becomes e.', 'Ана и Исабел са сестри.', 'Ana and Isabel are sisters.'),
  c('y-o', '¿Mujer ___ hombre?', ['u', 'o'], 'u', 'hombre starts with an o- sound (silent h).', 'Жена или мъж?', 'Woman or man?'),
  c('y-o', 'Madre ___ hija.', ['e', 'y'], 'e', 'hija starts with an i- sound (silent h).', 'Майка и дъщеря.', 'Mother and daughter.'),
  c('y-o', 'Pedro ___ Juan.', ['y', 'e'], 'y', 'Juan doesn’t start with an i- sound: y stays.', 'Педро и Хуан.', 'Pedro and Juan.'),

  // también / tampoco
  c('tambien', 'Me gusta el café. —A mí ___.', ['también', 'tampoco'], 'también', 'Agreeing with a positive sentence → también.', 'Харесва ми кафето. — И на мен.', 'I like coffee. —Me too.'),
  c('tambien', 'No tengo coche. —Yo ___.', ['tampoco', 'también'], 'tampoco', 'Agreeing with a negative sentence → tampoco.', 'Нямам кола. — И аз нямам.', "I don't have a car. —Me neither."),
  c('tambien', 'No hablo alemán. —Nosotros ___.', ['tampoco', 'también'], 'tampoco', 'After a negative sentence → tampoco.', 'Не говоря немски. — Ние също не.', "I don't speak German. —We don't either."),
  c('tambien', 'Soy de Varna. —Yo ___.', ['también', 'tampoco'], 'también', 'After a positive sentence → también.', 'Аз съм от Варна. — И аз.', "I'm from Varna. —Me too."),
  c('tambien', 'A Juan no le gusta el fútbol. —A mí ___.', ['tampoco', 'también'], 'tampoco', 'After a negative sentence → tampoco.', 'Хуан не харесва футбол. — Нито пък аз.', "Juan doesn't like football. —Neither do I."),

  // Weather
  c('weather', 'En invierno ___ frío.', ['hace', 'es', 'está'], 'hace', 'Weather → hace: hace frío, hace calor, hace sol.', 'През зимата е студено.', "It's cold in winter."),
  c('weather', 'Hoy ___ mucho calor.', ['hace', 'es', 'tiene'], 'hace', 'Weather → hace calor.', 'Днес е много горещо.', "It's very hot today."),
  c('weather', '(Yo) ___ frío.', ['tengo', 'hace', 'estoy'], 'tengo', 'A person feels cold → tener frío.', 'Студено ми е.', "I'm cold."),
  c('weather', 'Hoy ___ sol.', ['hace', 'es', 'está'], 'hace', 'Weather → hace sol.', 'Днес е слънчево.', "It's sunny today."),
  c('weather', 'En primavera ___ buen tiempo.', ['hace', 'es', 'hay'], 'hace', 'Good weather → hace buen tiempo.', 'През пролетта времето е хубаво.', 'The weather is nice in spring.'),
  c('weather', 'Hoy ___ nublado.', ['está', 'hace'], 'está', 'Cloudy → está nublado.', 'Днес е облачно.', "It's cloudy today."),

  // muy / mucho
  c('muy-mucho', 'Estoy ___ cansado.', ['muy', 'mucho'], 'muy', 'Before an adjective → muy.', 'Много съм уморен.', "I'm very tired."),
  c('muy-mucho', 'Trabajo ___.', ['mucho', 'muy'], 'mucho', 'After a verb → mucho.', 'Работя много.', 'I work a lot.'),
  c('muy-mucho', 'Tengo ___ amigos.', ['muchos', 'mucho', 'muy'], 'muchos', 'Before a noun it agrees: muchos amigos.', 'Имам много приятели.', 'I have a lot of friends.'),
  c('muy-mucho', 'Hace ___ frío.', ['mucho', 'muy'], 'mucho', 'frío is a noun here (hace frío) → mucho.', 'Много е студено.', "It's very cold."),
  c('muy-mucho', 'Madrid es ___ bonita.', ['muy', 'mucha'], 'muy', 'Before an adjective → muy.', 'Мадрид е много красив.', 'Madrid is very beautiful.'),
  c('muy-mucho', 'Hay ___ gente.', ['mucha', 'mucho', 'muy'], 'mucha', 'gente is feminine → mucha gente.', 'Има много хора.', 'There are a lot of people.'),

  // The time
  c('time', '___ la una y diez.', ['Es', 'Son'], 'Es', 'One o’clock is singular: es la una.', 'Един и десет е.', "It's ten past one."),
  c('time', '___ las cinco.', ['Son', 'Es'], 'Son', 'From two on, plural: son las…', 'Пет часът е.', "It's five o'clock."),
  c('time', 'La clase empieza ___ las seis.', ['a', 'en'], 'a', 'At a time → a las…', 'Часът започва в шест.', 'The class starts at six.'),
  c('time', 'Son las doce ___ mediodía.', ['del', 'de la'], 'del', 'Noon → del mediodía (not de la mañana).', 'Дванайсет на обяд е.', "It's twelve noon."),
  c('time', 'Me levanto a las siete ___ la mañana.', ['de', 'por'], 'de', 'With a clock time → de la mañana.', 'Ставам в седем сутринта.', 'I get up at seven in the morning.'),
  c('time', 'Estudio ___ la noche.', ['por', 'de'], 'por', 'Without a clock time → por la noche / por la mañana.', 'Уча вечер.', 'I study in the evening.'),
  c('time', 'Son las tres ___ media.', ['y', 'con'], 'y', 'Half past → y media.', 'Три и половина е.', "It's half past three."),

  // Numbers
  c('numbers', 'En la sala hay ___ personas.', ['doscientas', 'doscientos'], 'doscientas', '200–900 agree with the noun: personas is feminine.', 'В залата има двеста души.', 'There are two hundred people in the hall.'),
  c('numbers', 'Cuesta ___ euros.', ['cien', 'ciento'], 'cien', 'Exactly 100 → cien.', 'Струва сто евро.', 'It costs a hundred euros.'),
  c('numbers', 'Cuesta ___ veinte euros.', ['ciento', 'cien'], 'ciento', '101–199 → ciento…', 'Струва сто и двадесет евро.', 'It costs a hundred and twenty euros.'),
  c('numbers', 'En el colegio hay ___ chicas.', ['quinientas', 'quinientos'], 'quinientas', 'chicas is feminine → quinientas.', 'В училището има петстотин момичета.', 'There are five hundred girls at the school.'),
]

const v = (text: string, verb: string, person: VerbItem['person'], bg: string, en: string): VerbItem => ({ text, verb, person, bg, en })

export const VERBS: VerbItem[] = [
  v('Nosotros ___ en Madrid.', 'vivir', 3, 'Ние живеем в Мадрид.', 'We live in Madrid.'),
  v('¿Tú ___ inglés?', 'hablar', 1, 'Говориш ли английски?', 'Do you speak English?'),
  v('Mis padres ___ en un banco.', 'trabajar', 5, 'Родителите ми работят в банка.', 'My parents work in a bank.'),
  v('Vosotros ___ mucha fruta.', 'comer', 4, 'Вие ядете много плодове.', 'You eat a lot of fruit.'),
  v('Yo ___ a las siete.', 'levantarse', 0, 'Ставам в седем.', 'I get up at seven.'),
  v('¿Cómo ___ tú?', 'llamarse', 1, 'Как се казваш?', "What's your name?"),
  v('Ella ___ en casa.', 'estar', 2, 'Тя е вкъщи.', "She's at home."),
  v('Nosotros ___ al cine esta noche.', 'ir', 3, 'Довечера отиваме на кино.', "We're going to the cinema tonight."),
  v('Mi hermana ___ veinte años.', 'tener', 2, 'Сестра ми е на двадесет години.', 'My sister is twenty.'),
  v('¿A qué hora ___ la clase?', 'empezar', 2, 'В колко часа започва часът?', 'What time does the class start?'),
  v('Yo no ___ su número.', 'saber', 0, 'Не знам номера му.', "I don't know his number."),
  v('Los niños ___ al fútbol.', 'jugar', 5, 'Децата играят футбол.', 'The children play football.'),
  v('Yo ___ la tele por la noche.', 'ver', 0, 'Вечер гледам телевизия.', 'I watch TV in the evening.'),
  v('¿Qué ___ vosotros el sábado?', 'hacer', 4, 'Какво правите в събота?', 'What are you doing on Saturday?'),
  v('Yo ___ a casa a las ocho.', 'volver', 0, 'Връщам се вкъщи в осем.', 'I come back home at eight.'),
  v('Mi hermano ___ ocho horas.', 'dormir', 2, 'Брат ми спи осем часа.', 'My brother sleeps eight hours.'),
  v('En el bar, yo siempre ___ un café.', 'pedir', 0, 'В бара винаги си поръчвам кафе.', 'At the bar I always order a coffee.'),
  v('Yo ___ a María.', 'conocer', 0, 'Познавам Мария.', 'I know María.'),
  v('Yo ___ de casa a las nueve.', 'salir', 0, 'Излизам от вкъщи в девет.', 'I leave home at nine.'),
  v('Ellos ___ en un piso pequeño.', 'vivir', 5, 'Те живеят в малък апартамент.', 'They live in a small flat.'),
  v('Usted ___ muy bien español.', 'hablar', 2, 'Вие говорите много добре испански.', 'You speak Spanish very well.'),
  v('Ustedes ___ de Italia, ¿verdad?', 'ser', 5, 'Вие сте от Италия, нали?', "You're from Italy, right?"),
  v('Nosotros ___ a las once.', 'acostarse', 3, 'Лягаме си в единадесет.', 'We go to bed at eleven.'),
  v('Vosotros ___ muchos correos.', 'escribir', 4, 'Вие пишете много имейли.', 'You write a lot of emails.'),
  v('¿Qué ___ tú hacer mañana?', 'querer', 1, 'Какво искаш да правиш утре?', 'What do you want to do tomorrow?'),
  v('Yo no ___ ir a clase hoy.', 'poder', 0, 'Днес не мога да отида на час.', "I can't go to class today."),
  v('Mi madre siempre ___ la verdad.', 'decir', 2, 'Майка ми винаги казва истината.', 'My mother always tells the truth.'),
  v('Yo ___ las llaves en la mesa.', 'poner', 0, 'Слагам ключовете на масата.', 'I put the keys on the table.'),
  v('¿Vosotros ___ mucho?', 'viajar', 4, 'Пътувате ли много?', 'Do you travel a lot?'),
  v('Yo ___ un ruido.', 'oír', 0, 'Чувам шум.', 'I hear a noise.'),
  v('Mañana nosotros ___ a estudiar.', 'empezar', 3, 'Утре започваме да учим.', 'Tomorrow we start studying.'),
  v('Yo ___ muy bien.', 'conducir', 0, 'Карам много добре.', 'I drive very well.'),
  v('Tú ___ muy rápido.', 'correr', 1, 'Ти тичаш много бързо.', 'You run very fast.'),
  v('Mis amigos ___ a las diez.', 'venir', 5, 'Приятелите ми идват в десет.', 'My friends are coming at ten.'),
]

const t = (bg: string, en: string, ...es: string[]): TranslateItem => ({ bg, en, es })

export const TRANSLATE: TranslateItem[] = [
  t('Аз съм от България.', "I'm from Bulgaria.", 'Soy de Bulgaria.'),
  t('Казвам се Ана.', 'My name is Ana.', 'Me llamo Ana.'),
  t('Къде е банката?', 'Where is the bank?', '¿Dónde está el banco?'),
  t('На моята улица има аптека.', "There's a pharmacy on my street.", 'En mi calle hay una farmacia.', 'Hay una farmacia en mi calle.'),
  t('Имам двама братя.', 'I have two brothers.', 'Tengo dos hermanos.'),
  t('Днес е студено.', "It's cold today.", 'Hoy hace frío.', 'Hace frío hoy.'),
  t('Колко струва?', 'How much is it?', '¿Cuánto cuesta?', '¿Cuánto es?', '¿Cuánto vale?'),
  t('Живея в Мадрид.', 'I live in Madrid.', 'Vivo en Madrid.'),
  t('Говоря испански и английски.', 'I speak Spanish and English.', 'Hablo español e inglés.'),
  t('Колко е часът?', 'What time is it?', '¿Qué hora es?'),
  t('Три и половина е.', "It's half past three.", 'Son las tres y media.'),
  t('Отивам на кино.', "I'm going to the cinema.", 'Voy al cine.'),
  t('На колко години си?', 'How old are you?', '¿Cuántos años tienes?'),
  t('Гладен съм.', "I'm hungry.", 'Tengo hambre.'),
  t('Това е брат ми.', 'This is my brother.', 'Este es mi hermano.', 'Es mi hermano.', 'Éste es mi hermano.'),
  t('Не говоря немски.', "I don't speak German.", 'No hablo alemán.'),
  t('Тя е учителка.', "She's a teacher.", 'Es profesora.', 'Ella es profesora.', 'Es maestra.', 'Ella es maestra.'),
  t('Ставам в седем.', 'I get up at seven.', 'Me levanto a las siete.'),
  t('Харесва ми музиката.', 'I like music.', 'Me gusta la música.'),
  t('Уморен съм.', "I'm tired.", 'Estoy cansado.', 'Estoy cansada.'),
  t('Мадрид е в Испания.', 'Madrid is in Spain.', 'Madrid está en España.'),
  t('Вкъщи сме.', "We're at home.", 'Estamos en casa.'),
  t('Имаш ли кола?', 'Do you have a car?', '¿Tienes coche?', '¿Tienes un coche?'),
  t('Добър ден! Как си?', 'Hello! How are you?', '¡Buenos días! ¿Qué tal?', '¡Buenos días! ¿Cómo estás?', '¡Buenas tardes! ¿Qué tal?', '¡Buenas tardes! ¿Cómo estás?', '¡Hola! ¿Qué tal?', '¡Hola! ¿Cómo estás?'),
  t('Не знам.', "I don't know.", 'No sé.', 'No lo sé.'),
  t('Тези книги са мои.', 'These books are mine.', 'Estos libros son míos.'),
  t('Сестра ми живее във Варна.', 'My sister lives in Varna.', 'Mi hermana vive en Varna.'),
  t('В събота играем футбол.', 'On Saturday we play football.', 'El sábado jugamos al fútbol.', 'Los sábados jugamos al fútbol.', 'Jugamos al fútbol el sábado.', 'Jugamos al fútbol los sábados.'),
  t('Откъде си?', 'Where are you from?', '¿De dónde eres?'),
  t('Днес е понеделник.', 'Today is Monday.', 'Hoy es lunes.'),
]
