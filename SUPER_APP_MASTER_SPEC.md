# GAME CHENGER — Super App Master Spec V1

Date: 2026-05-09

## Objectif

Transformer `GAME CHENGER` en super app mobile premium ou l'utilisateur:

`joue -> gagne -> est recompense -> achete -> revient`

V1 doit poser une base propre, extensible et economiquement tenable.

## Boucle produit

1. l'utilisateur ouvre la home
2. il voit ses jeux, rewards, wallet et offres
3. il joue a un module
4. ses gains sont verifies par le backend
5. il gagne coins / cashback / bonus
6. il peut utiliser ces gains dans la marketplace
7. il recoit missions, pushes, streaks et leaderboard
8. il revient dans l'app

## Piliers V1

### 1. Home Super App

Doit agregger:
- resume wallet
- resume rewards
- acces jeux
- missions du jour
- offres / marketplace
- leaderboard highlights
- notifications highlights

### 2. Games Hub

Modules cibles:
- Route Magic
- Spin Wheel
- Scratch Cards
- Reflex mini games
- Quiz battles

### 3. Unified Reward Economy

Unifier:
- coins
- cashback
- promo rewards
- streak rewards
- sponsor rewards

### 4. Wallet

Doit supporter:
- solde cash
- historique
- depots
- retraits
- credits rewards
- debit checkout

### 5. Marketplace Gateway

But:
- consommer les donnees boutique de `the_heartbeat`
- presenter produits / offres dans GAME CHENGER
- creer commandes via le backend Nest

### 6. Missions & Growth

- daily missions
- sponsored missions
- referrals
- leaderboard
- push notifications

## Architecture

### Frontend mobile

- React Native Expo

### Backend coeur

- NestJS
- PostgreSQL
- Redis
- WebSocket

### Commerce

- Laravel `the_heartbeat`

## Repartition des responsabilites

### Nest

- auth user
- wallet
- reward engine
- games
- game result validation
- missions
- referrals
- leaderboard
- notifications
- anti fraud
- marketplace gateway

### Laravel

- stores
- products
- stock
- orders
- coupons boutique
- fulfillment

## Regles d'integration

### Auth

- le mobile s'authentifie uniquement dans GAME CHENGER
- le mobile n'appelle jamais directement Laravel
- Nest appelle Laravel avec une auth systeme-a-systeme

### Identite

- mapping local entre `game_changer_user_id` et `heartbeat_customer_id`

### Checkout

- paiement / debit decides dans Nest
- commande creee ensuite dans Laravel

## Modules backend Nest a creer / stabiliser

- `reward-engine`
- `marketplace-gateway`
- `missions`
- `referrals`
- `notifications`
- `sponsor-campaigns`
- `fraud-risk`

## Modules mobile a creer

- `HomeSuperAppScreen`
- `GamesHubScreen`
- `RewardsHubScreen`
- `MarketplaceScreen`
- `ProductDetailScreen`
- `CheckoutScreen`
- `MissionsScreen`
- `ReferralsScreen`
- `NotificationsCenterScreen`

## Plan de livraison recommande

### Phase 1

- figer la home super app
- figer l'economie unifiee
- exposer un reward ledger coherent

### Phase 2

- brancher marketplace gateway
- lire stores + produits depuis `the_heartbeat`
- afficher catalogue dans mobile

### Phase 3

- creer commandes via Nest -> Laravel
- brancher `coins + cash checkout`

### Phase 4

- ajouter missions
- ajouter sponsored actions
- ajouter referral rewards

### Phase 5

- polir UI/UX super app
- renforcer notif / realtime / retention

## Decisions deja prises

- `Route Magic` = module arcade premium V4
- `Spin & Win` = module V5 avec reward verification serveur
- marketplace = moteur separe `the_heartbeat`
- auth boutique via passerelle backend, jamais directe depuis mobile

## Prochaine etape immediate

Commencer par:

1. dessiner la structure `Home Super App`
2. creer le module `marketplace-gateway` cote Nest
3. preparer les types mobile pour `store / product / offer`
