import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthPage from '@/app/auth/page'
import { AuthProvider } from '@/lib/auth'
import { ThemeProvider } from '@/lib/theme'

const pushMock = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}))

describe('AuthPage (Email OTP + Google alternative)', () => {
  beforeEach(() => {
    pushMock.mockReset()
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('renders Email OTP sign-in form alongside Continue with Google', () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      </ThemeProvider>,
    )

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send OTP' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument()
  })

  it('completes Email + OTP sign-in flow and redirects home', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn(async (input: string) => {
      if (input.endsWith('/api/auth/otp/request')) {
        return new Response(
          JSON.stringify({ ok: true, message: 'Enter the 6-digit verification code to continue.' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (input.endsWith('/api/auth/otp/verify')) {
        return new Response(
          JSON.stringify({
            token: 'otp-jwt-token',
            user: { id: 'u-otp', email: 'raja@example.com', name: 'Raja', role: 'fan' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response('{}', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <ThemeProvider>
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      </ThemeProvider>,
    )

    await user.type(screen.getByLabelText('Email'), 'raja@example.com')
    await user.type(screen.getByLabelText(/Display name/i), 'Raja')
    await user.click(screen.getByRole('button', { name: 'Send OTP' }))

    await waitFor(() => {
      expect(screen.getByLabelText('6-digit OTP')).toBeInTheDocument()
    })

    await user.type(screen.getByLabelText('6-digit OTP'), '123456789')
    await user.click(screen.getByRole('button', { name: /Verify & Continue/i }))

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/')
    })
  })

  it('shows clear configuration message when NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <AuthProvider>
          <AuthPage />
        </AuthProvider>
      </ThemeProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Continue with Google' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('NEXT_PUBLIC_GOOGLE_CLIENT_ID')
    })
  })
})
