# Modele WhatsApp pour l'alerte au conseiller

Le conseiller recoit une alerte quand l'agent passe la main. Comme l'agent ecrit au conseiller en premier (hors fenetre de 24 h), Meta exige un **modele approuve**.

WhatsApp Manager > Modeles de messages > Creer un modele :

- Categorie : **Utilitaire** (Utility)
- Nom : `alerte_client_chaud`
- Langue : Francais (`fr`)
- Type de variables : **Numero** (positionnelles)
- Corps :

```
Nouveau client a rappeler.
Nom : {{1}}
Numero : {{2}}
Programme : {{3}}
Personnes : {{4}}
Chambre : {{5}}
Ville : {{6}}
Raison : {{7}}
Merci de le contacter rapidement.
```

Exemples a donner a Meta pour la revue : Sara Bennani, 212600000000, Offre A formule confort, 2, double, Rabat, veut reserver.

L'approbation prend en general de quelques minutes a 24 h. Un moyen de paiement doit etre ajoute au compte WhatsApp Business pour envoyer des modeles.

Le code `n8n/code/preparer_la_reponse.js` remplit les 7 variables dans cet ordre. Si vous changez le nom ou la langue du modele, changez-les aussi dans ce fichier.
