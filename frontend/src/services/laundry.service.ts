import api from "../api/axios";

export interface LaundryPackage {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: string;
  includes: string[];
  turnaroundHours: number | null;
  imageUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LaundryBranch {
  id: string;
  name: string;
  address: string;
  city: string;
  region: string;
  phone: string | null;
}

export interface LaundryOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: string;
  pickupDate: string | null;
  notes: string | null;
}

export interface CreateLaundryOrder {
  packageId: string;
  branchId: string;
  quantity: number;
  pickupDate?: string;
  notes?: string;
}

export const laundryService = {
  async getPackages(category?: string) {
    const response = await api.get<LaundryPackage[]>("/laundry/packages", {
      params: category ? { category } : {},
    });

    return response.data;
  },

  async getPackage(id: string) {
    const response = await api.get<LaundryPackage>(`/laundry/packages/${id}`);

    return response.data;
  },

  async getBranches() {
    const response = await api.get<LaundryBranch[]>("/laundry/branches");

    return response.data;
  },

  async createOrder(data: CreateLaundryOrder) {
    const response = await api.post("/laundry/orders", data);

    return response.data;
  },

  async getMyOrders() {
    const response = await api.get("/laundry/my-orders");

    return response.data;
  },
};
