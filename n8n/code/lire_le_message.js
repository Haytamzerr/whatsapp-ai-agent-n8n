// Lire le message v2 : signature Meta + anti-doublon + pause du bot quand un conseiller repond depuis le telephone (coexistence)
const crypto = require('crypto');
const brut = await this.helpers.getBinaryDataBuffer(0, 'data');
const headers = $('Webhook').first().json.headers || {};
const recue = headers['x-hub-signature-256'] || '';
const attendue = 'sha256=' + crypto.createHmac('sha256', $env.META_APP_SECRET).update(brut).digest('hex');
if (recue.length !== attendue.length || !crypto.timingSafeEqual(Buffer.from(recue), Buffer.from(attendue))) { return []; }
const body = JSON.parse(brut.toString('utf8'));
const change = body?.entry?.[0]?.changes?.[0] || {};
const value = change.value || {};
const memoire = $getWorkflowStaticData('global');
memoire.vus = memoire.vus || {};
memoire.pause = memoire.pause || {};
const maintenant = Date.now();
const PAUSE_MS = 12 * 3600 * 1000; // le bot se tait 12 h apres une reponse humaine

// 1. Un conseiller a repondu depuis l'application WhatsApp Business : on met le bot en pause pour ce client
if (change.field === 'smb_message_echoes') {
  for (const e of (value.message_echoes || [])) { if (e.to) memoire.pause[e.to] = maintenant; }
  return [];
}

const msg = value.messages?.[0];
if (!msg) return [];
for (const id in memoire.vus) { if (maintenant - memoire.vus[id] > 48*3600*1000) delete memoire.vus[id]; }
if (memoire.vus[msg.id]) return [];
memoire.vus[msg.id] = maintenant;

// 2. Client en pause (un humain s'en occupe) : le bot ne repond pas
for (const n in memoire.pause) { if (maintenant - memoire.pause[n] > PAUSE_MS) delete memoire.pause[n]; }
if (memoire.pause[msg.from]) return [];

const contact = value.contacts?.[0] || {};
let texte = '';
if (msg.type === 'text') texte = msg.text.body;
else if (msg.type !== 'audio') texte = '[Le client a envoye un message de type ' + msg.type + ' que tu ne peux pas voir. Reponds en darija que tu ne peux pas ouvrir ce type de message ici et demande-lui d ecrire sa question.]';
return [{ json: { wa_id: msg.from, nom: contact.profile?.name || '', message_id: msg.id, type: msg.type, texte, audio_id: msg.audio?.id || null, ctwa_clid: msg.referral?.ctwa_clid || null, phone_number_id: value.metadata?.phone_number_id } }];
