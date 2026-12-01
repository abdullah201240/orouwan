import { apiGet, apiPost, apiPut, apiPatch, apiDelete } from "@/lib/api-client";

const ADDRESSES_ENDPOINT = "/customers/me/addresses";
const ACCOUNT_ENDPOINT = "/customers/me/account";

export interface UserAddress {
  id: string;
  userId: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  apartment?: string | null;
  city?: string | null;
  shippingZone: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddressData {
  label?: string;
  name: string;
  phone: string;
  address: string;
  apartment?: string;
  city?: string;
  shippingZone?: "dhaka" | "subDhaka" | "outsideDhaka";
  isDefault?: boolean;
}

export async function getUserAddresses(): Promise<{
  data?: { addresses: UserAddress[] };
  error?: { message: string };
}> {
  try {
    const data = await apiGet<{ addresses: UserAddress[] }>(ADDRESSES_ENDPOINT);
    return { data };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to fetch addresses",
      },
    };
  }
}

export async function createAddress(
  dto: CreateAddressData
): Promise<{ data?: UserAddress; error?: { message: string } }> {
  try {
    const data = await apiPost<UserAddress>(ADDRESSES_ENDPOINT, dto);
    return { data };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to create address",
      },
    };
  }
}

export async function updateAddress(
  id: string,
  dto: Partial<CreateAddressData>
): Promise<{ data?: UserAddress; error?: { message: string } }> {
  try {
    const data = await apiPut<UserAddress>(`${ADDRESSES_ENDPOINT}/${id}`, dto);
    return { data };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to update address",
      },
    };
  }
}

export async function deleteAddress(
  id: string
): Promise<{ error?: { message: string } }> {
  try {
    await apiDelete<{ message: string }>(`${ADDRESSES_ENDPOINT}/${id}`);
    return {};
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to delete address",
      },
    };
  }
}

export async function setDefaultAddress(
  id: string
): Promise<{ data?: UserAddress; error?: { message: string } }> {
  try {
    const data = await apiPatch<UserAddress>(
      `${ADDRESSES_ENDPOINT}/${id}/default`
    );
    return { data };
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error
            ? error.message
            : "Failed to set default address",
      },
    };
  }
}

export async function deleteAccount(): Promise<{
  error?: { message: string };
}> {
  try {
    await apiDelete<{ message: string }>(ACCOUNT_ENDPOINT);
    return {};
  } catch (error) {
    return {
      error: {
        message:
          error instanceof Error ? error.message : "Failed to delete account",
      },
    };
  }
}
