import { useMemo } from 'react'
import { useAtomValue } from 'jotai'
import { loadable } from 'jotai/utils'
import { AccountSignature, AccountSignatureType, Address } from './types'
import { readOnlyAtomCache } from '@/features/common/data'
import { indexer } from '@/features/common/data/algo-client'
import { asError, is404 } from '@/utils/error'

// The indexer only reports the `pqsig` type for an account, so the scheme is taken from the latest pqsig transaction it sent.
const getPqsigScheme = async (address: Address) => {
  const result = await indexer.searchForTransactions().address(address).addressRole('sender').sigType('pqsig').limit(1).do()
  return result.transactions[0]?.signature?.pqsig?.scheme
}

// Like the indexer does for the accounts it knows, this only considers the latest transaction and ignores the signature of a rekey.
// The search isn't filtered by signature type, as that times out for addresses with many transactions when none of them match.
const getPqsigFromLatestTransaction = async (address: Address): Promise<AccountSignature | null> => {
  const result = await indexer.searchForTransactions().address(address).addressRole('sender').limit(1).do()
  const transaction = result.transactions[0]
  // The address may only be the sender of an inner transaction, in which case the signature isn't the account's
  if (!transaction || transaction.sender !== address || transaction.rekeyTo) {
    return null
  }
  const scheme = transaction.signature?.pqsig?.scheme
  return scheme ? { type: 'pqsig', scheme } : null
}

const getAccountSignature = async (address: Address): Promise<AccountSignature | null> => {
  // The signature type is only available from the indexer, as it's derived from the transactions the account has signed.
  // algod always returns it empty, so it's loaded separately from the account result and never blocks the account page.
  try {
    const result = await indexer.lookupAccountByID(address).exclude('all').do()
    const type = result.account.sigType as AccountSignatureType | undefined
    if (!type) {
      return null
    }
    if (type !== 'pqsig') {
      return { type }
    }
    // The type is still worth displaying when the scheme can't be loaded
    return { type, scheme: await getPqsigScheme(address).catch(() => undefined) }
  } catch (e: unknown) {
    if (is404(asError(e))) {
      // The indexer doesn't return accounts that are closed or never held a balance, however they can still have sent transactions
      return await getPqsigFromLatestTransaction(address)
    }
    throw e
  }
}

const keySelector = (address: Address) => address

export const [accountSignatureTypesAtom, getAccountSignatureTypeAtom] = readOnlyAtomCache<
  Parameters<typeof keySelector>,
  ReturnType<typeof keySelector>,
  Promise<AccountSignature | null> | AccountSignature | null
>((_get, _set, address) => getAccountSignature(address), keySelector)

export const useLoadableAccountSignatureType = (address: Address) => {
  const accountSignatureTypeAtom = useMemo(() => {
    return getAccountSignatureTypeAtom(address)
  }, [address])
  return useAtomValue(loadable(accountSignatureTypeAtom))
}
