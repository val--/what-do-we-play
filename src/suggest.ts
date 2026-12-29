// The "Suggest a game" page: a form whose answers reach the owner by email through Formspree.
// The site has no server of its own, so the form posts to Formspree, which forwards each answer.
// Field names and option values stay in English in every language, so every email reads the same.
import { SITES, CONTACT, type Locale } from './i18n';

// Address the form posts to, given by Formspree when the form is created there.
export const FORM_ACTION = 'https://formspree.io/f/mqpbwyvb';

const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;

const SLUGS: Record<Locale, string> = { en: 'suggest-a-game', fr: 'proposer-un-jeu', es: 'proponer-un-juego' };
export const suggestPath = (locale: Locale) => `${SITES[locale].prefix}/${SLUGS[locale]}/`;

type Choice = [value: string, label: string];
type Suggest = {
  title: string; lead: string; rules: string; other: string;
  name: string; url: string; players: string; playersHint: string;
  phone: string; phoneChoices: Choice[];
  account: string; accountChoices: Choice[];
  price: string; priceChoices: Choice[];
  languages: string; languagesHint: string;
  about: string; maker: string; email: string; privacy: string;
  pick: string; send: string; sending: string; sent: string; failed: string;
};

export const suggest: Record<Locale, Suggest> = {
  en: {
    title: 'Suggest a game',
    lead: 'You made a browser game to play together, or you found one you like? Tell us about it here.',
    rules: 'What we look for: several people playing at the same time, in a web browser, with nothing to install. Each game is tried before it is added.',
    other: `To report a mistake or ask for a page to be removed, write to ${mail}.`,
    name: 'Name of the game', url: 'Link to the game',
    players: 'Number of players', playersHint: 'e.g. 2 to 8',
    phone: 'Can it be played on a phone?', phoneChoices: [['yes', 'Yes'], ['no', 'No'], ['not sure', 'Not sure']],
    account: 'Do players need an account to play together?', accountChoices: [['no', 'No'], ['host only', 'Only the host'], ['yes', 'Yes, everyone']],
    price: 'Price', priceChoices: [['free', 'Free'], ['free with paid extras', 'Free, with paid extras'], ['paid', 'Paid']],
    languages: 'Languages of the game', languagesHint: 'e.g. English, French',
    about: 'In a few sentences, how does a game go?',
    maker: 'I made this game, or I work on it',
    email: 'Your email address, for the reply',
    privacy: 'Your address is only used to reply to you. The form is sent through Formspree.',
    pick: 'Choose…', send: 'Send', sending: 'Sending…',
    sent: 'Thanks, your suggestion has been sent.',
    failed: `It did not go through. Please try again, or write to ${mail}.`,
  },
  fr: {
    title: 'Proposer un jeu',
    lead: 'Vous avez créé un jeu à plusieurs dans le navigateur, ou vous en avez trouvé un qui vous plaît ? Présentez-le ici.',
    rules: "Ce que nous cherchons : plusieurs personnes qui jouent en même temps, dans un navigateur, sans rien installer. Chaque jeu est essayé avant d'être ajouté.",
    other: `Pour signaler une erreur ou demander le retrait d'une fiche, écrivez à ${mail}.`,
    name: 'Nom du jeu', url: 'Lien vers le jeu',
    players: 'Nombre de joueurs', playersHint: 'par ex. 2 à 8',
    phone: 'Peut-on y jouer sur téléphone ?', phoneChoices: [['yes', 'Oui'], ['no', 'Non'], ['not sure', 'Je ne sais pas']],
    account: 'Faut-il un compte pour jouer ensemble ?', accountChoices: [['no', 'Non'], ['host only', "Seulement pour l'hôte"], ['yes', 'Oui, pour tout le monde']],
    price: 'Prix', priceChoices: [['free', 'Gratuit'], ['free with paid extras', 'Gratuit, avec des options payantes'], ['paid', 'Payant']],
    languages: 'Langues du jeu', languagesHint: 'par ex. anglais, français',
    about: 'En quelques phrases, comment se passe une partie ?',
    maker: "J'ai créé ce jeu, ou je travaille dessus",
    email: 'Votre adresse e-mail, pour la réponse',
    privacy: 'Votre adresse sert seulement à vous répondre. Le formulaire passe par Formspree.',
    pick: 'Choisir…', send: 'Envoyer', sending: 'Envoi…',
    sent: 'Merci, votre proposition a bien été envoyée.',
    failed: `L'envoi n'a pas marché. Réessayez, ou écrivez à ${mail}.`,
  },
  es: {
    title: 'Proponer un juego',
    lead: '¿Has creado un juego para jugar en grupo desde el navegador, o has encontrado uno que te gusta? Preséntalo aquí.',
    rules: 'Lo que buscamos: varias personas jugando a la vez, en un navegador, sin instalar nada. Cada juego se prueba antes de añadirlo.',
    other: `Para avisar de un error o pedir que se retire una ficha, escribe a ${mail}.`,
    name: 'Nombre del juego', url: 'Enlace al juego',
    players: 'Número de jugadores', playersHint: 'p. ej. de 2 a 8',
    phone: '¿Se puede jugar en el móvil?', phoneChoices: [['yes', 'Sí'], ['no', 'No'], ['not sure', 'No lo sé']],
    account: '¿Hace falta una cuenta para jugar juntos?', accountChoices: [['no', 'No'], ['host only', 'Solo el anfitrión'], ['yes', 'Sí, todos']],
    price: 'Precio', priceChoices: [['free', 'Gratis'], ['free with paid extras', 'Gratis, con extras de pago'], ['paid', 'De pago']],
    languages: 'Idiomas del juego', languagesHint: 'p. ej. inglés, español',
    about: 'En pocas frases, ¿cómo es una partida?',
    maker: 'He creado este juego, o trabajo en él',
    email: 'Tu correo electrónico, para la respuesta',
    privacy: 'Tu dirección solo se usa para responderte. El formulario se envía a través de Formspree.',
    pick: 'Elegir…', send: 'Enviar', sending: 'Enviando…',
    sent: 'Gracias, tu propuesta se ha enviado.',
    failed: `No se ha podido enviar. Vuelve a intentarlo o escribe a ${mail}.`,
  },
};
