export default {
  "authentication": {
    "term": "Authentication",
    "def": "Establishing who is making a request."
  },
  "authorization": {
    "term": "Authorization",
    "def": "Deciding whether this caller may do this action to this object."
  },
  "passkey": {
    "term": "Passkey",
    "def": "A login key kept on a person's devices that works only for the site it was made for, so a false page cannot collect it."
  },
  "identity-provider": {
    "term": "Login provider",
    "def": "A service that establishes who a user is and tells other sites the result."
  },
  "object-permission": {
    "term": "Object-level permission",
    "def": "A check that names the particular thing requested, such as this order, and not only the kind of action."
  },
  "role": {
    "term": "Role",
    "def": "A named set of permitted actions given to people who do the same job."
  },
  "tenant": {
    "term": "Tenant",
    "def": "A customer whose data shares a system with other customers' data and must stay separate from it."
  },
  "revocation": {
    "term": "Revocation",
    "def": "Taking back access that has been granted, before it would have expired."
  },
  "confused-deputy": {
    "term": "Confused deputy",
    "def": "A program that uses its own wide rights to do something for a caller who has no right to it."
  }
}
