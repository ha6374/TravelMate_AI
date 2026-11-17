import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter, Routes, Route } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { EmailVerificationPage } from '../pages/EmailVerificationPage';
import { OTPVerificationPage } from '../pages/OTPVerificationPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { PasswordResetSuccessPage } from '../pages/PasswordResetSuccessPage';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { useAuthStore } from '../store/authStore';

// Mock API
vi.mock('../services/api', () => ({
  api: {
    login: vi.fn().mockResolvedValue({
      access_token: 'mock-test-jwt-token',
      user: {
        id: 1,
        email: 'demo@travelmate.ai',
        full_name: 'Alex Traveler',
        role: 'traveler',
        is_active: true,
        is_verified: true,
      },
    }),
    register: vi.fn().mockResolvedValue({
      success: true,
      message: 'Registration successful! Verification link sent.',
      requires_verification: true,
    }),
    verifyEmail: vi.fn().mockResolvedValue({
      success: true,
      message: 'Email successfully verified!',
    }),
    resendVerification: vi.fn().mockResolvedValue({
      success: true,
      message: 'Verification link re-sent.',
    }),
    forgotPasswordEmail: vi.fn().mockResolvedValue({
      success: true,
      message: 'Reset link sent.',
    }),
    forgotPasswordMobile: vi.fn().mockResolvedValue({
      success: true,
      message: 'OTP sent.',
      cooldown_seconds: 60,
    }),
    verifyOTP: vi.fn().mockResolvedValue({
      success: true,
      reset_token: 'mock-reset-session-token',
    }),
    resetPasswordEmail: vi.fn().mockResolvedValue({
      success: true,
      message: 'Password reset successfully.',
    }),
    resetPasswordMobile: vi.fn().mockResolvedValue({
      success: true,
      message: 'Password reset successfully.',
    }),
    getMe: vi.fn().mockResolvedValue({
      id: 1,
      email: 'demo@travelmate.ai',
      full_name: 'Alex Traveler',
    }),
  },
}));

describe('Authentication UI & Flows', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  });

  describe('LoginPage', () => {
    it('renders login form and accepts input', () => {
      render(
        <BrowserRouter>
          <LoginPage />
        </BrowserRouter>
      );

      expect(screen.getByText('Welcome to TravelMate AI')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/rohan@example\.com/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /sign in to account/i })).toBeInTheDocument();
      expect(screen.getByText(/1-Click Sign In/i)).toBeInTheDocument();
    });

    it('toggles password visibility', () => {
      render(
        <BrowserRouter>
          <LoginPage />
        </BrowserRouter>
      );

      const passwordInput = screen.getByPlaceholderText('••••••••') as HTMLInputElement;
      expect(passwordInput.type).toBe('password');

      // Click eye button
      const toggleBtn = passwordInput.parentElement?.querySelector('button');
      if (toggleBtn) {
        fireEvent.click(toggleBtn);
        expect(passwordInput.type).toBe('text');
        fireEvent.click(toggleBtn);
        expect(passwordInput.type).toBe('password');
      }
    });

    it('executes 1-click demo login', async () => {
      render(
        <BrowserRouter>
          <LoginPage />
        </BrowserRouter>
      );

      const demoBtn = screen.getByRole('button', { name: /1-Click Sign In/i });
      fireEvent.click(demoBtn);

      await waitFor(() => {
        expect(useAuthStore.getState().isAuthenticated).toBe(true);
        expect(useAuthStore.getState().user?.email).toBe('demo@travelmate.ai');
      });
    });
  });

  describe('RegisterPage', () => {
    it('renders registration fields including Indian mobile and terms', () => {
      render(
        <BrowserRouter>
          <RegisterPage />
        </BrowserRouter>
      );

      expect(screen.getByText('Join TravelMate AI')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Rohan Sharma')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('rohan@example.com')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('9876543210')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create account/i })).toBeInTheDocument();
    });

    it('shows password strength indicators when typing', () => {
      render(
        <BrowserRouter>
          <RegisterPage />
        </BrowserRouter>
      );

      const passwordInput = screen.getByPlaceholderText(/min 8 chars/i);
      fireEvent.change(passwordInput, { target: { value: 'Pass123!' } });

      expect(screen.getByText('Password Strength')).toBeInTheDocument();
      expect(screen.getByText(/At least 8 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/Uppercase letter/i)).toBeInTheDocument();
    });

    it('validates terms checkbox before submission', async () => {
      render(
        <BrowserRouter>
          <RegisterPage />
        </BrowserRouter>
      );

      const nameInput = screen.getByPlaceholderText('Rohan Sharma');
      const emailInput = screen.getByPlaceholderText('rohan@example.com');
      const phoneInput = screen.getByPlaceholderText('9876543210');
      const passwordInput = screen.getByPlaceholderText(/min 8 chars/i);
      const confirmInput = screen.getByPlaceholderText('Re-enter password');

      fireEvent.change(nameInput, { target: { value: 'Rohan Sharma' } });
      fireEvent.change(emailInput, { target: { value: 'rohan@example.com' } });
      fireEvent.change(phoneInput, { target: { value: '9876543210' } });
      fireEvent.change(passwordInput, { target: { value: 'Password@123' } });
      fireEvent.change(confirmInput, { target: { value: 'Password@123' } });

      // Without checking terms
      const form = screen.getByRole('button', { name: /create account/i }).closest('form')!;
      fireEvent.submit(form);

      await waitFor(() => {
        expect(screen.getByText(/Please accept the Terms and Conditions/i)).toBeInTheDocument();
      });
    });
  });

  describe('ForgotPasswordPage', () => {
    it('switches between Email and Mobile tabs', () => {
      render(
        <BrowserRouter>
          <ForgotPasswordPage />
        </BrowserRouter>
      );

      expect(screen.getByText('Recover Account')).toBeInTheDocument();
      expect(screen.getByText('Email Link')).toBeInTheDocument();
      expect(screen.getByText('Mobile OTP')).toBeInTheDocument();

      // Switch to Mobile OTP tab
      fireEvent.click(screen.getByText('Mobile OTP'));
      expect(screen.getByText('Registered Mobile Number')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /send 6-digit otp/i })).toBeInTheDocument();

      // Switch back to Email Link tab
      fireEvent.click(screen.getByText('Email Link'));
      expect(screen.getByText('Registered Email Address')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /send reset link/i })).toBeInTheDocument();
    });
  });

  describe('EmailVerificationPage', () => {
    it('verifies token from URL parameter', async () => {
      render(
        <MemoryRouter initialEntries={['/verify-email?token=valid-test-token-123']}>
          <EmailVerificationPage />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Email Verified!')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /sign in to your account/i })).toBeInTheDocument();
      });
    });

    it('shows error state when no token is provided', () => {
      render(
        <MemoryRouter initialEntries={['/verify-email']}>
          <EmailVerificationPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Verification Failed')).toBeInTheDocument();
      expect(screen.getByText(/No verification token found/i)).toBeInTheDocument();
    });
  });

  describe('OTPVerificationPage', () => {
    it('renders 6-digit OTP input and timer', () => {
      render(
        <MemoryRouter initialEntries={['/verify-otp?phone=%2B919876543210']}>
          <OTPVerificationPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Verify Mobile OTP')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('• • • • • •')).toBeInTheDocument();
      expect(screen.getByText(/Resend OTP in/i)).toBeInTheDocument();
    });
  });

  describe('ResetPasswordPage', () => {
    it('renders password fields when token is present', () => {
      render(
        <MemoryRouter initialEntries={['/reset-password?token=valid-token-abc']}>
          <ResetPasswordPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Choose New Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save new password/i })).toBeInTheDocument();
    });

    it('rejects rendering when no token or OTP session exists', () => {
      render(
        <MemoryRouter initialEntries={['/reset-password']}>
          <ResetPasswordPage />
        </MemoryRouter>
      );

      expect(screen.getByText('Invalid Password Reset Session')).toBeInTheDocument();
    });
  });

  describe('PasswordResetSuccessPage', () => {
    it('renders celebration screen and direct sign in button', () => {
      render(
        <BrowserRouter>
          <PasswordResetSuccessPage />
        </BrowserRouter>
      );

      expect(screen.getByText('Password Changed!')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /sign in to your account/i })).toBeInTheDocument();
    });
  });

  describe('ProtectedRoute', () => {
    it('redirects unauthenticated user to login', () => {
      useAuthStore.setState({ isAuthenticated: false, token: null });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Secret Dashboard Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page Screen</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page Screen')).toBeInTheDocument();
      expect(screen.queryByText('Secret Dashboard Content')).not.toBeInTheDocument();
    });

    it('allows access to authenticated user', () => {
      useAuthStore.setState({
        isAuthenticated: true,
        token: 'active-valid-token',
        user: { id: 1, email: 'demo@travelmate.ai', full_name: 'Alex Traveler', role: 'traveler' },
      });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Secret Dashboard Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page Screen</div>} />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Secret Dashboard Content')).toBeInTheDocument();
    });
  });
});
