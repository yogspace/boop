import type { Access, PayloadRequest } from "payload";

/**
 * Who may do what in the CMS. The only logins are the admins (`users`) –
 * players have none, and nothing of theirs is kept here.
 */

/** Someone logged in to the admin. */
export const isAdmin = (req: Pick<PayloadRequest, "user">) =>
  req.user?.collection === "users";

/** Admins only. A plain boolean, so it also serves `access.admin`. */
export const adminOnly: Access = ({ req }) => isAdmin(req);

/** Anyone – e.g. reading the legal text. */
export const anyone: Access = () => true;

/** Nobody over the API – only server code, with `overrideAccess`. */
export const nobody: Access = () => false;
