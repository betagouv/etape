# Données

ETAPE a désormais une base à lui, séparée de celle de Keycloak. Ce document dit
ce qu'elle contient, pourquoi chaque colonne existe, et ce qui a été
volontairement laissé dehors.

## Keycloak fait foi, la base projette

L'identité appartient à Keycloak. Ce que la base garde n'en est qu'une
**projection**, rafraîchie à chaque connexion. Trois raisons de la garder quand
même, et aucune n'est « pour avoir les données » :

- **une clé locale stable.** Les dossiers doivent se rattacher à quelque
  chose. Les rattacher au `sub` de Keycloak ferait entrer l'IAM dans toutes les
  tables et casserait l'invariant du dépôt — changer d'IAM revient à réécrire
  `OidcService` seul (`docs/authentification.md`) ;
- **afficher une identité** sans rappeler Keycloak à chaque requête ;
- **dater les inscriptions.** C'est la seule information qu'on ne peut pas
  reconstruire après coup.

Conséquence assumée : un claim absent **efface** la valeur stockée au lieu de la
conserver. La ligne dit ce que l'IAM a répondu à la dernière connexion. Garder
une adresse que la personne a retirée de son compte serait plus gênant que de la
perdre.

## Ce qui n'y est pas

**L'identité pivot FranceConnect** — nom, prénom, date et lieu de naissance.
`docs/authentification.md` prévoit de la garder en attributs utilisateur côté
Keycloak, et c'est le bon endroit : la base applicative n'en a aucun usage
aujourd'hui, et la minimisation doit rester défendable à l'homologation.

**Les jetons**, hors l'`id_token` d'une session ouverte, gardé pour le seul
`id_token_hint` de la déconnexion et effacé avec elle.

## Les deux tables de l'authentification

Le schéma est dans [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).
En résumé :

| Table     | Rôle                                                                           |
| --------- | ------------------------------------------------------------------------------ |
| `account` | Le compte local : `keycloak_realm` et `keycloak_sub`, identité, dates, origine |
| `session` | Une session ouverte sur un front, rattachée à un compte                        |

Sept décisions méritent d'être connues avant de toucher au schéma.

### Pas d'unicité sur `email`

Elle est déjà tenue par le realm, et c'est là qu'elle doit vivre. Lier deux
comptes sur le seul email serait une prise de contrôle de compte — le
raisonnement complet est dans `docs/authentification.md`. Ici l'email est une
copie, pas une clé : une contrainte locale ne ferait qu'échouer sur des cas que
Keycloak autorise.

### `updated_at` ne bouge que si le profil change

Le faire bouger à chaque connexion lui ferait dire « s'est reconnecté », et on
perdrait ce qu'il porte. D'où une colonne `last_login_at` distincte, et un
`insert … on conflict` qui les sépare :

```sql
updated_at = case
               when (account.email, account.prenom, account.nom)
                    is distinct from
                    (excluded.email, excluded.prenom, excluded.nom)
               then now()
               else account.updated_at
             end
```

`is distinct from` et non `<>` : le second répond `null` dès qu'un champ est
absent, donc jamais « vrai ».

C'est l'une des trois requêtes écrites en SQL brut du projet
([`account.service.ts`](../apps/api/src/account/account.service.ts)) ; les deux
autres écrivent le référentiel ROME, plus bas.
L'API de Prisma ne sait pas exprimer cette condition, et lire-puis-écrire ne
tiendrait pas : deux onglets qui reviennent en même temps créeraient deux lignes.
`on conflict` laisse la base trancher.

### Par où les gens passent : deux colonnes, et pas un miroir

`first_login_identity_provider` dit par quel fournisseur d'identité le compte
est apparu, et `last_login_identity_provider` par lequel il est passé la dernière fois. Les valeurs
sont les **alias tels que Keycloak les nomme** — `franceconnect` —, ou `local`
quand aucun broker n'est intervenu.

Ce sont deux colonnes et non une, parce que l'écart entre elles est le signal :
un compte né `local` qui arrive désormais en `franceconnect` est quelqu'un qui a
lié son compte entre-temps.

**Ce n'est pas un miroir de Keycloak, et ça ne doit pas le devenir.** Le lien
entre un compte et un fournisseur — la _federated identity_ — appartient à
l'IAM : il se crée au premier broker login, il peut être défait, et l'API
d'administration répond seule à « ce compte est-il lié à FranceConnect ? ». Le
recopier ici produirait une valeur qui dérive en silence.

Ces deux colonnes disent autre chose, que personne d'autre ne garde :

- Keycloak ne conserve pas **par quel fournisseur un compte a commencé** ;
- la table `session` n'est pas une archive — ses lignes meurent à la déconnexion
  et à l'expiration. Sans ces colonnes, « comment les gens se connectent » serait
  perdu à mesure.

Un texte plutôt qu'un booléen ou une énumération : `docs/authentification.md`
promet qu'ajouter ProConnect pour des conseillers ne demandera aucune
modification d'`apps/api`. Un booléen `via_france_connect` aurait obligé à
réécrire, une énumération à migrer ; un alias inconnu s'enregistre tout seul.

Le front, lui, continue de recevoir un booléen : `PublicSession.isFranceConnectSession`
est dérivé de l'alias au moment de répondre. Il affiche un badge, il n'a pas à
connaître ce vocabulaire.

Deux détails de mise en œuvre :

- `identity_provider` est posé par un mapper du client `etape-api` et n'existe
  dans l'`id_token` que si un broker est intervenu. Une connexion par mot de
  passe n'a pas ce claim du tout — son absence vaut `local` ;
- `first_login_identity_provider` est absent du `do update` de l'upsert : une
  seconde connexion ne peut pas réécrire l'histoire. Et
  `last_login_identity_provider` ne touche pas
  `updated_at`, puisqu'il décrit une connexion et non le profil.

### Un compte par realm, une session par front

Chaque front a son realm Keycloak (`etape` pour le front-office,
`etape-back-office` pour le back-office). Un `sub` n'est unique qu'au sein de
son émetteur : le compte est donc identifié par le couple `keycloak_realm`,
`keycloak_sub`, et la même personne a deux comptes si elle utilise les deux
fronts.

La session porte le front sur lequel elle a été ouverte (`front`), et n'est
rendue que là. Le navigateur n'envoie de lui-même le cookie qu'au front qui l'a
reçu, mais une personne peut copier son identifiant de session depuis son
navigateur et l'envoyer elle-même à l'autre front : sans cette colonne, l'API
l'y accepterait. Pour l'autre front, personne n'est alors connecté.

Une session a deux fins : `expires_at`, fixée à l'ouverture, que rien ne
repousse, et `idle_expires_at`, repoussée par chaque activité. Une échéance
plutôt que la date de la dernière activité : le délai d'inactivité dépend du
front, et la purge n'a ainsi qu'à comparer les deux colonnes à maintenant. Le
détail est dans [authentification.md](authentification.md).

### Les sessions sont en base, pas en mémoire

Elles survivent au redéploiement, et deux instances de l'API voient les mêmes.
Le navigateur ne reçoit qu'un identifiant opaque dans un cookie `httpOnly` ;
tout le reste vit côté serveur, et la session reste révocable. Se reconnecter
dans le même navigateur supprime la session précédente : c'est le réflexe de qui
soupçonne une fuite, et il doit suffire à la fermer.

`identity_provider` appartient à **la session** et non à la personne : le même
compte peut se connecter par FranceConnect une fois et par mot de passe la
suivante. Même vocabulaire que `last_login_identity_provider` ci-dessus. `sub` et
`email`, eux, sont lus sur le compte lié — les recopier ici en
ferait deux versions qui divergeraient dès la première mise à jour du profil.

Les lignes expirées ne sont jamais rendues, les lectures vérifiant la date. Leur
suppression est du ménage, fait à l'écriture — c'est-à-dire à la connexion, donc
rarement. Une minuterie est possible depuis que `@nestjs/schedule` est installé
(import du référentiel ROME), mais il lui faudrait un verrou pour ne pas tourner
deux fois sur deux instances.

### La transaction de connexion n'est pas en base

`GET /api/auth/login` est anonyme. Y écrire une ligne laissait n'importe qui
remplir la base en boucle, et gêner du même coup les sessions ouvertes. Ce que
le retour doit retrouver tient en quelques centaines d'octets : il part dans un
cookie chiffré et authentifié, effacé à la lecture. Keycloak refuse de rejouer
un code, et `returnTo` est borné à 512 caractères.

### Une base séparée, pas une base de plus dans la même instance

Cycles de vie et identifiants distincts, Keycloak gère son schéma lui-même
(Liquibase) et il ne faut pas y toucher, et un dump des données du service ne
contient pas les empreintes de mots de passe de l'IAM.

## Le dossier du bénéficiaire

La table `dossier` garde ce que le bénéficiaire choisit en créant un projet depuis l'accueil du
front-office (ticket 237) : `type_projet`, et `email_conseiller` s'il l'a saisi. Le statut est posé
par l'API, jamais par le front : `BROUILLON`, « Saisie en cours » à l'écran. La date de création est
`created_at`.

- **Un dossier appartient à un compte** (`account_id`), et n'est lisible que par lui : l'API répond
  403 à tout autre compte, 404 si le dossier n'existe pas. Pas de table `beneficiaire` tant
  qu'aucune donnée n'y vivrait.
- **Le nombre de dossiers n'est pas limité**, du même type ou non.
- **`email_conseiller` est l'adresse d'un tiers**, donnée par le bénéficiaire. Aucun e-mail ne part à
  la création, et l'API ne la rend pas tant qu'aucun écran ne l'affiche.
- **Un compte qui a un dossier ne se supprime pas** (`on delete restrict`), à l'inverse de ses
  sessions, effacées avec lui.

Les deux routes sont `POST /api/dossier` et `GET /api/dossier/:id`, réservées au front-office : un
compte du back-office y reçoit 403. Ce que le bénéficiaire saisit
dans les volets n'est pas encore enregistré.

## Le référentiel ROME : France Travail fait foi, la base recopie

Le volet « Mon futur métier » doit retrouver un métier du ROME à partir d'une
saisie. L'API « ROME 4.0 – Métiers » de France Travail ne peut pas servir à
chaque frappe : le quota de notre application y est de 1, et deux appels
enchaînés reçoivent une 429. La base en garde donc une copie, rechargée quand
la version du ROME change. Le référentiel est public : ces tables ne
contiennent aucune donnée personnelle.

| Table              | Rôle                                                                |
| ------------------ | ------------------------------------------------------------------- |
| `metier_rome`      | Un métier du ROME : son code (`D1102`) et son libellé               |
| `appellation_rome` | Un intitulé rattaché à un seul métier, `PRINCIPALE` ou `SYNONYME`   |
| `version_rome`     | Les versions importées ; la dernière importée est celle de la copie |

Le code est dans [`apps/api/src/metier-rome/`](../apps/api/src/metier-rome/).

### Ce qui déclenche un import

`MetierRomeSyncTask` lance la synchronisation chaque jour à 3 h, heure du
serveur, et au démarrage tant qu'aucune version n'est en base. À chaque fois,
`MetierRomeService` lit la version publiée (`GET /metiers/version`) et ne
télécharge le référentiel que si elle diffère de la dernière importée. Tout
arrive en un seul appel : 1 923 métiers et 14 330 appellations en version 62.

Une synchronisation demandée pendant qu'une autre tourne est ignorée : jamais
deux imports en même temps. Ce verrou vit dans le processus et ne vaut que tant
que l'API tourne en une seule instance ; au-delà, il faudra un verrou en base
(`pg_try_advisory_lock`).

France Travail injoignable, ou un secret faux, n'empêche pas l'API de démarrer
et ne l'arrête pas : l'erreur est journalisée, la copie reste ce qu'elle
était, et la synchronisation est retentée le lendemain.

### Un métier retiré est marqué, jamais supprimé

Un métier ou une appellation que la nouvelle version ne contient plus passe à
`is_obsolete`, et la marque est retirée s'il revient. France Travail a bien un
champ `obsolete`, mais seulement sur la lecture d'un métier : la liste ne le
rend pas. C'est donc l'absence d'un code dans la liste qui fait la marque.

Non vérifié : que la liste écarte bien les métiers que France Travail tient
pour obsolètes. Il faudrait lire les métiers un par un pour le savoir.

### Tout ou rien, et `updated_at` ne bouge que si la ligne change

L'import tient dans une transaction : métiers, appellations, marques et version
sont écrits ensemble ou pas du tout. Une liste vide est refusée avant toute
écriture — elle marquerait tout le référentiel obsolète.

Les deux écritures en masse sont en SQL brut
([`metier-rome.prisma-repository.ts`](../apps/api/src/metier-rome/metier-rome.prisma-repository.ts)) :
Prisma ne sait pas créer ou mettre à jour des lignes en masse. Leur `where … is
distinct from` ne touche que les lignes qui changent, pour la même raison que
sur `account` : `updated_at` date la dernière modification réelle, pas le
dernier import.

### `version_rome` garde une ligne par version

`created_at` y date l'import, `date_modification` reprend la date publiée par
France Travail. La version de la copie est la dernière importée. Si France
Travail revenait à une version déjà importée, sa ligne est redatée plutôt que
dupliquée.

### La recherche d'une appellation

`GET /api/appellation-rome?search=…` sert le champ « Quel métier visez-vous ? ».
Elle cherche dans les appellations, pas dans les métiers : chaque métier a une
appellation `PRINCIPALE` qui porte son libellé, et les appellations contiennent
en plus les intitulés que les personnes emploient (« Vendeur / Vendeuse en
boulangerie-pâtisserie »). Chaque résultat porte le code et le libellé de son
métier. Les obsolètes ne sont pas proposés.

La saisie est comparée mot par mot, sans accents ni casse, et chaque mot doit
figurer dans le libellé. Un seul `like` sur la saisie entière ne trouvait pas
« développeur web » : le libellé est « Développeur / Développeuse web ».

L'extension PostgreSQL `unaccent` retire les accents, des deux côtés de la
comparaison. Elle est créée par une migration et fait partie de l'image
`postgres:17-alpine`. Prisma ne sait pas l'appeler : la requête est en SQL
brut.

Aucun index : la requête lit les 14 330 appellations en 12 ms environ (mesuré
en local, version 62). À revoir si le référentiel grossit d'un ordre de
grandeur.

### Limite connue

Si l'API tourne un jour en plusieurs instances, chacune lancera la tâche. Un
import rejoué ne réécrit aucune ligne inchangée, mais les instances
partageraient le quota de France Travail (en-têtes
`X-Ratelimit-*-Clientidlimiter`).

## Les certifications RNCP et RS : France compétences fait foi, la base recopie

Le volet « Ma formation » doit retrouver la certification visée, enregistrée au
RNCP ou au RS. France compétences publie la nuit, vers 2 h UTC, un export de ses
deux répertoires sur
[data.gouv](https://www.data.gouv.fr/datasets/repertoire-national-des-certifications-professionnelles-et-repertoire-specifique),
sans clé, en plusieurs formats. L'import lit les deux zips XML : celui du RNCP
(76 Mo, 481 Mo décompressé) et celui du RS (13 Mo, 134 Mo décompressé). Le zip
CSV, plus léger (10 Mo), ne liste que les certificateurs dotés d'un SIRET : un
sur trois en serait absent ; il a été écarté le 2026-12-03. L'API
« Référentiels RNCP/RS » demande une clé obtenue par un abonnement validé à la
main ; elle a été écartée le 2026-11-25. Les données sont publiques : aucune
donnée personnelle.

| Table           | Rôle                                                                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `certification` | Une fiche : numéro (`RNCP41937`), répertoire, intitulé, abrégé (`BP`), niveau, statut                                                                         |
| `certificateur` | Un organisme qui délivre la fiche, par son SIRET et son nom, ou par son nom seul quand il n'a pas de SIRET ; `is_inactif` marque celui qui ne la délivre plus |

Le code est dans [`apps/api/src/certification/`](../apps/api/src/certification/).

### L'import

`CertificationSyncTask` lance l'import chaque jour à 4 h (après la publication
de 2 h et le ROME de 3 h), et au démarrage tant que la table est vide. Le
`FranceCompetencesClient` cherche les ressources de chaque répertoire par l'API
v2 de data.gouv (la v1 renvoie 16 Mo en 30 s), puis télécharge le dernier zip du
RNCP et celui du RS, l'un après l'autre. Chaque zip est lu en flux : dézippé par
`zlib` (`common/zip-entry.ts`), analysé par `saxes`, sans que le zip ni le XML
tiennent entiers en mémoire. Il n'y a pas de version à comparer : l'export
change chaque jour, et l'écriture ne touche que les lignes modifiées. Un import
complet prend une douzaine de secondes en local, téléchargement compris ; le
processus monte à 400 Mo environ.

Toutes les fiches sont gardées, inactives comprises (30 964, dont 6 686 actives
le 2026-12-03) : un dossier doit pouvoir afficher celle qu'il cite. L'export
contient déjà l'historique entier ; une fiche qui en disparaîtrait garde son
dernier état. Les certificateurs qu'une fiche ne liste plus sont supprimés ; un
certificateur inactif, que l'export garde sur la fiche, est conservé et marqué
(67 612 certificateurs, dont 20 733 sans SIRET et 3 087 inactifs).

Garde-fous : l'import tient dans une transaction, un seul import à la fois, et
data.gouv injoignable ne fait que journaliser l'erreur. Trois cas arrêtent
l'import avant toute écriture, erreur au journal :

- **le dernier export d'un répertoire a plus de 7 jours** : France compétences ne
  publie pas chaque jour (jusqu'à 3,4 jours d'écart relevés), mais au-delà c'est
  que data.gouv ne rend plus le dernier export dans sa première page ;
- **l'un des deux exports manque, est coupé ou mal formé** : pas d'import à
  moitié ;
- **l'export est vide, ou compte moins de la moitié des fiches ou des
  certificateurs en base** : c'est un fichier tronqué ou un format qui a changé,
  pas une vague de retraits.

Normalisations à la lecture : espaces et retours à la ligne des intitulés et des
noms de certificateur réduits (1 400 noms en contiennent), niveau `NIV4` lu
comme `4` (`REPRISE`, l'ancienne nomenclature, et les fiches RS n'en ont pas),
abrégé de repli « Autre » écarté.

### La recherche d'une certification

`GET /api/certification?search=…` ne rend que les fiches actives, avec leurs
seuls certificateurs actifs ; une fiche active sans certificateur actif n'est
pas proposée (3 fiches le 2026-12-03). Comme pour le ROME, chaque mot doit
figurer, sans accents ni casse, mais dans le numéro, l'abrégé ou l'intitulé :
« cap boulanger », « 41937 » ou « RNCP 41937 » trouvent donc la fiche. Le nom
d'un certificateur ne se cherche pas : il est rendu avec chaque fiche, pour
départager à l'écran celles qui partagent leur intitulé (19 « Ostéopathe »). Le
tri lit l'abrégé suivi de l'intitulé, comme l'écran les affiche
(« BP Boulanger »).

Aucun index : une dizaine de millisecondes par recherche en local, 50 pour une
seule lettre, qui retient presque toutes les fiches actives.

## Les organismes de formation : le ministère du Travail fait foi, la base recopie

Le volet « Ma formation » doit retrouver l'organisme qui dispense la formation,
par son SIRET ou par son nom suivi de la ville. Le ministère du Travail publie
la
[liste publique des organismes de formation](https://www.data.gouv.fr/datasets/liste-publique-des-organismes-de-formation-l-6351-7-1-du-code-du-travail)
(art. L.6351-7-1 du code du travail), sans clé : un CSV de 37 Mo, régénéré
chaque jour, de 157 150 organismes le 2026-11-30. La liste ne donne pas
d'adresse pour 57 % d'entre eux : elle est complétée par le répertoire Sirene de
l'Insee.

Ces données sont publiques, mais pas anodines : la dénomination d'un
entrepreneur individuel est le nom d'une personne. Elle n'est jamais écrite dans
les journaux, qui ne reçoivent que des compteurs.

| Table                            | Rôle                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `organisme_formation`            | Un organisme par numéro de déclaration d'activité (NDA) : dénomination, SIRET, adresse découpée et son origine, Qualiopi |
| `changement_organisme_formation` | Le journal : ce qu'un import a vu changer (NDA, SIRET, adresse, statut de diffusion), avec la valeur d'avant et d'après  |

Le code est dans
[`apps/api/src/organisme-formation/`](../apps/api/src/organisme-formation/).

### L'import de la liste

`OrganismeFormationSyncTask` lance la synchronisation chaque jour à 5 h (après
le ROME de 3 h et les certifications de 4 h, et quand personne ne cherche
d'employeur, la recherche partageant le quota de Sirene), et au démarrage tant
que la table est vide. Le `ListePubliqueClient` lit le fichier au fil de l'eau :
ses 31 colonnes ne tiennent jamais toutes en mémoire.

Une ligne illisible est écartée et comptée, sans arrêter la lecture : elle ne
doit pas priver des 157 000 autres. Cela vaut pour une valeur refusée (SIRET mal
formé) comme pour une ligne que le parseur ne sait pas découper (colonne en
trop, guillemet mal fermé). Si l'en-tête change, toutes les lignes sont
écartées, et le garde-fou joue : une liste vide, ou deux fois plus courte que la
base, est refusée sans rien écrire.

Une fonction pure, `buildImportPlan`, compare la liste à la base et dit quoi
écrire. L'écriture tient dans une transaction et ne touche que les lignes
modifiées.

Normalisations à la lecture : espaces en trop de la dénomination réduits (4 474
lignes), espace finale du SIRET retirée (4 lignes), NDA précédents triés sans le
numéro courant (leur ordre change d'un jour à l'autre : sans tri, 9 665 lignes
sembleraient modifiées chaque nuit). Les quatre colonnes Qualiopi sont vides
pour un organisme sans certification (111 055 lignes) : lues comme « non ».

### Un organisme retiré est marqué, jamais supprimé

Un organisme absent de la liste (cessation, annulation de la déclaration,
caducité) passe à `is_retire = true` et n'est plus proposé à la recherche. Il
garde sa ligne et son journal, pour ce qui le cite déjà ; s'il revient dans la
liste, la même ligne redevient active.

Un NDA ne change que pour un déménagement dans une autre région. L'organisme
garde alors sa ligne : un NDA connu qui quitte la liste, cité parmi les numéros
précédents d'un seul nouvel organisme, est remplacé par le nouveau. Dans le
doute (deux anciens numéros cités, ou un ancien numéro cité deux fois), le
nouvel organisme est créé et l'ancien retiré.

### L'adresse : la liste d'abord, Sirene sinon

`origine_adresse` dit d'où vient l'adresse gardée : `LISTE_PUBLIQUE`, ou
`SIRENE` quand la liste n'en donne pas. Après l'import,
`EtablissementService.findAdressesBySiret` demande à Sirene l'adresse de
l'établissement du SIRET, par paquets de 1 000 SIRET envoyés en POST (en GET, la
requête est coupée vers 2 000 caractères, soit une centaine de SIRET). Deux
appels s'espacent de 2 s, pour rester sous les 30 appels par minute des
conditions d'utilisation ; une 429 est retentée une fois.

- **Premier passage** : les 89 915 organismes sans adresse, en 90 appels et
  3 min 30 environ.
- **Chaque nuit ensuite** : les organismes nouveaux ou dont le SIRET a changé,
  puis les 10 000 vérifiés depuis le plus longtemps. Chaque organisme est donc
  revu tous les 9 jours environ, en 11 appels et 40 secondes.

Un déménagement se voit au SIRET, qui change, pas au NDA. L'ancienne adresse
reste affichée jusqu'à la réponse de Sirene. Chaque paquet est écrit dès qu'il
est reçu : si Sirene échoue en cours de route, la liste reste importée et le
reste attend le passage suivant.

Un établissement que Sirene rend sous une forme illisible (statut de diffusion
inconnu, champ absent) est écarté et compté au journal, sans arrêter le paquet :
son organisme garde l'adresse connue et attend son tour suivant. Si Sirene n'a
encore jamais vérifié cette adresse pour ce SIRET (organisme nouveau, ou SIRET
qui vient de changer), il reste à vérifier et est redemandé dès la nuit
suivante : l'adresse d'un ancien SIRET ne passe pas pour vérifiée. La
documentation de l'Insee ne prévoit pas ce cas — depuis le 21 mars 2023 le
statut ne vaut que `O` ou `P`, et un champ sans valeur est rendu à `null` —
mais validé d'un bloc, un seul établissement arrêtait le contrôle chaque nuit
au même paquet.

Pour un établissement en **diffusion partielle** (`statut_diffusion =
PARTIELLE`), Sirene ne diffuse que la commune et son code : ni voie ni code
postal.

| Origine de l'adresse le 2026-12-15 | Organismes | Ce qu'on a                                             |
| ---------------------------------- | ---------- | ------------------------------------------------------ |
| Liste publique                     | 67 220     | voie (numéro compris), code postal, commune            |
| Sirene, diffusible, en France      | 68 126     | numéro, voie, complément, code postal, commune et code |
| Sirene, diffusion partielle        | 23 731     | commune et son code                                    |
| Sirene, à l'étranger               | 7          | voie, commune étrangère, pays et son code              |
| Aucune (SIRET inconnu de Sirene)   | 34         | rien                                                   |

### La forme de l'adresse

L'adresse suit la forme commune du projet (glossaire, « Adresse » ;
`packages/api-contract/src/adresse/`), calquée sur la Base adresse nationale.
La table en garde les champs, pas le libellé, que l'API assemble à la lecture :

| Origine        | `numero_voie` | `voie`           | `complement_adresse` | `code_postal` | `commune`        | `code_commune` | Libellé rendu par l'API               |
| -------------- | ------------- | ---------------- | -------------------- | ------------- | ---------------- | -------------- | ------------------------------------- |
| Liste publique |               | 4 ALLEE DU CARRE |                      | 92230         | GENNEVILLIERS    |                | 4 ALLEE DU CARRE 92230 GENNEVILLIERS  |
| Sirene         | 259           | RUE SAINT-HONORE | SHFD                 | 75001         | PARIS            | 75101          | 259 RUE SAINT-HONORE SHFD 75001 PARIS |
| Sirene (P)     |               |                  |                      |               | VILLETTE-SUR-AIN | 01449          | VILLETTE-SUR-AIN                      |

- **La liste publique** écrit la voie d'un seul tenant, numéro compris, et ne
  donne ni complément ni code commune. Une adresse dont le code postal n'a pas
  cinq chiffres (« 1320 », le zéro de tête perdu : 2 organismes le 2026-12-15)
  est écartée, et Sirene interrogé à sa place.
- **Sirene** donne chaque champ à part. Le numéro est écrit comme dans la Base
  adresse nationale : l'indice de répétition collé (`B` devient « Bis », `T`
  « Ter », toute autre lettre est recopiée ; un chiffre reste séparé du numéro
  par une espace, « 5 7 », pour ne pas en faire un autre), la plage gardée
  (« 41-43 »). Le
  code commune est celui de l'arrondissement à Paris, Lyon et Marseille ; le
  nom de la commune y est recopié tel quel (« PARIS », parfois « PARIS 11 »),
  et l'arrondissement n'est pas renseigné.
- **À l'étranger** (`is_etranger`), `commune` est la commune étrangère, parfois
  absente, le code postal n'a pas de format imposé, et `pays` et `code_pays`
  viennent de Sirene ; le pays termine le libellé (« ZEIL 2 60313 FRANKFURT AM
  MAIN ALLEMAGNE »).

Lors du passage à cette forme (migration du 2026-12-15), les adresses venues de
Sirene ont été vidées plutôt que découpées : l'import suivant les a redemandées,
sans rien écrire au journal des changements. Un organisme retiré a gardé la
sienne, numéro et voie d'un seul tenant dans `voie` : l'import ne le redemande
pas.

Le repository rend les champs tels que la table les garde, et c'est le service
qui en fait une adresse. Une ligne que la forme commune ne sait pas porter (les
deux codes postaux mal formés hérités d'avant la migration) sort donc sans
adresse, et l'import suivant la réécrit vide.

L'ancienne colonne `adresse` (numéro et voie collés) est encore dans la table :
elle n'est plus lue, mais reste écrite pour que le code d'avant puisse tourner
pendant un déploiement ou après un retour arrière (`architecture-api.md`,
décision 10). Une migration suivante la supprimera.

Le code d'avant, lui, n'écrit pas les nouvelles colonnes. Si un import a tourné
après un retour arrière, passer cette requête au moment de redéployer : comme la
migration, elle vide les adresses venues de Sirene, que l'import suivant
redemande.

```sql
update organisme_formation
set numero_voie = null, voie = null, adresse = null, complement_adresse = null,
    code_postal = null, commune = null, code_commune = null, is_etranger = false,
    pays = null, code_pays = null, origine_adresse = null, sirene_checked_at = null
where origine_adresse = 'SIRENE' and not is_retire;

update organisme_formation set voie = adresse where origine_adresse = 'LISTE_PUBLIQUE';
```

### Le journal des changements

Chaque import ajoute une ligne par changement de NDA, de SIRET, d'adresse ou de
statut de diffusion, avec la valeur d'avant et celle d'après. `created_at` date
le constat, pas le changement lui-même : la liste ne date rien. Une valeur qui
arrive là où il n'y en avait pas est un premier renseignement, pas un
changement : sans cette règle, le premier passage de Sirene aurait écrit 89 915
lignes.

### La recherche d'un organisme

`GET /api/organisme-formation?search=…` rend les organismes de la liste, retirés
exclus, 20 au plus avec leur total. Chaque mot doit figurer, sans accents ni
casse, dans la dénomination, la commune, le code postal, le SIRET ou le NDA.
Tous sont rendus, avec `isQualiopiActionFormation`, `statutDiffusion` et leur
`adresse` à la forme commune (`null` quand il n'y en a pas) : le front décide de
ce qu'il en montre.

La saisie est découpée par `toSearchWords` :

- une saisie faite seulement de chiffres est un seul numéro, même tapée
  « 335 060 307 00097 » ;
- tout ce qui n'est ni lettre ni chiffre sépare deux mots : « saint-etienne » se
  cherche comme « saint etienne » ;
- « saint », « sainte », « st » et « ste » sont ignorés : la liste écrit
  « ST ETIENNE » et Sirene « SAINT-ETIENNE », seul le reste du nom se trouve
  dans les deux.

Avec 157 000 lignes, la requête sans index prenait 60 à 270 ms. Un index
trigramme (`pg_trgm`, qui fait partie de l'image `postgres:17-alpine`) la ramène
à 1 ou 2 ms, 28 ms pour « formation » et ses 9 729 organismes. Deux choses à
savoir :

- un index refuse `unaccent`, déclarée `STABLE` : la migration crée
  `immutable_unaccent`, qui l'appelle avec son dictionnaire nommé ;
- l'index porte sur une expression, que Prisma ne sait pas décrire : il n'existe
  que dans sa migration, et la requête doit reprendre cette expression au mot
  près (`SEARCH_TEXT` dans le repository). `prisma migrate diff` n'y voit aucune
  dérive.

### Limites connues

- Un import monte à 450 Mo de mémoire dans le processus de l'API. Prisma garde
  les paramètres de sa centaine de dernières requêtes : l'écriture se fait par
  paquets de 500 lignes, pas plus (à 10 000, une API limitée à 384 Mo tombait).
- Si l'API tourne un jour en plusieurs instances, chacune lancera la tâche et
  elles partageront le quota de Sirene (30 appels par minute, 2 000 par heure,
  communs à la recherche d'employeur).
- Un mot de moins de trois lettres ne profite pas de l'index : 95 ms pour
  « st », 230 ms pour une seule lettre. Un mot répété n'est cherché qu'une fois :
  sans cela, « a » tapé 50 fois prenait 3 à 4 s.
- Le SIRET de la liste est celui de l'établissement déclarant, le siège dans
  90 % des cas : son adresse n'est pas le lieu de la formation.
- La fermeture d'un établissement dans Sirene n'est pas suivie.

## Migrations

Écrites par Prisma, versionnées, relues comme du SQL ordinaire.

```bash
# Depuis `apps/api`. Après modification de `schema.prisma` :
pnpm run db:migrate    # génère la migration et l'applique en local
pnpm run db:studio     # inspecter les données
```

En déploiement, `deploy/api-start.sh` lance `prisma migrate deploy` **dans le
conteneur de l'API**, avant de démarrer le service. Pas de conteneur
d'initialisation séparé : un conteneur qui s'arrête est compté comme un échec par
les hébergeurs qui attendent `docker compose up --wait` — même raison que pour
Keycloak. `deploy` n'applique que des migrations déjà écrites, n'en génère
aucune, et prend un verrou : deux instances qui démarrent ensemble ne s'y
marchent pas dessus.

C'est aussi ce qui explique que `prisma` soit une dépendance de **production** et
non de développement : sans son CLI dans l'image, il n'y aurait pas de migration
au déploiement.

## Prisma 7, deux pièges

**Le tag `latest` du CLI pointe sur une release candidate de la 8** alors que
`@prisma/client` en est à la 7. Les versions sont donc figées au caractère près
dans `package.json` — un `pnpm add prisma@latest` désaccorderait les deux.

**Le client est généré en TypeScript**, sous `src/generated/`, et ses imports
internes portent l'extension `.ts`. `tsconfig.json` les accepte et les réécrit en
`.js` à l'émission (`allowImportingTsExtensions`,
`rewriteRelativeImportExtensions`) : le client est compilé avec le reste plutôt
que livré à part. Le dossier est ignoré par Git et régénéré à chaque `build`.

L'URL de connexion n'est plus dans le schéma — Prisma 7 la refuse. Elle est dans
`prisma.config.ts` pour le CLI, et passée à l'adaptateur `pg` à l'exécution par
`PrismaService`.

## Effacement

Supprimer une ligne `account` ferme ses sessions dans la même transaction
(`on delete cascade`). Cela ne supprime **pas** le compte Keycloak, qui détient
l'identité et les moyens de connexion : un droit à l'effacement exercé demande
les deux. Rien n'automatise encore cet enchaînement.

Un compte qui a créé un dossier fait échouer cette suppression : ses lignes `dossier` s'effacent
d'abord, en connaissance de cause.
