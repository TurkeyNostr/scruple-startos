import { sdk } from '../sdk'
import { createWallet } from './createWallet'
import { listAddresses } from './listAddresses'
import { recoverWallet } from './recoverWallet'
import { sendXSL } from './sendXSL'
import { setNodeOptions } from './setNodeOptions'
import { walletBalance } from './walletBalance'

export const actions = sdk.Actions.of()
  .addAction(setNodeOptions)
  .addAction(createWallet)
  .addAction(recoverWallet)
  .addAction(sendXSL)
  .addAction(walletBalance)
  .addAction(listAddresses)
