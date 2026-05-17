# YouTube Reward Plan

Effective date: May 17, 2026

## Goal

Use YouTube as a traffic and discovery channel without relying on direct verification of `view`, `share`, `like`, or `subscribe` actions.

The reward must be granted only after a proof that `GAME CHANGER` can validate inside its own product flow.

## Product direction

We will not reward raw YouTube engagement metrics.

We will reward a validated in-app task linked to a YouTube video or channel.

Recommended V1:

- Mission type: `watch_and_claim`
- Validation type: `secret_code`
- Reward target: existing wallet system

## Supported mission types

### V1

- `watch_and_claim`
  - User opens a YouTube video.
  - User comes back into the app.
  - User enters a code shown or spoken in the video.

### V2 candidates

- `watch_and_answer`
  - User answers a quiz question about the video.
- `open_and_return`
  - User passes through a tracked link and returns to the app.

## Why this approach

- No dependency on fragile or policy-risky YouTube engagement verification.
- Simple to explain to users.
- Easy to audit in the backend.
- Reward logic stays fully controlled by `GAME CHANGER`.

## User flow

1. User sees an active YouTube mission in the app.
2. User taps `Open on YouTube`.
3. App opens the external YouTube link.
4. User returns to the app.
5. User enters the mission code.
6. Backend validates:
   - mission is active
   - user has not already claimed it
   - code matches
   - attempt limit is not exceeded
7. If valid, backend credits the wallet and stores the claim.

## Admin flow

Admin creates a mission with:

- `title`
- `description`
- `youtubeUrl`
- `thumbnailUrl` optional
- `rewardAmount`
- `verificationType`
- `secretCode`
- `startsAt`
- `endsAt`
- `maxClaims` optional
- `maxAttemptsPerUser`
- `status`

## Backend V1 scope

### Data model

New entity: `YouTubeTask`

- `id`
- `title`
- `description`
- `youtubeUrl`
- `thumbnailUrl`
- `rewardAmount`
- `verificationType`
- `secretCodeHash`
- `status`
- `startsAt`
- `endsAt`
- `maxClaims`
- `maxAttemptsPerUser`
- `createdAt`
- `updatedAt`

New entity: `YouTubeTaskClaim`

- `id`
- `taskId`
- `userId`
- `status`
- `attemptCount`
- `openedAt`
- `verifiedAt`
- `rewardedAt`
- `submittedCode`
- `createdAt`
- `updatedAt`

### API V1

User endpoints:

- `GET /youtube-tasks`
- `GET /youtube-tasks/:id`
- `POST /youtube-tasks/:id/open`
- `POST /youtube-tasks/:id/verify`

Admin endpoints:

- `POST /admin/youtube-tasks`
- `PATCH /admin/youtube-tasks/:id`
- `GET /admin/youtube-tasks`

## Validation rules

- One reward per user per mission.
- Validation allowed only during active mission window.
- Code comparison should use normalized values.
- Store only the code hash in the task definition.
- Limit failed attempts per user.
- Optional minimum delay between `open` and `verify`.

## Reward rules

- Reward is credited through the existing wallet service.
- Reward transaction must be idempotent.
- If wallet credit fails, claim must not be marked as rewarded.

## Anti-fraud

- Attempt limit per user.
- One successful claim per user.
- Optional cooldown before verify.
- Full audit log for open, verify, reward.
- Admin visibility on suspicious repeated failures.

## Mobile/Web V1

New mission section:

- list active tasks
- show reward amount
- `Open YouTube` action
- `Validate` action

Validation screen:

- mission summary
- code input
- submit button
- success/error state

## Google/YouTube policy stance

We do not rely on YouTube API verification of user engagement actions.

V1 should work without requesting private YouTube OAuth scopes.

If possible, use plain external links to YouTube for the mission open step.

## Execution order

1. Add backend entities and module skeleton.
2. Add user endpoints and admin endpoints.
3. Integrate wallet reward logic.
4. Add mobile mission list and validation screen.
5. Add web mission list if needed.
6. Test claim, replay protection, and reward idempotency.

## Immediate next step

Implement backend V1 with:

- `YouTubeTask` entity
- `YouTubeTaskClaim` entity
- module, service, controller
- wallet reward integration
