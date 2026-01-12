// Firebase type definitions for the database collections

export interface Product {
    id: string;
    name: string;
    price: number;
    originalPrice?: number | null;
    image: string;
    category: string;
    stock: number;
    rating: number;
    reviewCount: number;
    description: string;
    isFeatured: boolean;
    isFlashDeal: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductInput {
    name: string;
    price: number;
    originalPrice?: number | null;
    image: string;
    category: string;
    stock: number;
    rating?: number;
    reviewCount?: number;
    description: string;
    isFeatured?: boolean;
    isFlashDeal?: boolean;
}

export interface ChatMessage {
    id: string;
    customerEmail: string;
    customerName: string;
    message: string;
    sender: 'customer' | 'admin';
    isRead: boolean;
    createdAt: Date;
}

export interface ChatMessageInput {
    customerEmail: string;
    customerName: string;
    message: string;
    sender: 'customer' | 'admin';
    isRead?: boolean;
}
