import { useState, useEffect } from 'react';
import {
  db,
  productsCollection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  Timestamp,
  onSnapshot
} from '@/integrations/firebase/firebase';
import { useToast } from '@/hooks/use-toast';

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  stock: number;
  rating: number;
  reviewCount: number;
  description: string;
  isFeatured?: boolean;
  isFlashDeal?: boolean;
}

interface FirestoreProduct {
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
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const mapFirestoreToProduct = (id: string, data: FirestoreProduct): Product => ({
  id,
  name: data.name,
  price: Number(data.price),
  originalPrice: data.originalPrice ? Number(data.originalPrice) : undefined,
  image: data.image,
  category: data.category,
  stock: data.stock,
  rating: Number(data.rating),
  reviewCount: data.reviewCount,
  description: data.description,
  isFeatured: data.isFeatured,
  isFlashDeal: data.isFlashDeal,
});

export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Set up realtime listener
    const q = query(productsCollection, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productsList = snapshot.docs.map(doc =>
        mapFirestoreToProduct(doc.id, doc.data() as FirestoreProduct)
      );
      setProducts(productsList);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching products:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const addProduct = async (product: Omit<Product, 'id'>) => {
    try {
      const now = Timestamp.now();
      const docRef = await addDoc(productsCollection, {
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || null,
        image: product.image,
        category: product.category,
        stock: product.stock,
        rating: product.rating || 4.5,
        reviewCount: product.reviewCount || 0,
        description: product.description,
        isFeatured: product.isFeatured || false,
        isFlashDeal: product.isFlashDeal || false,
        createdAt: now,
        updatedAt: now,
      });

      const newProduct: Product = {
        id: docRef.id,
        ...product,
      };

      return newProduct;
    } catch (error) {
      console.error('Error adding product:', error);
      toast({ title: 'Erro ao adicionar produto', variant: 'destructive' });
      throw error;
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const productRef = doc(db, 'products', id);

      const updateData: Record<string, unknown> = {
        updatedAt: Timestamp.now(),
      };

      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.price !== undefined) updateData.price = updates.price;
      if (updates.originalPrice !== undefined) updateData.originalPrice = updates.originalPrice;
      if (updates.image !== undefined) updateData.image = updates.image;
      if (updates.category !== undefined) updateData.category = updates.category;
      if (updates.stock !== undefined) updateData.stock = updates.stock;
      if (updates.rating !== undefined) updateData.rating = updates.rating;
      if (updates.reviewCount !== undefined) updateData.reviewCount = updates.reviewCount;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.isFeatured !== undefined) updateData.isFeatured = updates.isFeatured;
      if (updates.isFlashDeal !== undefined) updateData.isFlashDeal = updates.isFlashDeal;

      await updateDoc(productRef, updateData);
    } catch (error) {
      console.error('Error updating product:', error);
      toast({ title: 'Erro ao atualizar produto', variant: 'destructive' });
      throw error;
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const productRef = doc(db, 'products', id);
      await deleteDoc(productRef);
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({ title: 'Erro ao apagar produto', variant: 'destructive' });
      throw error;
    }
  };

  const refetch = async () => {
    // With realtime listener, this is not strictly necessary
    // but kept for API compatibility
    setLoading(true);
    try {
      const q = query(productsCollection, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const productsList = snapshot.docs.map(doc =>
        mapFirestoreToProduct(doc.id, doc.data() as FirestoreProduct)
      );
      setProducts(productsList);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    products,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    refetch,
  };
};
