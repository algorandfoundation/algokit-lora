import { InnerTransactionId, Logicsig, Multisig, Pqsig, SignatureType, Singlesig } from '../models'
import { invariant } from '@/utils/invariant'
import { microAlgos } from '@algorandfoundation/algokit-utils'
import { TransactionResult, TransactionSignature } from '@/features/transactions/data/types'
import { uint8ArrayToBase64 } from '@/utils/uint8-array-to-base64'
import algosdk from 'algosdk'
import { isDefined } from '@/utils/is-defined'
import { normaliseAlgoSdkData } from '@/utils/as-json'
import { asJson } from '@/utils/as-json'
import { logicsigScheme } from '../utils/pqsig-schemes'

export const mapCommonTransactionProperties = (transactionResult: TransactionResult) => {
  invariant(transactionResult.confirmedRound !== undefined, 'confirmed-round is not set')
  invariant(transactionResult.roundTime, 'round-time is not set')

  return {
    confirmedRound: transactionResult.confirmedRound,
    roundTime: transactionResult.roundTime * 1000,
    group: transactionResult.group ? uint8ArrayToBase64(transactionResult.group) : undefined,
    fee: microAlgos(transactionResult.fee),
    sender: transactionResult.sender,
    signature: transformSignature(transactionResult.signature),
    lease: transactionResult.lease && transactionResult.lease.length > 0 ? uint8ArrayToBase64(transactionResult.lease) : undefined,
    note: transactionResult.note ? uint8ArrayToBase64(transactionResult.note) : undefined,
    json: asJson(normaliseAlgoSdkData(transactionResult)),
    rekeyTo: transactionResult.rekeyTo?.toString(),
    signer: transactionResult.authAddr?.toString(),
  }
}

export const transformSignature = (signature?: TransactionSignature) => {
  if (signature?.sig) {
    return {
      type: SignatureType.Single,
      signer: uint8ArrayToBase64(signature.sig),
    } satisfies Singlesig
  }

  if (signature?.multisig) {
    return {
      type: SignatureType.Multi,
      version: signature.multisig.version,
      threshold: signature.multisig.threshold,
      subsigners: signature.multisig.subsignature
        ?.map((subsignature) => (subsignature.publicKey ? algosdk.encodeAddress(subsignature.publicKey) : undefined))
        .filter(isDefined),
    } satisfies Multisig
  }

  if (signature?.logicsig) {
    return {
      type: SignatureType.Logic,
      logic: uint8ArrayToBase64(signature.logicsig.logic),
    } satisfies Logicsig
  }

  if (signature?.pqsig?.scheme === logicsigScheme) {
    return {
      type: SignatureType.Logic,
      logic: uint8ArrayToBase64(signature.pqsig.publicKey),
      salted: {
        scheme: signature.pqsig.scheme,
        salt: signature.pqsig.salt ?? 0,
        args: decodeSaltedLogicsigArgs(signature.pqsig.signature),
      },
    } satisfies Logicsig
  }

  if (signature?.pqsig) {
    return {
      type: SignatureType.PostQuantum,
      scheme: signature.pqsig.scheme,
      salt: signature.pqsig.salt ?? 0,
      publicKey: uint8ArrayToBase64(signature.pqsig.publicKey),
    } satisfies Pqsig
  }
}

// The arguments are a msgpack array, which is absent when there are none. A nil argument is encoded as msgpack nil.
const decodeSaltedLogicsigArgs = (encodedArgs?: Uint8Array) => {
  if (!encodedArgs?.length) {
    return []
  }
  const args = algosdk.msgpackRawDecode(encodedArgs) as (Uint8Array | null)[]
  return args.map((arg) => uint8ArrayToBase64(arg ?? new Uint8Array()))
}

export const asInnerTransactionId = (networkTransactionId: string, index: string): InnerTransactionId => {
  return {
    networkTransactionId: networkTransactionId,
    id: `${networkTransactionId}/inner/${index}`,
    innerId: index,
  }
}
