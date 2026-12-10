/**
 * Paystack interface for transfer recipient creation and bank operations.
 */

export interface Bank {
  code: string;
  name: string;
}

export interface AccountResolutionResult {
  accountName: string;
  accountNumber: string;
}

export interface TransferRecipientResult {
  recipientCode: string;
}

export interface PaystackTransfers {
  /**
   * List all supported banks
   */
  listBanks(): Promise<Bank[]>;

  /**
   * Resolve an account number with a bank code
   */
  resolveAccountNumber(
    accountNumber: string,
    bankCode: string,
  ): Promise<AccountResolutionResult>;

  /**
   * Create a transfer recipient for payouts
   */
  createTransferRecipient(
    accountName: string,
    accountNumber: string,
    bankCode: string,
  ): Promise<TransferRecipientResult>;

  /**
   * Delete a transfer recipient
   */
  deleteTransferRecipient(recipientCode: string): Promise<void>;
}
