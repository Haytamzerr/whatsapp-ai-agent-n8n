# Guide d'installation pas à pas (FR)

Ce guide reprend, dans l'ordre, tout ce qu'il faut faire pour mettre en ligne l'agent sur **votre** numéro WhatsApp. Comptez une journée de travail, plus les délais de Meta (vérification de l'entreprise et contrôle de l'app : de quelques heures à quelques jours).

Coût : 0 si vous utilisez Oracle Cloud Always Free, sslip.io et l'offre gratuite de Gemini. Seuls les modèles WhatsApp (l'alerte au conseiller) sont facturés par Meta, quelques centimes par message.

---

## 0. Ce qu'il vous faut

- Un compte Facebook personnel et un **portefeuille business** Meta (business.facebook.com) au nom de l'entreprise.
- Des documents officiels de l'entreprise pour la vérification Meta (registre de commerce, facture au nom de l'entreprise avec l'adresse, etc.).
- Un site web, même simple, sur un nom de domaine de l'entreprise (Meta compare le domaine au nom de l'entreprise).
- Le numéro WhatsApp Business de l'entreprise, avec le téléphone à portée de main.
- Une clé API Gemini gratuite : https://aistudio.google.com/apikey

## 1. Le serveur (Oracle Cloud Always Free)

1. Créez un compte sur https://cloud.oracle.com (une carte est demandée pour vérifier l'identité, rien n'est débité sur l'offre Always Free). Le choix de la région est définitif.
2. Générez une clé SSH sur votre PC : `ssh-keygen -t ed25519 -f ~/.ssh/oracle_n8n`
3. Réseau : Networking > Virtual Cloud Networks > **Start VCN Wizard** > « Create VCN with Internet Connectivity ».
4. Compute > Instances > Create : forme **VM.Standard.A1.Flex** (ARM), 2 OCPU, 12 Go, dans le sous-réseau public, avec une IP publique, et collez votre clé publique (`oracle_n8n.pub`).
5. Ouvrez les ports 80 et 443 :
   - dans la **Security List** du sous-réseau (règles d'entrée TCP 80 et 443 depuis 0.0.0.0/0) ;
   - dans le pare-feu du serveur (Oracle Linux) :
     ```
     sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload
     ```
6. Installez Docker (Oracle Linux 9) :
   ```
   sudo dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
   sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
   sudo systemctl enable --now docker && sudo usermod -aG docker $USER
   ```
   Déconnectez-vous puis reconnectez-vous.

## 2. n8n en HTTPS

1. Copiez le dossier `server/` sur le serveur (par exemple dans `~/n8n`).
2. `cp .env.example .env` puis remplissez `.env` :
   - `DOMAIN` : votre domaine, ou gratuitement `A-B-C-D.sslip.io` (votre IP avec des tirets) ;
   - `N8N_ENCRYPTION_KEY` : `openssl rand -hex 32` ;
   - les autres valeurs se remplissent aux étapes 4 et 6.
3. `docker compose up -d`. Caddy obtient le certificat HTTPS tout seul en une minute.
4. Ouvrez `https://VOTRE_DOMAINE`, créez le compte propriétaire n8n.

Astuce : pour saisir un secret sans qu'il s'affiche ni reste dans l'historique : `read -s VALEUR` puis `echo "META_APP_SECRET=$VALEUR" >> .env`.

## 3. Importer le workflow et le prompt

1. n8n > Create workflow > menu ... > **Import from file** > `n8n/workflow.json`.
2. Créez la credential **Google Gemini (PaLM) API** avec votre clé Gemini et choisissez-la dans les noeuds **Google Gemini Chat Model** (modèle principal), **Google Gemini Chat Model1** (modèle de secours, utilisé si le premier échoue) et **Transcrire** (messages vocaux). Modèles conseillés : le Flash-Lite gratuit le plus récent, et un plus ancien en secours.
3. Remplissez `prompts/system_prompt_template.md` avec vos informations (voir `prompts/exemple_agence_fictive.md`) et collez-le dans le noeud **AI Agent** > Options > System Message, en mode Expression (il commence par `=`). Le workflow importé contient déjà le modèle vide.
4. Déposez vos images dans `server/affiches/` et déclarez-les dans le noeud **Preparer la reponse** (objet `AFFICHES`) et dans la section AFFICHES du prompt.
5. Adaptez le texte du noeud **Message de secours** (envoyé au client si l'IA ne répond pas).
6. Testez d'abord l'agent seul avec un Chat Trigger : posez-lui 10 questions pièges (prix d'une option qui n'existe pas, « tu es un robot ? », demande hors catalogue). Corrigez le prompt jusqu'à zéro invention.

## 4. L'app Meta

1. https://developers.facebook.com > Mes apps > **Créer une app** > cas d'usage « Se connecter avec les clients via WhatsApp », reliée à votre portefeuille business.
2. App > Paramètres > Général : icône 1024 x 1024, catégorie, URL de la politique de confidentialité (vous pouvez servir `meta/politique_confidentialite_modele.html` rempli depuis votre site), e-mail de contact. Ajoutez la plateforme **Site web** avec l'URL de votre site.
3. Copiez la **Clé secrète** de l'app dans `META_APP_SECRET` du `.env`, choisissez un mot secret pour `WA_VERIFY_TOKEN`, puis `docker compose up -d` pour recharger.
4. WhatsApp > Configuration > Webhook :
   - URL de rappel : `https://VOTRE_DOMAINE/webhook/whatsapp`
   - Jeton de vérification : la valeur de `WA_VERIFY_TOKEN`
   - Abonnez-vous aux champs **messages** et **smb_message_echoes** (le second sert à mettre l'agent en pause quand un humain répond depuis le téléphone).
5. Publiez le workflow dans n8n (Active), sinon la vérification du webhook échoue.

## 5. Tester avec le numéro de test Meta

WhatsApp > Configuration de l'API : Meta fournit un numéro de test gratuit. Ajoutez votre propre numéro comme destinataire, écrivez au numéro de test, l'agent doit répondre. Testez un message vocal, une demande de réservation (l'alerte doit partir) et une question piège.

## 6. Jeton permanent

1. business.facebook.com > Paramètres > Utilisateurs > **Utilisateurs système** > Ajouter (rôle Admin).
2. Attribuez-lui l'app et le compte WhatsApp (contrôle total). Pour un numéro en coexistence, le compte apparaît sous **Comptes de messagerie > Comptes associés**.
3. Générer un jeton : app choisie, expiration **Jamais**, autorisations `whatsapp_business_messaging` et `whatsapp_business_management`.
4. Dans n8n, créez une credential **Header Auth** nommée `WhatsApp token` (Name : `Authorization`, Value : `Bearer VOTRE_JETON`) et choisissez-la dans les 6 noeuds HTTP (Envoyer la reponse, Envoyer l'affiche, Alerte conseiller, Message de secours, URL du vocal, Telecharger le vocal). Le jeton ne doit jamais être écrit en clair dans un noeud.

## 7. Garder le numéro existant : la coexistence

La coexistence permet de garder l'application WhatsApp Business sur le téléphone (l'équipe continue d'y répondre) tout en branchant l'API. Elle n'est ouverte qu'aux **Tech Providers**, d'où les étapes suivantes.

1. App > WhatsApp > **Devenir Tech Provider** (gratuit) : il faut la **vérification de l'entreprise** (Paramètres du portefeuille > Centre de sécurité > Démarrer la vérification, avec les documents et un domaine au nom de l'entreprise).
2. **Contrôle de l'app (App Review)** : demandez l'accès avancé pour `whatsapp_business_messaging`, `whatsapp_business_management` et `public_profile`. Pour chaque autorisation, Meta veut :
   - au moins un appel d'API réussi récent avec cette autorisation (par exemple depuis l'Explorateur de l'API Graph : `GET /{WABA_ID}/phone_numbers` et `GET /{WABA_ID}/message_templates`) ;
   - une description écrite par vous (n'acceptez pas le texte suggéré s'il décrit des fonctions que vous n'avez pas) ;
   - une vidéo d'écran qui montre l'envoi et la réception d'un message.
   Le compteur d'appels peut mettre jusqu'à 24 h à se mettre à jour.
3. Une fois approuvé, passez l'app en mode **Live**.
4. Facebook Login for Business > Configurations > créez une configuration **Embedded Signup** (WhatsApp, coexistence) et copiez son `config_id`.
5. Ouvrez sur un **ordinateur** (le navigateur du téléphone bloque la fenêtre) :
   ```
   https://business.facebook.com/messaging/whatsapp/onboard/?app_id=VOTRE_APP_ID&config_id=VOTRE_CONFIG_ID&extras=%7B%22version%22%3A%22v4%22%2C%22sessionInfoVersion%22%3A%223%22%2C%22featureType%22%3A%22whatsapp_business_app_onboarding%22%7D
   ```
   Choisissez **« Connecter votre application WhatsApp Business existante »**. Ne choisissez jamais l'option « nouveau numéro » avec SMS : elle retirerait le numéro de l'application du téléphone.
6. Scannez le QR code avec l'application WhatsApp Business du téléphone (Paramètres > Appareils connectés, ou la notification qui s'affiche) et acceptez le partage de l'historique si vous le souhaitez.
7. Abonnez l'app au compte WhatsApp : `POST /{WABA_ID}/subscribed_apps` (Explorateur de l'API Graph, avec votre jeton).
8. Dans n8n, les noeuds d'envoi utilisent l'identifiant du numéro reçu dans le message (`phone_number_id`), il n'y a donc rien à changer.
9. Important : ouvrez l'application WhatsApp Business sur le téléphone au moins une fois tous les 14 jours, sinon Meta coupe la coexistence.

## 8. Alerte au conseiller

1. Créez le modèle décrit dans `meta/modele_alerte_conseiller.md` sur le vrai compte WhatsApp et attendez qu'il soit **Approuvé**.
2. Ajoutez un moyen de paiement au compte WhatsApp (WhatsApp Manager > Paramètres du compte > Paiements).
3. Mettez le numéro du conseiller dans `ADVISOR_NUMBER` du `.env` et relancez `docker compose up -d`.

## 9. Tests finaux

- Un client écrit : l'agent répond en moins de 10 s.
- Le client demande l'affiche : l'image arrive.
- Le client veut réserver : la phrase de passage de main est envoyée et le conseiller reçoit l'alerte.
- Un membre de l'équipe répond depuis le téléphone : l'agent se tait 12 h pour ce client.
- Un faux POST sur le webhook (sans signature valide) est ignoré.

## Dépannage rapide

| Problème | Cause probable |
|---|---|
| Le webhook ne se vérifie pas | Workflow non publié, ou jeton de vérification différent |
| Messages reçus mais aucune réponse | Signature refusée (mauvais `META_APP_SECRET`), ou jeton WhatsApp expiré |
| Erreur 503 de Gemini | Modèle surchargé : activer Retry et un modèle de secours |
| « Numéro inéligible » à l'inscription | L'app n'a pas encore l'accès avancé (contrôle de l'app non approuvé) |
| L'alerte ne part pas | Modèle non approuvé, pas de moyen de paiement, ou `ADVISOR_NUMBER` vide |
