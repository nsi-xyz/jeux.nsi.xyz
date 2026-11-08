# jeux.nsi.xyz

Galerie publique des jeux et applications web des élèves de spécialité NSI.

- Site statique hébergé sur Cloudflare Pages.
- Les projets sont publiés depuis `projets.nsi.xyz` (`/admin/publications`).
- Les données viennent de `https://projets.nsi.xyz/api/public/projects?target=jeux`.
- Aucune donnée personnelle sensible : prénoms, classe, année, titre, description et liens publics uniquement.
- Aucune note, aucun nom complet, aucun email, aucun identifiant login.

## Structure

| Fichier | Rôle |
|---|---|
| `site/index.html` | Page unique de la galerie |
| `site/styles.css` | Thème sombre, cartes et responsive |
| `site/app.js` | Chargement de l’API, filtres, recherche et rendu |
| `site/_headers` | En-têtes de sécurité et de cache Cloudflare Pages |
| `site/favicon.svg` | Icône du site |
| `site/robots.txt` | Indexation |
| `site/sitemap.xml` | Plan du site |

## Déploiement

```bash
npx wrangler pages project create jeux-nsi-xyz --production-branch main
npx wrangler pages deploy site --project-name jeux-nsi-xyz --branch main
```

Puis ajouter le domaine personnalisé `jeux.nsi.xyz` au projet Pages.

## Données

L’API est servie par le Worker `projets-nsi-xyz`. Elle lit l’export R2 `gallery/jeux.json` et retombe sur D1 si l’objet est absent.

Pour publier un projet :

1. ouvrir `https://projets.nsi.xyz/admin/publications` ;
2. corriger la fiche publique ;
3. cliquer sur **Publier**.

Le site se met à jour au prochain chargement (cache HTTP de 60 secondes).

## Limites

- Pas encore de vignette automatique : une vignette peut être renseignée manuellement dans la fiche.
- Pas encore de page détail par projet.
- Pas encore de génération statique : le site interroge l’API à chaque visite.
