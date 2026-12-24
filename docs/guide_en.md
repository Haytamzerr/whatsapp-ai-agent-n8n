# Step-by-step setup guide (EN)

This is the English summary of [guide_fr.md](guide_fr.md), which has every detail and command. Plan for one working day, plus Meta review times.

Cost: zero with Oracle Cloud Always Free, sslip.io and the Gemini free tier. Only WhatsApp template messages (the advisor alert) are billed by Meta.

## 0. Prerequisites

- A Meta business portfolio (business.facebook.com) in the company's name.
- Official company documents for Meta business verification.
- A website on a domain that matches the company name.
- The company's WhatsApp Business number and phone.
- A free Gemini API key: https://aistudio.google.com/apikey

## 1. Server

Oracle Cloud Always Free: VCN Wizard "Internet Connectivity", then a VM.Standard.A1.Flex instance (2 OCPU, 12 GB) with a public IP and your SSH key. Open ports 80/443 in both the subnet Security List and firewalld. Install Docker CE and the compose plugin.

## 2. n8n over HTTPS

Copy `server/` to the server, `cp .env.example .env`, fill `DOMAIN` (your domain or `A-B-C-D.sslip.io`) and `N8N_ENCRYPTION_KEY` (`openssl rand -hex 32`), then `docker compose up -d`. Caddy gets the certificate automatically. Create the n8n owner account.

## 3. Workflow and prompt

Import `n8n/workflow.json`. Add your Gemini credential to the model node (latest free Flash-Lite model, Retry On Fail on). Fill `prompts/system_prompt_template.md` (see the fictional example) and paste it into the AI Agent node, System Message, in Expression mode. Put images in `server/affiches/` and declare them in the `AFFICHES` object of "Preparer la reponse". Test with a Chat Trigger and trick questions until the agent never invents anything.

## 4. Meta app

Create an app with the "Connect with customers through WhatsApp" use case, linked to your portfolio. Fill basic settings (1024 px icon, category, privacy policy URL, Website platform). Put the App Secret in `META_APP_SECRET` and a verify token of your choice in `WA_VERIFY_TOKEN`, restart compose. Configure the webhook: `https://YOUR_DOMAIN/webhook/whatsapp`, subscribe to `messages` and `smb_message_echoes`. Activate the workflow.

## 5. Test number

Use Meta's free test number, add your own phone as a recipient, and test text, voice notes, a booking request (the alert must fire) and a trick question.

## 6. Permanent token

Business settings > System users > add an Admin system user, assign the app and the WhatsApp account (for a coexistence number it is under Messaging accounts > Connected accounts), generate a never-expiring token with `whatsapp_business_messaging` and `whatsapp_business_management`. Store it in an n8n credential, never in plain text in a node.

## 7. Keep your existing number (coexistence)

Coexistence is only available to Tech Providers:

1. Become a Tech Provider (free); this requires business verification.
2. App Review for advanced access to `whatsapp_business_messaging`, `whatsapp_business_management` and `public_profile`: one recent successful API call per permission (for example `GET /{WABA_ID}/phone_numbers` and `GET /{WABA_ID}/message_templates` from Graph API Explorer), your own written description, and a screen recording. The call counter can take up to 24 h to update.
3. Switch the app to Live.
4. Create an Embedded Signup configuration (WhatsApp, coexistence) and open the hosted onboarding URL from guide_fr.md on a desktop browser.
5. Choose "Connect your existing WhatsApp Business app". Never choose the new number / SMS option: it would remove the number from the phone app.
6. Scan the QR code with the WhatsApp Business app, then call `POST /{WABA_ID}/subscribed_apps`.
7. Open the WhatsApp Business app on the phone at least every 14 days or Meta disconnects coexistence.

## 8. Advisor alert

Create the template in `meta/modele_alerte_conseiller.md` (Utility, French, 7 positional variables), wait for approval, add a payment method, set `ADVISOR_NUMBER` and restart.

## 9. Final checks

Reply under 10 s, poster sent on request, handover plus alert, 12 h silence after a human reply from the phone, unsigned POST ignored.
