/*
 * The one place the auth screens call. Firebase isn't set up in the frontend yet, so every action fails
 * with NOT_OPEN_MESSAGE. Wire Firebase here, then POST /v1/auth/profile (backend auth.controller.ts).
 */

export const NOT_OPEN_MESSAGE = "Accounts aren't open yet. Please check back soon."

export const AUTH_PROVIDERS = { google: 'google', apple: 'apple' } as const
export type AuthProvider = (typeof AUTH_PROVIDERS)[keyof typeof AUTH_PROVIDERS]

export type SignUpDetails = { name: string; email: string; password: string; preferredLanguage: string; ageConfirmed: boolean }

const notOpen = async (): Promise<void> => {
  throw new Error(NOT_OPEN_MESSAGE)
}

export const signUp: (details: SignUpDetails) => Promise<void> = notOpen
export const logIn: (email: string, password: string) => Promise<void> = notOpen
export const continueWith: (provider: AuthProvider) => Promise<void> = notOpen
export const sendResetLink: (email: string) => Promise<void> = notOpen
export const resendVerification: (email: string) => Promise<void> = notOpen
export const setNewPassword: (code: string, password: string) => Promise<void> = notOpen
