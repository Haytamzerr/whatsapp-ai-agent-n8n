# Agent IA WhatsApp avec n8n et Gemini (gratuit, auto-hébergé)

[Français](#français) | [English](#english)

---

## Français

Un agent qui répond aux clients sur le **vrai numéro WhatsApp Business** d'une entreprise, 24 h sur 24, dans la langue du client (darija, arabe, français...), y compris les **messages vocaux**. Quand le client est prêt à acheter, il **passe la main à un conseiller humain** et lui envoie une fiche résumée sur WhatsApp.

Il a été construit pour une agence de voyages au Maroc et tourne en production. Ce dépôt en est la version générique, sans aucune donnée réelle.

### Ce qu'il fait

- Répond seulement avec les informations que vous lui donnez (**zéro invention** de prix, de dates ou de services).
- Comprend les messages vocaux (transcription par Gemini).
- Envoie les affiches ou images de vos offres quand le client les demande.
- Donne des liens vers votre site, sans jamais inventer d'URL.
- Pose les bonnes questions une par une, puis alerte le conseiller avec un résumé (nom, numéro, offre, nombre de personnes, ville, raison).
- Sait si l'entreprise est ouverte et dit au client quand il sera rappelé (calculé par le code, pas par l'IA).
- **Coexistence** : l'équipe garde l'application WhatsApp Business sur le téléphone. Dès qu'un humain répond à un client, l'agent se tait 12 h pour ce client.
- Sécurité : signature des webhooks Meta vérifiée (HMAC SHA-256), anti-doublon, protection contre les tentatives de manipulation du prompt, aucun secret dans le workflow.

### Architecture

```
Client WhatsApp
     |
WhatsApp Cloud API (Meta)  --webhook HTTPS-->  Caddy  -->  n8n
                                                          |
     Lire le message (signature, anti-doublon, pause si humain)
     Vocal ? --> téléchargement --> transcription Gemini
     Agent IA (Gemini + prompt système + mémoire par client)
     Preparer la reponse (le code retire les balises, applique les règles)
     Envoyer la réponse / l'affiche  -->  Passage de main ? --> alerte au conseiller
```

Principe central : **le modèle de langage fait le langage, le code fait les règles**. L'IA rédige et signale ses intentions avec des balises (`[HANDOVER: ...]`, `[IMAGE: ...]`, `[QUESTION_SANS_REPONSE: ...]`) ; le code les lit, décide et agit.

### Stack (coût 0)

| Élément | Choix |
|---|---|
| Serveur | Oracle Cloud Always Free (ARM, 2 OCPU, 12 Go) |
| HTTPS | Caddy + Let's Encrypt, domaine gratuit sslip.io possible |
| Orchestration | n8n auto-hébergé (Docker) |
| IA | Google Gemini, offre gratuite (modèle Flash-Lite) |
| Messagerie | WhatsApp Cloud API, en coexistence via Tech Provider |

Seule l'alerte au conseiller (modèle WhatsApp) est facturée par Meta, quelques centimes.

### Contenu du dépôt

| Chemin | Rôle |
|---|---|
| `server/` | `docker-compose.yml`, `Caddyfile`, `.env.example`, dossier `affiches/` |
| `n8n/workflow.json` | Le workflow complet à importer dans n8n |
| `n8n/code/` | Le code JavaScript des noeuds principaux, commenté |
| `prompts/system_prompt_template.md` | Le prompt système à remplir avec vos informations |
| `prompts/exemple_agence_fictive.md` | Un exemple rempli, pour une entreprise fictive |
| `meta/` | Modèle d'alerte WhatsApp et politique de confidentialité à adapter |
| `docs/guide_fr.md` | Le guide d'installation pas à pas |

### Démarrer

Suivez **[docs/guide_fr.md](docs/guide_fr.md)**. En résumé :

1. Un serveur avec Docker, puis `cp server/.env.example server/.env`, remplir, `docker compose up -d`.
2. Importer `n8n/workflow.json`, coller votre prompt, ajouter la clé Gemini.
3. Créer l'app Meta, brancher le webhook, tester avec le numéro de test.
4. Pour garder votre numéro existant : vérification de l'entreprise, statut Tech Provider, contrôle de l'app, puis inscription en coexistence.

### À savoir avant de commencer

- Chaque entreprise doit avoir **sa propre app Meta**, sa vérification d'entreprise et son contrôle de l'app. Ce dépôt ne peut pas les faire à votre place.
- Les délais Meta (vérification, contrôle de l'app) vont de quelques heures à quelques jours.
- L'agent ne sait que ce que vous écrivez dans la section CONNAISSANCES du prompt. Mettez-la à jour à chaque changement de prix ou d'offre.
- Respectez les règles de WhatsApp Business et la loi sur les données personnelles de votre pays. Adaptez la politique de confidentialité.

### Licence

MIT. Voir [LICENSE](LICENSE).

---

## English

An AI agent that answers customers on a business's **real WhatsApp Business number**, 24/7, in the customer's language (Moroccan Darija, Arabic, French...), including **voice notes**. When the customer is ready to buy, it **hands over to a human advisor** and sends them a summary on WhatsApp.

It was built for a travel agency in Morocco and runs in production. This repository is the generic version, with no real data.

### Features

- Answers only from the information you give it (**zero hallucination** on prices, dates or services).
- Understands voice notes (transcribed by Gemini).
- Sends your offer posters or images on request.
- Links to your website without ever inventing URLs.
- Asks qualifying questions one at a time, then alerts the advisor with a summary.
- Knows business hours and tells the customer when they will be called back (computed in code, not by the LLM).
- **Coexistence**: the team keeps the WhatsApp Business app on the phone. As soon as a human replies to a customer, the agent stays silent for that customer for 12 hours.
- Security: Meta webhook signature check (HMAC SHA-256), de-duplication, prompt-injection resistance, no secrets in the workflow.

### Core idea

**The LLM handles language, the code handles rules.** The model writes the reply and signals intent with tags (`[HANDOVER: ...]`, `[IMAGE: ...]`, `[QUESTION_SANS_REPONSE: ...]`); deterministic code parses them, decides and acts.

### Stack (zero cost)

Oracle Cloud Always Free (ARM), Docker, Caddy (automatic HTTPS), self-hosted n8n, Google Gemini free tier, WhatsApp Cloud API in coexistence mode (Tech Provider). Only the advisor alert (a WhatsApp template message) is billed by Meta, a few cents.

### Getting started

Follow **[docs/guide_en.md](docs/guide_en.md)**. Node names, prompt and comments are in French; the prompt template is easy to translate.

### Before you start

- Every business needs **its own Meta app**, business verification and App Review. This repository cannot do those for you.
- Meta review times range from a few hours to a few days.
- The agent only knows what you write in the KNOWLEDGE section of the prompt.
- Follow WhatsApp Business policies and your local data-protection law.

### License

MIT. See [LICENSE](LICENSE).
