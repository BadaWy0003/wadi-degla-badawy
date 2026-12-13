// The automatic reply email's texts (followup.service.js), 12 languages. English and Arabic can
// be changed in the admin panel (Website → Automatic reply email); the other 10 languages keep
// these until the client changes that English text, then show the new English.
// {name}: the visitor's first name; {what}: the request type; {days}, {from}, {to}: the office
// days and hours from the admin panel's Company facts (block `company`).

// {name} / {what}: the request type. Texts follow the website's own wording.
const T = {
  en: {
    subject: 'We received your request – Wadi Degla',
    hello: 'Hello {name},',
    helloAnon: 'Hello,',
    got: 'Thank you for contacting Wadi Degla. We received your {what} and our export team will reply by email as soon as possible.',
    contact: 'Your message',
    sample: 'sample request',
    quote: 'quote request',
    hours: 'Our office hours are {days}, {from}–{to} (Cairo time).',
    wa: 'For a faster answer you can also message us on WhatsApp:',
    bye: 'Best regards,',
    team: 'Wadi Degla export team',
    auto: 'This is an automatic confirmation; you can reply to this email if you want to add anything.',
  },
  ar: {
    subject: 'استلمنا طلبك – وادي دجلة',
    hello: 'مرحبًا {name}،',
    helloAnon: 'مرحبًا،',
    got: 'شكرًا لتواصلك مع وادي دجلة. استلمنا {what} وسيرد عليك فريق التصدير بالبريد الإلكتروني في أقرب وقت.',
    contact: 'رسالتك',
    sample: 'طلب العينة',
    quote: 'طلب عرض السعر',
    hours: 'مواعيد العمل {days}، من {from} إلى {to} (بتوقيت القاهرة).',
    wa: 'وللرد بشكل أسرع يمكنك مراسلتنا على واتساب:',
    bye: 'مع أطيب التحيات،',
    team: 'فريق التصدير – وادي دجلة',
    auto: 'هذه رسالة تأكيد تلقائية، ويمكنك الرد عليها إذا أردت إضافة أي شيء.',
  },
  fr: {
    subject: 'Nous avons reçu votre demande – Wadi Degla',
    hello: 'Bonjour {name},',
    helloAnon: 'Bonjour,',
    got: 'Merci d’avoir contacté Wadi Degla. Nous avons reçu {what} et notre équipe export vous répondra par e-mail dès que possible.',
    contact: 'votre message',
    sample: 'votre demande d’échantillon',
    quote: 'votre demande de devis',
    hours: 'Nos bureaux sont ouverts {days}, de {from} à {to} (heure du Caire).',
    wa: 'Pour une réponse plus rapide, écrivez-nous aussi sur WhatsApp :',
    bye: 'Cordialement,',
    team: 'L’équipe export de Wadi Degla',
    auto: 'Ceci est une confirmation automatique ; vous pouvez répondre à cet e-mail pour ajouter une information.',
  },
  es: {
    subject: 'Hemos recibido su solicitud – Wadi Degla',
    hello: 'Hola {name}:',
    helloAnon: 'Hola:',
    got: 'Gracias por contactar con Wadi Degla. Hemos recibido {what} y nuestro equipo de exportación le responderá por correo lo antes posible.',
    contact: 'su mensaje',
    sample: 'su solicitud de muestra',
    quote: 'su solicitud de presupuesto',
    hours: 'Nuestro horario es {days}, de {from} a {to} (hora de El Cairo).',
    wa: 'Para una respuesta más rápida, también puede escribirnos por WhatsApp:',
    bye: 'Saludos cordiales,',
    team: 'Equipo de exportación de Wadi Degla',
    auto: 'Esta es una confirmación automática; puede responder a este correo si desea añadir algo.',
  },
  de: {
    subject: 'Wir haben Ihre Anfrage erhalten – Wadi Degla',
    hello: 'Hallo {name},',
    helloAnon: 'Hallo,',
    got: 'Vielen Dank für Ihre Nachricht an Wadi Degla. Wir haben {what} erhalten, und unser Exportteam antwortet Ihnen so bald wie möglich per E-Mail.',
    contact: 'Ihre Nachricht',
    sample: 'Ihre Musteranfrage',
    quote: 'Ihre Angebotsanfrage',
    hours: 'Unsere Bürozeiten: {days}, {from}–{to} Uhr (Kairoer Zeit).',
    wa: 'Für eine schnellere Antwort schreiben Sie uns auch gern auf WhatsApp:',
    bye: 'Mit freundlichen Grüßen',
    team: 'Ihr Exportteam von Wadi Degla',
    auto: 'Dies ist eine automatische Bestätigung; Sie können auf diese E-Mail antworten, um etwas zu ergänzen.',
  },
  it: {
    subject: 'Abbiamo ricevuto la sua richiesta – Wadi Degla',
    hello: 'Buongiorno {name},',
    helloAnon: 'Buongiorno,',
    got: 'Grazie per aver contattato Wadi Degla. Abbiamo ricevuto {what} e il nostro team export le risponderà via e-mail il prima possibile.',
    contact: 'il suo messaggio',
    sample: 'la sua richiesta di campione',
    quote: 'la sua richiesta di preventivo',
    hours: 'Il nostro orario è {days}, {from}–{to} (ora del Cairo).',
    wa: 'Per una risposta più rapida può scriverci anche su WhatsApp:',
    bye: 'Cordiali saluti,',
    team: 'Il team export di Wadi Degla',
    auto: 'Questa è una conferma automatica; può rispondere a questa e-mail per aggiungere qualcosa.',
  },
  ro: {
    subject: 'Am primit solicitarea dvs. – Wadi Degla',
    hello: 'Bună ziua, {name},',
    helloAnon: 'Bună ziua,',
    got: 'Vă mulțumim că ați contactat Wadi Degla. Am primit {what}, iar echipa noastră de export vă va răspunde pe e-mail cât mai curând.',
    contact: 'mesajul dvs.',
    sample: 'cererea dvs. de mostră',
    quote: 'cererea dvs. de ofertă',
    hours: 'Programul nostru este {days}, {from}–{to} (ora Cairo).',
    wa: 'Pentru un răspuns mai rapid ne puteți scrie și pe WhatsApp:',
    bye: 'Cu stimă,',
    team: 'Echipa de export Wadi Degla',
    auto: 'Aceasta este o confirmare automată; puteți răspunde la acest e-mail dacă doriți să adăugați ceva.',
  },
  ko: {
    subject: '요청을 접수했습니다 – Wadi Degla',
    hello: '{name}님, 안녕하세요.',
    helloAnon: '안녕하세요.',
    got: 'Wadi Degla에 연락해 주셔서 감사합니다. {what}을(를) 접수했으며, 수출팀이 가능한 한 빨리 이메일로 답변드리겠습니다.',
    contact: '보내주신 메시지',
    sample: '샘플 요청',
    quote: '견적 요청',
    hours: '근무 시간은 {days}, {from}–{to}(카이로 시간)입니다.',
    wa: '더 빠른 답변을 원하시면 WhatsApp으로도 연락 주세요:',
    bye: '감사합니다.',
    team: 'Wadi Degla 수출팀',
    auto: '자동 확인 메일입니다. 추가할 내용이 있으면 이 메일에 회신해 주세요.',
  },
  sq: {
    subject: 'Kërkesa juaj u mor – Wadi Degla',
    hello: 'Përshëndetje {name},',
    helloAnon: 'Përshëndetje,',
    got: 'Faleminderit që kontaktuat Wadi Degla. E morëm {what} dhe ekipi ynë i eksportit do t’ju përgjigjet me e-mail sa më shpejt.',
    contact: 'mesazhin tuaj',
    sample: 'kërkesën tuaj për mostër',
    quote: 'kërkesën tuaj për ofertë',
    hours: 'Orari ynë është {days}, {from}–{to} (ora e Kajros).',
    wa: 'Për një përgjigje më të shpejtë mund të na shkruani edhe në WhatsApp:',
    bye: 'Me respekt,',
    team: 'Ekipi i eksportit Wadi Degla',
    auto: 'Ky është një konfirmim automatik; mund t’i përgjigjeni këtij e-maili nëse doni të shtoni diçka.',
  },
  ru: {
    subject: 'Мы получили ваш запрос – Wadi Degla',
    hello: 'Здравствуйте, {name}!',
    helloAnon: 'Здравствуйте!',
    got: 'Спасибо, что обратились в Wadi Degla. Мы получили {what}, и наш экспортный отдел ответит вам по электронной почте как можно скорее.',
    contact: 'ваше сообщение',
    sample: 'ваш запрос образца',
    quote: 'ваш запрос цены',
    hours: 'Мы работаем {days}, {from}–{to} (по каирскому времени).',
    wa: 'Чтобы получить ответ быстрее, напишите нам также в WhatsApp:',
    bye: 'С уважением,',
    team: 'Экспортный отдел Wadi Degla',
    auto: 'Это автоматическое подтверждение; вы можете ответить на это письмо, если хотите что-то добавить.',
  },
  ja: {
    subject: 'お問い合わせを受け付けました – Wadi Degla',
    hello: '{name} 様',
    helloAnon: 'お客様',
    got: 'Wadi Degla にお問い合わせいただきありがとうございます。{what}を受け付けました。輸出チームよりできるだけ早くメールでご返信いたします。',
    contact: 'メッセージ',
    sample: 'サンプルのご依頼',
    quote: 'お見積りのご依頼',
    hours: '営業時間は{days}、{from}〜{to}（カイロ時間）です。',
    wa: 'お急ぎの場合は WhatsApp でもご連絡いただけます：',
    bye: 'よろしくお願いいたします。',
    team: 'Wadi Degla 輸出チーム',
    auto: 'これは自動送信の確認メールです。追加のご連絡はこのメールに返信してください。',
  },
  zh: {
    subject: '我们已收到您的请求 – Wadi Degla',
    hello: '{name}，您好：',
    helloAnon: '您好：',
    got: '感谢您联系 Wadi Degla。我们已收到您的{what}，我们的出口团队会尽快通过电子邮件回复您。',
    contact: '留言',
    sample: '样品申请',
    quote: '询价请求',
    hours: '我们的工作时间为{days} {from}–{to}（开罗时间）。',
    wa: '如需更快回复，也可以通过 WhatsApp 联系我们：',
    bye: '此致',
    team: 'Wadi Degla 出口团队',
    auto: '这是一封自动确认邮件；如需补充信息，请直接回复此邮件。',
  },
};


// Week days (Sat first, like the admin panel), in the form each language's range needs.
const DAY_CODES = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const same = (list) => ({ from: list, to: list });
const DAYS = {
  en: same(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']),
  ar: same(['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']),
  fr: same(['samedi', 'dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi']),
  es: same(['sábado', 'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes']),
  de: same(['Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']),
  it: same(['sabato', 'domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì']),
  ro: same(['sâmbătă', 'duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri']),
  ko: same(['토요일', '일요일', '월요일', '화요일', '수요일', '목요일', '금요일']),
  sq: {
    from: ['e shtunë', 'e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte'],
    to: ['të shtunë', 'të dielë', 'të hënë', 'të martë', 'të mërkurë', 'të enjte', 'të premte'],
  },
  ru: {
    from: ['субботы', 'воскресенья', 'понедельника', 'вторника', 'среды', 'четверга', 'пятницы'],
    to: ['субботу', 'воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу'],
  },
  ja: same(['土曜日', '日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日']),
  zh: same(['周六', '周日', '周一', '周二', '周三', '周四', '周五']),
};
const RANGE = {
  en: '{first} to {last}',
  ar: 'من {first} إلى {last}',
  fr: 'du {first} au {last}',
  es: 'de {first} a {last}',
  de: '{first} bis {last}',
  it: 'da {first} a {last}',
  ro: 'de {first} până {last}',
  ko: '{first}~{last}',
  sq: '{first} deri {last}',
  ru: 'с {first} по {last}',
  ja: '{first}〜{last}',
  zh: '{first}至{last}',
};
const LIST_SEP = { ar: '، ', ja: '、', zh: '、' };

// "Saturday to Thursday" (a run of days), else the days listed.
const daysText = (lang, codes) => {
  const idx = DAY_CODES.map((c, i) => (codes.includes(c) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return '';
  const names = DAYS[lang] || DAYS.en;
  // a run can wrap around the week end (e.g. Thu–Sun); find where it starts
  const start = idx.find((i) => !idx.includes((i + 6) % 7));
  const run = start === undefined ? idx : Array.from({ length: idx.length }, (_, k) => (start + k) % 7);
  const isRun = start !== undefined && run.every((i) => idx.includes(i));
  if (idx.length === 1) return names.from[idx[0]];
  if (isRun) return (RANGE[lang] || RANGE.en).replace('{first}', names.from[run[0]]).replace('{last}', names.to[run[run.length - 1]]);
  return idx.map((i) => names.from[i]).join(LIST_SEP[lang] || ', ');
};
const timeText = (lang, h) => {
  const hh = Math.floor(h);
  const mm = String(Math.round((h - hh) * 60)).padStart(2, '0');
  return lang === 'fr' ? `${hh}h${mm}` : `${hh}:${mm}`;
};

// The fields the client edits (admin panel), in order.
const EDITABLE = ['subject', 'hello', 'helloAnon', 'got', 'contact', 'sample', 'quote', 'hours', 'wa', 'bye', 'team', 'auto'];

module.exports = { T, EDITABLE, daysText, timeText };
