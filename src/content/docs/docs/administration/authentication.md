---
title: Authentication
description: The four sign-in modes, how each finds the user's name and groups, and what to check.
---

kweights has four sign-in modes. The administrator picks one at install time with the Helm
value `auth.mode`. Sign-in only answers "who is this, and in which groups?".
What the user may do is always decided by [Kubernetes RBAC](/docs/administration/access/).

| `auth.mode`           | Who signs the user in                                                      | Where groups come from                        |
| --------------------- | -------------------------------------------------------------------------- | --------------------------------------------- |
| `openshift` (default) | The cluster's own login page, through an oauth-proxy sidecar               | The cluster, read with the user's own token   |
| `oidc`                | Any OpenID Connect provider: Keycloak, Microsoft Entra ID, Google, Okta, … | A claim in the ID token (`groups` by default) |
| `proxy`               | A trusted reverse proxy: oauth2-proxy, an API gateway                      | A header (`X-Forwarded-Groups` by default)    |
| `none`                | Nobody: a fixed user, for development only                                 | `DEV_GROUPS`                                  |

## OpenShift login

An oauth-proxy sidecar sends users to the cluster's login page. kweights listens on
`127.0.0.1` behind it. The proxy forwards the user name and the user's OpenShift token.
kweights reads the user's groups from `user.openshift.io/users/~` with that token.

Names and groups are those of the cluster, so they always match its RoleBindings.

To limit sign-in further, `auth.openshift.sar` adds a check at sign-in, for example
`{"namespace":"kweights","resource":"services","verb":"get"}`.

## OpenID Connect

kweights signs users in with the authorization code flow and PKCE.
After sign-in, a signed session cookie holds only the user name, display name, e-mail and
groups. No provider tokens are kept.

What to set:

- `auth.oidc.issuer` and `auth.oidc.clientId`.
- `auth.oidc.existingSecret`: a Secret with `OIDC_CLIENT_SECRET` and `SESSION_SECRET`
  (32 characters or more).
- At the provider: the redirect URI `https://<host>/auth/callback`.

### Match the cluster's names

RBAC compares names exactly. The user name and groups from the provider must be the names
the cluster uses in its RoleBindings.

- `auth.oidc.usernameClaim` (default `preferred_username`) and `auth.oidc.groupsClaim`
  (default `groups`). Dots reach into nested claims, for example `realm_access.roles`.
- `auth.oidc.usernamePrefix` and `auth.oidc.groupsPrefix`: if the cluster itself uses this
  provider with a prefix (for example `oidc:`), set the same prefix here.
- Keycloak sends full group paths such as `/team-a`. kweights turns them into `team-a`
  (`OIDC_STRIP_GROUP_SLASH`, on by default).

### Provider notes

- **Keycloak**: add a "Group Membership" mapper to the client, with the claim name `groups`.
- **Microsoft Entra ID**: the `groups` claim holds group object IDs unless you configure
  otherwise. Your RoleBindings must use the same values.
- **Google** and **Okta**: check that the claim you choose holds the name the cluster uses.

## Trusted reverse proxy

kweights trusts the headers `auth.proxy.userHeader` and `auth.proxy.groupsHeader`
(comma-separated groups). Only the proxy may reach kweights. The chart enforces this:

- with `auth.proxy.sidecar`, the proxy runs in the pod and kweights listens on `127.0.0.1`;
- with `auth.proxy.allowedFrom`, a NetworkPolicy lets only the proxy connect.

The chart refuses an install with neither. The proxy must replace these headers on every
request. See the [installation guide](/docs/getting-started/installation/#trusted-reverse-proxy)
for a complete oauth2-proxy example.

## Development without sign-in

`auth.mode=none` gives every visitor the user `DEV_USER` (default `developer`) with the groups
`DEV_GROUPS`. The chart needs `auth.none.allow=true`. Use it on a laptop or a cluster nobody else
can reach.

## Who may sign in

`allowedGroups` limits sign-in to members of these groups. Empty: every signed-in user.
