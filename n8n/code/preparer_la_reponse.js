// Noeud "Preparer la reponse" (Code, JavaScript, Run Once for All Items)
// Entree : sortie de l'AI Agent ($json.output)
const sortie = $input.first().json.output || '';
const client = $('Lire le message').first().json;
const NUMERO_CONSEILLER = $env.ADVISOR_NUMBER; // defini dans server/.env

// 1. Texte propre pour le client (on retire les balises internes)
let reponse = sortie.replace(/\[(HANDOVER|QUESTION_SANS_REPONSE|IMAGE)[^\]]*\]/g, '').trim();

// 1b. Affiche a envoyer ? balise [IMAGE: identifiant]
// Une entree par image deposee dans server/affiches/ (identifiant: nom du fichier)
const BASE = $env.PUBLIC_BASE_URL + '/affiches/';
const AFFICHES = {
  programme_1: BASE + 'programme_1.jpg',
  programme_2: BASE + 'programme_2.jpg',
  programme_3: BASE + 'programme_3.jpg'
};
const im = sortie.match(/\[IMAGE:\s*([a-z_]+)\s*\]/);
const image_url = im && AFFICHES[im[1]] ? AFFICHES[im[1]] : null;

// 2. Question sans reponse (pour enrichir la base plus tard)
const q = sortie.match(/\[QUESTION_SANS_REPONSE:([^\]]*)\]/);
const question_sans_reponse = q ? q[1].trim() : null;

// 3. Passage de main ?
const h = sortie.match(/\[HANDOVER:([^\]]*)\]/);
let handover = false;
let alerte = null;

if (h) {
  // 3a. Une seule alerte par client toutes les 12 h
  const memoire = $getWorkflowStaticData('global');
  memoire.alertes = memoire.alertes || {};
  const maintenant = Date.now();
  const derniere = memoire.alertes[client.wa_id] || 0;
  if (maintenant - derniere > 12 * 3600 * 1000) {
    handover = true;
    memoire.alertes[client.wa_id] = maintenant;
  }

  // 3b. Agence ouverte ? (calcul par le code, pas par l'IA)
  // A ADAPTER : fuseau horaire, jours et heures d'ouverture, et la phrase ajoutee au client (ici en darija)
  const ici = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Casablanca' }));
  const jour = ici.getDay(); // 0 = dimanche ... 6 = samedi
  const heure = ici.getHours() + ici.getMinutes() / 60;
  const ouvert = (jour >= 1 && jour <= 5 && heure >= 9 && heure < 19) ||
                 (jour === 6 && heure >= 9 && heure < 14);

  if (!ouvert) {
    const noms = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    let quand;
    if (jour >= 1 && jour <= 6 && heure < 9) {
      quand = 'اليوم مع 9 ديال الصباح';
    } else {
      let d = (jour + 1) % 7, ecart = 1;
      while (d === 0) { d = (d + 1) % 7; ecart++; }
      quand = ecart === 1 ? 'غدا مع 9 ديال الصباح' : 'نهار ' + noms[d] + ' مع 9 ديال الصباح';
    }
    reponse += '\n\nالوكالة دابا مسدودة، المستشار غادي يتاصل بيك ' + quand + ' إن شاء الله.';
  }

  // 3c. Message d'alerte (modele WhatsApp alerte_client_chaud)
  const p = h[1].split('|').map(s => s.trim());
  const propre = v => (v && v !== '?' ? String(v) : '-').replace(/[\n\t]+/g, ' ').replace(/ {4,}/g, ' ').slice(0, 200);
  const valeurs = [
    propre(p[5] || client.nom),       // {{1}} nom
    client.wa_id,                     // {{2}} numero
    propre(p[2]),                     // {{3}} programme
    propre(p[1]),                     // {{4}} personnes
    propre(p[3]),                     // {{5}} chambre
    propre(p[4]),                     // {{6}} ville
    propre(p[0])                      // {{7}} raison
  ];
  alerte = {
    messaging_product: 'whatsapp',
    to: NUMERO_CONSEILLER,
    type: 'template',
    template: {
      name: 'alerte_client_chaud',
      language: { code: 'fr' },
      components: [{ type: 'body', parameters: valeurs.map(t => ({ type: 'text', text: t })) }]
    }
  };
}

return [{ json: {
  wa_id: client.wa_id,
  reponse,
  image_url,
  handover,
  alerte,
  question_sans_reponse
}}];
