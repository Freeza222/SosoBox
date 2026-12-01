# SosoBox

Mon Letterboxd perso : je note les films que je vois, j'écris ce que j'en ai pensé, je suis ce que regardent mes amis… et on joue tous les jours à deviner un film.

**https://sosobox.duckdns.org**

C'est un projet perso, sans but commercial, que j'ai construit pour apprendre le web en partant du C.

https://github.com/user-attachments/assets/bce60d58-fd47-47da-859b-e8628c5944ee

*SosoBox en une minute.*

![L'accueil de SosoBox](docs/captures/accueil.png)

## Ce qu'on peut y faire

**Les films**

- Noter un film de ½ à 5 étoiles, avec une critique et la date où on l'a vu (jamais dans le futur)
- Signaler un **revisionnage** d'un appui sur ↻ : chaque visionnage garde sa date et sa note dans le journal
- Voir sur la fiche d'un film sa note moyenne, la répartition des notes, ce qu'en ont pensé ses amis et **où le voir en France** (Netflix, Canal+, Prime… grâce à JustWatch)
- Garder une liste de films à voir

**Le film du jour**

- Un film connu à deviner chaque jour, le même pour tout le monde
- Chaque essai donne une température, du glacial au brûlant, et une grille de cases qui se retournent : année, animé ou réel, réalisateur, casting, et les genres en commun un par un
- Des indices qui se débloquent au fil des essais : les genres, un acteur, le réalisateur, puis l'affiche floutée
- Un classement du jour : le moins d'essais, puis le moins d'indices, gagne

**Trouver quoi regarder**

- Un accueil avec deux bandes d'affiches qui défilent, puis les tendances, les films au cinéma, les mieux notés et les plus vus sur SosoBox
- Parcourir par genre : action, comédie, drame, horreur, science-fiction, animation, avec les classiques les plus votés de chacun
- Une recherche en trois onglets, **Films · Artistes · Membres**, qui propose des films, des amis et un artiste dès les premières lettres
- Une page pour chaque **acteur et réalisateur**, avec toute sa filmographie, les films qu'on en a déjà vus et notre moyenne, et un filtre « seulement ceux que je n'ai pas vus »

**Son profil**

- Une photo et une bannière **recadrables** au doigt ou à la souris
- Choisir ses 4 films préférés, les réordonner en les glissant, et choisir l'affiche de chacun parmi celles qui existent
- Ses 3 acteurs préférés, avec le nombre de leurs films qu'on a vus
- Un journal des films vus, rangé par mois
- Ses stats : moyenne, notes les plus données, films vus par année
- **Importer son historique Letterboxd** : notes et dates de visionnage, depuis l'export officiel (même sur téléphone)

**Les amis**

- Suivre ses amis et voir leurs avis sur l'accueil
- Un **score de compatibilité** sur le profil des autres, calculé sur les films notés en commun
- Voir qui on suit et qui nous suit, et suivre quelqu'un en un clic
- Être notifié quand un ami nous suit ou écrit un avis sur un film

Le tout marche aussi bien sur téléphone que sur ordinateur, et on peut rester connecté 30 jours.

## En images

| Une fiche film | Un profil |
| --- | --- |
| ![La fiche d'un film](docs/captures/film.png) | ![Un profil](docs/captures/profil.png) |

| Le film du jour | La page d'un réalisateur |
| --- | --- |
| <img src="docs/captures/jour.png" alt="Le film du jour" width="300"> | ![La page d'un réalisateur](docs/captures/artiste.png) |

| La recherche par genre | Sur téléphone |
| --- | --- |
| ![La recherche par genre](docs/captures/recherche.png) | <img src="docs/captures/telephone.png" alt="L'accueil sur téléphone" width="260"> |

## En dessous

Node.js, Express, EJS, SQLite et du CSS fait main. Les infos des films viennent de l'API TMDB. Pas de framework front : le peu de JavaScript côté navigateur est écrit à la main.

Quelques détails dont je suis content :

- les sessions sont rangées dans SQLite, donc une mise à jour du site ne déconnecte personne ;
- les mots de passe sont chiffrés avec bcrypt, et la connexion se bloque après 5 essais ratés ;
- le film du jour reste **côté serveur** : la page ne reçoit que des températures, impossible de tricher avec F12 ;
- les animations du film du jour (cases qui se retournent une par une) sont en CSS pur, et se coupent si on a demandé moins d'animations dans son système ;
- le recadrage des photos se fait dans le navigateur avec un `<canvas>`, sans bibliothèque ;
- un historique des visionnages séparé des avis : la note actuelle sert aux moyennes, le journal garde chaque fois qu'on a vu le film ;
- les politiques et autres « acteurs » de documentaires sont écartés de la recherche d'artistes en vérifiant leur filmographie ;
- chaque appel à TMDB abandonne au bout de 8 secondes : si TMDB tombe, le site reste utilisable ;
- le ciel étoilé du fond est fait en CSS, sans image.

## Le lancer chez soi

```bash
git clone git@github.com:Freeza222/SosoBox.git
cd SosoBox
npm install
```

Crée un fichier `.env` avec ta clé TMDB (gratuite sur [themoviedb.org](https://www.themoviedb.org/settings/api)) et un secret de session :

```
TMDB_TOKEN=ta_cle_tmdb
SESSION_SECRET=une_longue_chaine_au_hasard
```

Puis `npm run dev` et direction <http://localhost:3000>.

Les tests des parties les plus délicates se lancent tout seuls :

```bash
node src/jour.js   # calcul de la température et des cases du film du jour
node src/csv.js    # lecture des fichiers Letterboxd
```

## En ligne

Le site tourne sur un petit serveur Ubuntu (Azure for Students), derrière Caddy pour le HTTPS. La base est sauvegardée chaque nuit.

Pour mettre à jour après un `git push` :

```bash
ssh ubuntu@<IP_DU_SERVEUR> 'cd ~/SosoBox && git pull && npm ci --omit=dev && sudo systemctl restart sosobox'
```

## Merci

À [TMDB](https://www.themoviedb.org/) pour les données des films, et à [JustWatch](https://www.justwatch.com/) pour les plateformes de streaming. Ce produit utilise l'API TMDB, mais il n'est ni approuvé ni certifié par TMDB.
