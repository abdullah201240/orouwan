import { authClient } from "@/lib/auth-client";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export async function getUserProfile(): Promise<{
  data?: UserProfile;
  error?: { message: string };
}> {
  try {
    const { data } = await authClient.getSession();
    if (data?.user) {
      return { data: data.user as UserProfile };
    }
    return { error: { message: "User not found" } };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error
            ? error.message
            : "Failed to fetch user profile",
      },
    };
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ success?: boolean; error?: { message: string } }> {
  try {
    const { data, error } = await authClient.changePassword({
      currentPassword,
      newPassword,
    });

    if (error) {
      return {
        error: { message: error.message || "Failed to change password" },
      };
    }

    return { success: !!data };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to change password",
      },
    };
  }
}

export async function forgotPassword(
  email: string,
): Promise<{ success?: boolean; error?: { message: string } }> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const response = await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: { message: data.message || "Failed to send reset email" },
      };
    }

    return { success: true };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to send reset email",
      },
    };
  }
}

export async function resetPassword(
  token: string,
  newPassword: string,
  confirmPassword: string,
): Promise<{ success?: boolean; error?: { message: string } }> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const response = await fetch(`${API_URL}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword, confirmPassword }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: { message: data.message || "Failed to reset password" },
      };
    }

    return { success: true };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to reset password",
      },
    };
  }
}

export async function validateResetToken(
  token: string,
): Promise<{ valid: boolean; error?: { message: string } }> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const response = await fetch(
      `${API_URL}/auth/validate-reset-token?token=${token}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        valid: false,
        error: { message: data.message || "Invalid token" },
      };
    }

    return { valid: data.valid };
  } catch (error) {
    return {
      valid: false,
      error: {
        message:
          error instanceof Error ? error.message : "Failed to validate token",
      },
    };
  }
}
