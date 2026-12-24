/**
 * The signature schemes carried by the indexer's `pqsig` field, keyed by go-algorand's `protocol.SigScheme` code.
 * Despite the field's name, not all of them are post-quantum.
 */
const pqsigSchemes = new Map([
  ['f1', { name: 'Falcon-1024', postQuantum: true }],
  ['f5', { name: 'Falcon-512', postQuantum: true }],
  ['m4', { name: 'ML-DSA-44', postQuantum: true }],
  ['m6', { name: 'ML-DSA-65', postQuantum: true }],
  ['m8', { name: 'ML-DSA-87', postQuantum: true }],
  ['k1', { name: 'ECDSA secp256k1', postQuantum: false }],
  ['r1', { name: 'ECDSA secp256r1', postQuantum: false }],
  ['ed', { name: 'Salted Ed25519', postQuantum: false }],
  ['ls', { name: 'Salted LogicSig', postQuantum: false }],
])

/** The scheme of a LogicSig account. The program takes the place of the public key, and its arguments that of the signature. */
export const logicsigScheme = 'ls'

export const isPostQuantumScheme = (scheme: string) => pqsigSchemes.get(scheme)?.postQuantum ?? false

/** The name of the scheme, or its code when the scheme is unknown. */
export const getSchemeName = (scheme: string) => pqsigSchemes.get(scheme)?.name ?? scheme

/** The name of the scheme followed by its code, or only its code when the scheme is unknown. */
export const getSchemeDescription = (scheme: string) => (pqsigSchemes.has(scheme) ? `${getSchemeName(scheme)} (${scheme})` : scheme)
