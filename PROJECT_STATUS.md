# GAME CHANGER - État du projet

## Fait

### Phase 1 - V1 solide
- Ajout d'un vrai ledger wallet avec historique des mouvements.
- Ajout du flux de retrait utilisateur.
- Ajout de la modération admin des retraits.
- Ajout de l'historique wallet et de l'historique des parties côté front.
- Ajout du leaderboard global.
- Ajout de la reprise de session tournoi.
- Ajout du remplacement de session active pour limiter les doubles connexions.
- Sécurisation des endpoints admin dépôt/retrait.
- Nettoyage TypeScript/ESLint du frontend pour retrouver un `npm run lint` vert.

### Phase 2 - Contenu
- Ajout du mini-jeu `Réflexe` dans le moteur temps réel.
- Gestion du faux départ, signal, temps de réaction et scoring du gagnant.
- Ajout des écrans frontend `réflexe_ready`, `réflexe_go`, `réflexe_result`.
- Ajout de `Réflexe` dans les libellés de tournoi.
- Ajout du mini-jeu `Calcul Flash` dans le moteur temps réel.
- Génération de 4 opérations rapides avec scoring vitesse + exactitude.
- Ajout des écrans frontend `calcul_flash` et `calcul_flash_result`.
- Ajout de `Calcul Flash` dans les libellés de tournoi.
- Ajout du mini-jeu `Ordre Chronologique` dans le moteur temps réel.
- Défis de classement d'événements avec score partiel par position correcte.
- Ajout des écrans frontend `chronology` et `chronology_result`.
- Ajout de `Ordre Chronologique` dans les libellés de tournoi.
- Ajout d'un `Dashboard Live` avec snapshot temps réel des matchs, joueurs actifs et gains récents.
- Ajout d'un `Live Feed` websocket pour arrivées de joueurs, lancements de tournois et gagnants.
- Ajout d'une vue `Admin Live` pour suivre joueurs en ligne, matchs et flux des gains.
- Ajout de notifications globales live côté frontend basées sur le feed websocket.

### Phase 3 - Admin complet
- **Historique dépôts** : nouvel endpoint `GET /deposit/admin/history?status=` retournant tous les dépôts (avec filtre par statut : all / approved / pending / rejected).
- **Historique retraits** : nouvel endpoint `GET /wallet/admin/withdrawals/history?status=` retournant tous les retraits avec profil.
- **Vue utilisateurs** : nouvel endpoint `GET /wallet/admin/users` listant tous les comptes avec solde wallet.
- **Résumé financier par user** : nouvel endpoint `GET /wallet/admin/users/:id/summary` retournant solde, total dépôts, total retraits, stats tournois (victoires, défaites, total misé, total gagné), dernières transactions.
- **Stats globales** : nouvel endpoint `GET /wallet/admin/stats` retournant total wallets, volumes dépôts/retraits, comptes en attente, nombre utilisateurs, parties jouées.
- **Ledger admin** : nouvel endpoint `GET /wallet/admin/transactions?user_id=` pour consulter le ledger complet ou filtré par user.
- **Panel admin restructuré** en 5 onglets : Live · Dépôts · Retraits · Utilisateurs · Statistiques.
  - Onglet **Dépôts** : sous-onglets "En attente" (actions approve/reject) + "Historique" (liste complète filtrable).
  - Onglet **Retraits** : sous-onglets "En attente" (actions approve/reject) + "Historique" (liste complète filtrable).
  - Onglet **Utilisateurs** : liste de tous les comptes avec solde, recherche, clic pour dérouler le résumé financier complet (solde, dépôts, retraits, gains/pertes tournois, dernières transactions).
  - Onglet **Statistiques** : vue globale — total dans les wallets, volumes dépôts/retraits, bilan plateforme, actions en attente.

---

## Fichiers clés modifiés

### Backend
- `backend/src/wallet/wallet.module.ts` — ajout entités `Profile` et `Deposit` dans `forFeature`
- `backend/src/wallet/wallet.service.ts` — `getAllWithdrawals`, `getAllTransactions`, `getAllUsersWithStats`, `getUserFinancialSummary`, `getAdminFinancialStats`
- `backend/src/wallet/wallet.controller.ts` — endpoints admin : `/admin/stats`, `/admin/users`, `/admin/users/:id/summary`, `/admin/transactions`, `/admin/withdrawals/history`
- `backend/src/deposit/deposit.service.ts` — `getAllDeposits(status?)`
- `backend/src/deposit/deposit.controller.ts` — endpoint `GET /deposit/admin/history?status=`

### Frontend
- `frontend/lib/api.ts` — ajout `api.admin.depositsHistory`, `api.admin.withdrawalsHistory`, `api.admin.users`, `api.admin.userSummary`, `api.admin.transactions`, `api.admin.stats`
- `frontend/app/admin/page.tsx` — page complètement restructurée avec 5 onglets

---

## Endpoints admin disponibles

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/deposit/admin/pending` | Dépôts en attente |
| GET | `/deposit/admin/history?status=` | Historique dépôts (filtrable) |
| PATCH | `/deposit/admin/:id/approve` | Approuver dépôt |
| PATCH | `/deposit/admin/:id/reject` | Rejeter dépôt |
| GET | `/wallet/admin/withdrawals/pending` | Retraits en attente |
| GET | `/wallet/admin/withdrawals/history?status=` | Historique retraits (filtrable) |
| PATCH | `/wallet/admin/withdrawals/:id/approve` | Approuver retrait |
| PATCH | `/wallet/admin/withdrawals/:id/reject` | Rejeter retrait (remboursé) |
| GET | `/wallet/admin/users` | Liste utilisateurs + solde |
| GET | `/wallet/admin/users/:id/summary` | Résumé financier user |
| GET | `/wallet/admin/transactions?user_id=` | Ledger transactions (admin) |
| GET | `/wallet/admin/stats` | Stats financières globales |

---

## Prochaines étapes recommandées

### Phase 4 - Contrôle et sécurité
1. **Contrôle manuel des matchs** — forcer la fin d'un tournoi, annuler / rembourser les joueurs
2. **Activités suspectes** — détecter dépôts/retraits anormaux (montants répétés, fréquence élevée)
3. **Rate limiting** visible admin — quota d'actions par user par jour
4. **Gestion des rôles** — promouvoir un user en admin depuis le panel

### Phase 5 - UX tournoi
1. Écran de reconnexion plus explicite
2. Affichage du nombre total de rounds mis à jour partout
3. Feedback visuel plus fort sur victoire/défaite de round

---

## Vérifications déjà passées
- `backend`: build OK
- `frontend`: `npx tsc --noEmit` OK
- `frontend`: `npm run lint` OK

## Point d'attention
- Le build Next avec Turbopack peut échouer dans le sandbox sur un problème de port/processus, sans rapport direct avec le code applicatif.
