import { beforeEach, describe, expect, it, vi } from 'vitest'
import { indexer } from '@/features/common/data/algo-client'
import { HttpError } from '@/tests/errors'
import { renderHook, waitFor } from '@/tests/testing-library'
import { useLoadableAccountSignatureType } from './account-signature-type'

const address = 'VYYVCUX7T4SX5MXJQX6LZ2MNWQQCN5GD4SXDIBUPOUK4SNNJCKHBXPWTXE'
const otherAddress = 'C7IS6VV2QFXG4VHEXBBH7BQCJUHFRPITIRO3KQCRLF45KXHD7G53K7K2XM'

const lookupAccount = vi.fn()
const searchTransactions = vi.fn()

vi.mock('@/features/common/data/algo-client', async () => {
  const original = await vi.importActual('@/features/common/data/algo-client')
  const search = {
    address: vi.fn().mockReturnThis(),
    addressRole: vi.fn().mockReturnThis(),
    sigType: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    do: () => searchTransactions(),
  }
  return {
    ...original,
    indexer: {
      lookupAccountByID: () => ({ exclude: () => ({ do: () => lookupAccount() }) }),
      searchForTransactions: vi.fn(() => search),
    },
  }
})

const getSignature = async () => {
  const { result } = renderHook(() => useLoadableAccountSignatureType(address))
  return await waitFor(() => {
    if (result.current.state !== 'hasData') {
      throw new Error(`The signature type is in state ${result.current.state}`)
    }
    return result.current.data
  })
}

describe('account-signature-type', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchTransactions.mockResolvedValue({ transactions: [{ sender: address, signature: { pqsig: { scheme: 'k1' } } }] })
  })

  it('takes the scheme of a pqsig account from the latest pqsig transaction it sent', async () => {
    lookupAccount.mockResolvedValue({ account: { sigType: 'pqsig' } })

    expect(await getSignature()).toEqual({ type: 'pqsig', scheme: 'k1' })
    const search = indexer.searchForTransactions()
    expect(search.address).toHaveBeenCalledWith(address)
    expect(search.addressRole).toHaveBeenCalledWith('sender')
    expect(search.sigType).toHaveBeenCalledWith('pqsig')
    expect(search.limit).toHaveBeenCalledWith(1)
  })

  it('has no scheme when the scheme fails to load', async () => {
    lookupAccount.mockResolvedValue({ account: { sigType: 'pqsig' } })
    searchTransactions.mockRejectedValue(new HttpError('statement timeout', 500))

    expect(await getSignature()).toEqual({ type: 'pqsig', scheme: undefined })
  })

  describe('when the account is not returned by the indexer', () => {
    const pqsig = { pqsig: { scheme: 'k1' } }

    beforeEach(() => {
      lookupAccount.mockRejectedValue(new HttpError('not found', 404))
    })

    it('takes the scheme from the latest transaction it sent, whatever its signature type', async () => {
      expect(await getSignature()).toEqual({ type: 'pqsig', scheme: 'k1' })
      const search = indexer.searchForTransactions()
      expect(search.address).toHaveBeenCalledWith(address)
      expect(search.addressRole).toHaveBeenCalledWith('sender')
      expect(search.limit).toHaveBeenCalledWith(1)
      expect(search.sigType).not.toHaveBeenCalled()
    })

    it.each([
      { scenario: 'there is no transaction', transactions: [] },
      {
        scenario: 'the transaction has another signature type',
        transactions: [{ sender: address, signature: { sig: new Uint8Array(64) } }],
      },
      { scenario: 'the transaction is a rekey', transactions: [{ sender: address, rekeyTo: otherAddress, signature: pqsig }] },
      { scenario: 'the account only sent an inner transaction', transactions: [{ sender: otherAddress, signature: pqsig }] },
    ])('is null when $scenario', async ({ transactions }) => {
      searchTransactions.mockResolvedValue({ transactions })

      expect(await getSignature()).toBeNull()
    })
  })

  it.each(['sig', 'msig', 'lsig'])('does not search transactions for a %s account', async (sigType) => {
    lookupAccount.mockResolvedValue({ account: { sigType } })

    expect(await getSignature()).toEqual({ type: sigType })
    expect(searchTransactions).not.toHaveBeenCalled()
  })
})
