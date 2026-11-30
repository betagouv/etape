# Documents

Les pièces justificatives d'un dossier vivent dans un stockage objet compatible
S3, chez Cegedim. Ce document dit comment un fichier y entre, comment on le relit,
comment le bucket est organisé, et ce qui reste à faire avant la mise en
production.

Le socle ne dépend pas encore du dossier, qui n'est pas en base : la pièce
appartient au compte qui l'a déposée. Le jour où le dossier arrive, il réutilise
ce socle tel quel (voir « Ce qui viendra ensuite »).

## Les trois flux

```
Dépôt         navigateur ──multipart──▶ nginx ──▶ API ──contrôles──▶ PutObject ──▶ bucket
Consultation  navigateur ──GET──▶ API ──HeadObject──▶ lien signé ──▶ navigateur ──GET──▶ bucket
Suppression   navigateur ──DELETE──▶ API ──HeadObject, DeleteObject──▶ bucket
```

| Route                                                                               | Rôle                                                                                                                  |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `POST /api/piece-justificative`                                                     | Dépose un fichier (champ `fichier`) ; rend l'identifiant, le nom, le type, la taille, l'empreinte et la date de dépôt |
| `GET /api/piece-justificative/:pieceId/download-url?disposition=inline\|attachment` | Rend un lien signé et sa date d'expiration                                                                            |
| `DELETE /api/piece-justificative/:pieceId`                                          | Supprime la pièce ; 204                                                                                               |

Toutes demandent une session (`SessionGuard`). Le dépôt et la suppression passent
aussi par la garde CSRF, comme toute requête qui écrit. Les contrats sont dans
`packages/api-contract/src/piece-justificative/`.

## Pourquoi l'envoi passe par l'API

Un envoi direct au bucket, par un lien signé d'écriture, soulagerait l'API. Il
laisserait surtout entrer dans le bucket un fichier que personne n'a regardé.
Passer par l'API permet de **contrôler avant d'écrire** :

- le nombre de fichiers : un seul par requête, dans le champ `fichier`. Toute autre forme
  de requête reçoit le corps d'une entrée invalide (`ENTREE_INVALIDE`), et non
  l'erreur de multer ;
- le nom : 255 octets au plus (`FILENAME_MAX_BYTES`), comme sur un disque, pour tenir dans les
  métadonnées S3 une fois encodé ;
- la taille : 10 Mo au plus (`TAILLE_MAX_PIECE_OCTETS`). multer coupe la lecture
  au-delà, avant que le fichier ne soit entier en mémoire ;
- le format, dans l'ordre du front : l'extension d'abord, puis le fichier vide,
  la taille, et enfin **le contenu**, qui doit être celui qu'annonce l'extension
  (`file-signature.ts`) ;
- l'empreinte SHA-256, calculée une fois et gardée avec le fichier.

Un refus rend `{ code: "FICHIER_REFUSE", message, motif }`, en 422 pour le format et le
fichier vide, en 413 pour la taille. Le motif est celui du front
(`REJECTION_REASON`), qui en écrit le message.

Au-delà de 11 Mo, c'est nginx qui répond 413 (`client_max_body_size` dans
`deploy/nginx-front.inc`), avec une page HTML et non ce corps. Le front contrôle
la taille avant l'envoi ; il doit tout de même lire toute 413 comme un refus pour
la taille.

Le type servi est celui du format reconnu, jamais celui qu'annonce le
navigateur : un fichier HTML renommé en `.csv` ressort en `text/csv`, et le
navigateur ne l'exécute pas.

| Format     | Contenu attendu                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| PDF        | `%PDF-` dans les 1 024 premiers octets                                                                  |
| PNG        | Signature PNG (8 octets)                                                                                |
| JPG, JPEG  | `FF D8 FF`                                                                                              |
| DOCX, XLSX | Archive ZIP dont le répertoire liste `[Content_Types].xml` et une partie `word/` (DOCX) ou `xl/` (XLSX) |
| CSV        | Texte : UTF-16 annoncé par son BOM, ou sans octet nul (UTF-8, Windows-1252 d'Excel)                     |

Ces contrôles ne remplacent pas un antivirus : ils écartent l'exécutable
renommé, pas le PDF piégé.

## Pourquoi la lecture passe par un lien signé

Relire un fichier par l'API ferait transiter chaque consultation, jusqu'à 10 Mo,
par le conteneur de l'API. L'API vérifie donc les droits, puis rend un lien de
lecture signé, valable 5 minutes (`S3_SIGNED_URL_TTL_SECONDS`), que le navigateur
ouvre directement.

Le lien **impose** le type et le nom servis (`response-content-type`,
`response-content-disposition`) : le fichier s'ouvre dans un onglet (`inline`)
ou se télécharge (`attachment`) sous son nom d'origine, accents compris
(`filename*`, RFC 6266).

Le front devra ouvrir ce lien par une navigation, pas par `fetch` : le bucket
n'a alors besoin d'aucune règle CORS.

## Le bucket

**Clé** : `pieces-justificatives/{accountId}/{pieceId}`.

- `pieceId` est un UUID tiré par l'API.
- Le nom du fichier n'entre jamais dans la clé : il voyage en métadonnée.
- La clé se construit côté serveur, à partir du compte de la session
  (`storage-key.ts`). On ne peut donc lire ou supprimer que ses propres pièces :
  le `pieceId` d'un autre compte mène à une clé qui n'existe pas, d'où une 404.

**Avec l'objet** :

| Où                    | Quoi                                                                          |
| --------------------- | ----------------------------------------------------------------------------- |
| `Content-Type`        | Le type du format reconnu                                                     |
| métadonnée `filename` | Le nom d'origine, encodé (`encodeURIComponent`) : S3 n'accepte que de l'ASCII |
| métadonnée `sha256`   | L'empreinte du contenu, en hexadécimal                                        |
| `LastModified`        | La date de dépôt                                                              |

Ce sont les colonnes `filename`, `mime_type`, `size` et `sha256` du premier jet
de la table `piece_justificative` : le jour où elle existe, il n'y a plus qu'à
les écrire.

## Le code

| Où                                  | Quoi                                                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `apps/api/src/storage/`             | `ObjectStorageClient` : écrire, lire les métadonnées, supprimer, signer un lien. Ne connaît pas les pièces |
| `apps/api/src/piece-justificative/` | Les routes, les contrôles, la clé et le refus d'un fichier                                                 |

`ObjectStorageClient` est le seul endroit qui voit le SDK S3, comme le
repository est le seul à voir Prisma. Il est générique : la décision signée
(`decision.document_storage_key` dans le schéma) l'utilisera aussi, avec ses
propres clés.

Deux réglages du client tiennent au stockage compatible :

- les sommes de contrôle ne sont envoyées et vérifiées que lorsque S3 les exige.
  Le SDK les ajoute sinon à chaque envoi, ce que tous les stockages compatibles
  n'acceptent pas ;
- le bucket est dans le chemin (`S3_FORCE_PATH_STYLE`, vrai par défaut) plutôt
  qu'en sous-domaine.

## Configuration

Cinq variables vont ensemble : `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`,
`S3_ACCESS_KEY_ID` et `S3_SECRET_ACCESS_KEY`. Toutes ou aucune, sans quoi l'API
refuse de démarrer. **Sans elles, l'API démarre** et les trois routes répondent
503 : le reste de l'application ne dépend pas du stockage.

`S3_ENDPOINT` doit être joignable **depuis le navigateur**, puisque les liens
signés y mènent : pas d'adresse interne au réseau Docker.

En local, on renseigne les identifiants du bucket de développement, rangés dans
le coffre-fort de l'équipe. Le dépôt ne fournit pas de S3 de substitution.

## Limites connues

- **Pièces orphelines.** Sans base, une pièce déposée puis abandonnée (page
  rechargée avant l'envoi du dossier) reste dans le bucket. La purge viendra
  avec le dossier en base.
- **Pas de liste des pièces.** Le front garde la sienne.
- **Un compte du back-office peut aussi déposer**, sous sa propre clé. Les routes
  seront réservées au bénéficiaire quand les droits passeront par le dossier.
- **Un lien signé ne demande pas de session.** Quiconque le détient lit le
  fichier jusqu'à son expiration : d'où une durée courte, et un lien demandé au
  moment de l'ouvrir, jamais gardé.
- **Une clé absente peut répondre 403 plutôt que 404** si l'accès au bucket
  n'a pas le droit de lister. L'API le prend alors pour une erreur (500) : le
  vérifier sur le bucket de Cegedim.

## Ce qui viendra ensuite

- **Le dossier en base.** La table `piece_justificative` garde la clé, le nom,
  le type, la taille et l'empreinte. Les nouvelles clés deviennent
  `dossiers/{dossierId}/pieces/{pieceId}` ; celles déjà écrites restent
  valables, puisque la table les garde telles quelles. Rien n'est à déplacer
  dans le bucket.
- **Les droits de l'instructeur** passeront par le dossier, pas par la clé.
  Les membres de commission ne voient pas les pièces.
- **Un antivirus**, avant la mise en production.
- **Les durées de conservation** et la purge des pièces orphelines.
- **Le front** : « Mes documents » garde aujourd'hui ses fichiers dans le
  navigateur. Il appellera ces routes au dépôt, avec `FORMATS_PIECE_JUSTIFICATIVE`,
  `TAILLE_MAX_PIECE_MO` et `FormatPieceJustificativeFromFilenameSchema` de
  `packages/api-contract`, pour que le front et l'API lisent la même liste.
