/**
 * Useful, everyday phrases in Spain Spanish (tú and vosotros where it's natural; usted where it's polite),
 * with Bulgarian and English. Built in, so they work offline. Any phrase can be added to Words with one tap.
 */
export interface Phrase {
  es: string
  bg: string
  en: string
}
export interface PhraseGroup {
  id: string
  title: string
  es: string
  phrases: Phrase[]
}

export const PHRASES: PhraseGroup[] = [
  {
    id: 'greetings',
    title: 'Hello and goodbye',
    es: 'Saludos',
    phrases: [
      { es: '¡Hola! ¿Qué tal?', bg: 'Здравей! Как си?', en: 'Hi! How are you?' },
      { es: 'Buenos días', bg: 'Добро утро / Добър ден', en: 'Good morning' },
      { es: 'Buenas tardes', bg: 'Добър ден (следобед)', en: 'Good afternoon' },
      { es: 'Buenas noches', bg: 'Добър вечер / Лека нощ', en: 'Good evening / Good night' },
      { es: '¿Cómo estás?', bg: 'Как си?', en: 'How are you?' },
      { es: 'Muy bien, gracias. ¿Y tú?', bg: 'Много добре, благодаря. А ти?', en: 'Very well, thanks. And you?' },
      { es: 'Hasta luego', bg: 'До скоро', en: 'See you later' },
      { es: 'Hasta mañana', bg: 'До утре', en: 'See you tomorrow' },
      { es: 'Nos vemos', bg: 'Ще се видим', en: 'See you' },
      { es: 'Adiós', bg: 'Довиждане', en: 'Goodbye' },
    ],
  },
  {
    id: 'polite',
    title: 'Please and thank you',
    es: 'Cortesía',
    phrases: [
      { es: 'Por favor', bg: 'Моля', en: 'Please' },
      { es: 'Muchas gracias', bg: 'Много благодаря', en: 'Thank you very much' },
      { es: 'De nada', bg: 'Няма защо', en: 'You’re welcome' },
      { es: 'Perdón', bg: 'Извинете / Пардон', en: 'Sorry / Excuse me' },
      { es: 'Lo siento', bg: 'Съжалявам', en: 'I’m sorry' },
      { es: 'Con permiso', bg: 'Позволете (да мина)', en: 'Excuse me (let me pass)' },
      { es: 'No pasa nada', bg: 'Няма нищо', en: 'It’s no problem' },
      { es: '¡Que aproveche!', bg: 'Добър апетит!', en: 'Enjoy your meal!' },
    ],
  },
  {
    id: 'class',
    title: 'In class',
    es: 'En clase',
    phrases: [
      { es: 'No entiendo', bg: 'Не разбирам', en: 'I don’t understand' },
      { es: '¿Puedes repetir, por favor?', bg: 'Можеш ли да повториш, моля?', en: 'Can you repeat, please?' },
      { es: 'Más despacio, por favor', bg: 'По-бавно, моля', en: 'More slowly, please' },
      { es: '¿Cómo se dice … en español?', bg: 'Как се казва … на испански?', en: 'How do you say … in Spanish?' },
      { es: '¿Qué significa …?', bg: 'Какво означава …?', en: 'What does … mean?' },
      { es: '¿Cómo se escribe?', bg: 'Как се пише?', en: 'How do you spell it?' },
      { es: 'Tengo una pregunta', bg: 'Имам въпрос', en: 'I have a question' },
      { es: '¿Está bien así?', bg: 'Така добре ли е?', en: 'Is it right like this?' },
      { es: 'No lo sé', bg: 'Не знам', en: 'I don’t know' },
      { es: '¿Para cuándo son los deberes?', bg: 'За кога е домашното?', en: 'When is the homework for?' },
    ],
  },
  {
    id: 'meeting',
    title: 'Meeting people',
    es: 'Conocer a alguien',
    phrases: [
      { es: '¿Cómo te llamas?', bg: 'Как се казваш?', en: 'What’s your name?' },
      { es: 'Me llamo …', bg: 'Казвам се …', en: 'My name is …' },
      { es: 'Encantado / Encantada', bg: 'Приятно ми е', en: 'Nice to meet you' },
      { es: '¿De dónde eres?', bg: 'Откъде си?', en: 'Where are you from?' },
      { es: 'Soy de Bulgaria', bg: 'От България съм', en: 'I’m from Bulgaria' },
      { es: '¿A qué te dedicas?', bg: 'С какво се занимаваш?', en: 'What do you do?' },
      { es: '¿Hablas inglés?', bg: 'Говориш ли английски?', en: 'Do you speak English?' },
      { es: 'Hablo un poco de español', bg: 'Говоря малко испански', en: 'I speak a little Spanish' },
      { es: 'Estoy aprendiendo español', bg: 'Уча испански', en: 'I’m learning Spanish' },
    ],
  },
  {
    id: 'bar',
    title: 'Café and restaurant',
    es: 'En el bar',
    phrases: [
      { es: 'Un café con leche, por favor', bg: 'Едно кафе с мляко, моля', en: 'A white coffee, please' },
      { es: 'Una caña, por favor', bg: 'Една малка наливна бира, моля', en: 'A small draught beer, please' },
      { es: '¿Me pones un agua?', bg: 'Ще ми дадете ли една вода?', en: 'Could I have a water?' },
      { es: 'Una mesa para dos, por favor', bg: 'Маса за двама, моля', en: 'A table for two, please' },
      { es: 'La carta, por favor', bg: 'Менюто, моля', en: 'The menu, please' },
      { es: '¿Qué me recomienda?', bg: 'Какво ми препоръчвате?', en: 'What do you recommend?' },
      { es: 'Para mí, …', bg: 'За мен …', en: 'For me, …' },
      { es: 'La cuenta, por favor', bg: 'Сметката, моля', en: 'The bill, please' },
      { es: '¿Se puede pagar con tarjeta?', bg: 'Може ли да се плати с карта?', en: 'Can I pay by card?' },
    ],
  },
  {
    id: 'shopping',
    title: 'Shopping',
    es: 'De compras',
    phrases: [
      { es: '¿Cuánto cuesta?', bg: 'Колко струва?', en: 'How much is it?' },
      { es: '¿Cuánto es?', bg: 'Колко става?', en: 'How much is it altogether?' },
      { es: 'Solo estoy mirando', bg: 'Само разглеждам', en: 'I’m just looking' },
      { es: '¿Tienen …?', bg: 'Имате ли …?', en: 'Do you have …?' },
      { es: '¿Me lo puedo probar?', bg: 'Може ли да го пробвам?', en: 'Can I try it on?' },
      { es: 'Me lo llevo', bg: 'Ще го взема', en: 'I’ll take it' },
      { es: '¿Me da una bolsa?', bg: 'Ще ми дадете ли торбичка?', en: 'Could I have a bag?' },
    ],
  },
  {
    id: 'directions',
    title: 'Finding your way',
    es: 'Por la calle',
    phrases: [
      { es: '¿Dónde está …?', bg: 'Къде е …?', en: 'Where is …?' },
      { es: '¿Dónde está el baño?', bg: 'Къде е тоалетната?', en: 'Where is the toilet?' },
      { es: '¿Está lejos?', bg: 'Далече ли е?', en: 'Is it far?' },
      { es: 'Está cerca', bg: 'Близо е', en: 'It’s near' },
      { es: 'Todo recto', bg: 'Направо', en: 'Straight on' },
      { es: 'A la derecha / A la izquierda', bg: 'Надясно / Наляво', en: 'To the right / To the left' },
      { es: '¿Cómo llego a …?', bg: 'Как да стигна до …?', en: 'How do I get to …?' },
      { es: 'Un billete para …, por favor', bg: 'Един билет за …, моля', en: 'A ticket to …, please' },
    ],
  },
  {
    id: 'time',
    title: 'Time and plans',
    es: 'El tiempo y los planes',
    phrases: [
      { es: '¿Qué hora es?', bg: 'Колко е часът?', en: 'What time is it?' },
      { es: 'Son las tres y media', bg: 'Три и половина е', en: 'It’s half past three' },
      { es: '¿A qué hora …?', bg: 'В колко часа …?', en: 'At what time …?' },
      { es: '¿Quedamos mañana?', bg: 'Ще се видим ли утре?', en: 'Shall we meet tomorrow?' },
      { es: '¿Te viene bien a las cinco?', bg: 'Удобно ли ти е в пет?', en: 'Does five suit you?' },
      { es: 'Llego tarde', bg: 'Закъснявам', en: 'I’m running late' },
      { es: '¿Qué tiempo hace?', bg: 'Какво е времето?', en: 'What’s the weather like?' },
      { es: 'Hace calor / Hace frío', bg: 'Горещо е / Студено е', en: 'It’s hot / It’s cold' },
    ],
  },
  {
    id: 'everyday',
    title: 'Everyday reactions',
    es: 'Expresiones útiles',
    phrases: [
      { es: 'Vale', bg: 'Добре / Става', en: 'OK' },
      { es: '¡Claro!', bg: 'Разбира се!', en: 'Of course!' },
      { es: '¡Qué bien!', bg: 'Колко хубаво!', en: 'How nice!' },
      { es: '¡Qué pena!', bg: 'Колко жалко!', en: 'What a pity!' },
      { es: 'Me da igual', bg: 'Все ми е едно', en: 'I don’t mind' },
      { es: 'Depende', bg: 'Зависи', en: 'It depends' },
      { es: 'Creo que sí / Creo que no', bg: 'Мисля, че да / Мисля, че не', en: 'I think so / I don’t think so' },
      { es: '¡Venga!', bg: 'Хайде!', en: 'Come on! / Let’s go!' },
      { es: '¡Qué guay!', bg: 'Страхотно!', en: 'Cool!' },
      { es: '¡Ojalá!', bg: 'Дано!', en: 'I hope so!' },
    ],
  },
  {
    id: 'help',
    title: 'Help and problems',
    es: 'Ayuda',
    phrases: [
      { es: '¿Me puedes ayudar?', bg: 'Можеш ли да ми помогнеш?', en: 'Can you help me?' },
      { es: '¡Socorro!', bg: 'Помощ!', en: 'Help!' },
      { es: 'Me encuentro mal', bg: 'Не се чувствам добре', en: 'I don’t feel well' },
      { es: 'Necesito un médico', bg: 'Трябва ми лекар', en: 'I need a doctor' },
      { es: 'He perdido el móvil', bg: 'Изгубих си телефона', en: 'I’ve lost my phone' },
      { es: 'Llame a la policía, por favor', bg: 'Обадете се на полицията, моля', en: 'Call the police, please' },
    ],
  },
]
