import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  ActivityIndicator,
  Button,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '../context/CartContext';

const API_BASE_URL = 'http://192.168.170.135:5000';

interface ShopOwner {
  _id: string;
  name: string;
  shopName: string;
}

interface Product {
  _id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  stock: number;
  image: string;
  shopOwner?: ShopOwner;
}

// Function to fetch all products
const getAllProducts = async (): Promise<Product[]> => {
  try {
    console.log('Fetching products from:', `${API_BASE_URL}/api/products`);
    const response = await fetch(`${API_BASE_URL}/api/products`);
    
    console.log('Response status:', response.status);
    console.log('Response headers:', response.headers);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);
      throw new Error(`Failed to fetch products: ${response.status} ${errorText}`);
    }

    const responseData = await response.json();
    console.log('Raw API response:', responseData);
    
    if (!responseData.products || !Array.isArray(responseData.products)) {
      console.error('API response does not contain products array:', responseData);
      throw new Error('Invalid response format: expected products array');
    }

    if (responseData.products.length === 0) {
      console.log('API returned empty products array');
    }

    return responseData.products;
  } catch (error) {
    console.error('Error in getAllProducts:', error);
    throw error;
  }
};

export default function ProductsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addToCart } = useCart();

  const fetchProducts = async () => {
    try {
      setLoading(true);
      console.log('Starting to fetch products...');
      const data = await getAllProducts();
      console.log('Products fetched successfully:', data);
      setProducts(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      console.error('Error in fetchProducts:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchProducts();

    // Set up interval for auto-refresh
    const intervalId = setInterval(() => {
      console.log('Auto-refreshing products...');
      fetchProducts();
    }, 20000); // 20 seconds

    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, []);

  const handleAddToCart = (product: Product) => {
    addToCart({
      _id: product._id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: 1,
      shopOwner: product.shopOwner
    });
    Alert.alert('Success', `${product.name} added to cart!`);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text>Loading products...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <Button 
          title="Retry" 
          onPress={() => {
            setError(null);
            fetchProducts();
          }} 
        />
      </View>
    );
  }

  if (products.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No products available</Text>
        <Button 
          title="Refresh" 
          onPress={fetchProducts}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <View style={styles.productItem}>
            <Image
              source={{ uri: `${API_BASE_URL}/${item.image}` }}
              style={styles.productImage}
            />
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productPrice}>₹{item.price}</Text>
              <Text style={styles.productDescription}>{item.description}</Text>
              <Text style={styles.productCategory}>{item.category}</Text>
              <Text style={styles.productStock}>
                Stock: {item.stock}
              </Text>
              <Text style={styles.shopName}>
                Shop: {item.shopOwner?.shopName || 'N/A'}
              </Text>
              <TouchableOpacity 
                style={styles.addToCartButton}
                onPress={() => handleAddToCart(item)}
              >
                <Text style={styles.addToCartText}>Add to Cart</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
  },
  productItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginVertical: 5,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  productImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  productInfo: {
    flex: 1,
    marginLeft: 15,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  productPrice: {
    fontSize: 16,
    color: '#2E7D32',
    fontWeight: 'bold',
    marginTop: 5,
  },
  productDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  productCategory: {
    fontSize: 14,
    color: '#3498db',
    marginTop: 5,
  },
  productStock: {
    fontSize: 14,
    color: '#e74c3c',
    marginTop: 5,
  },
  shopName: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 5,
  },
  addToCartButton: {
    backgroundColor: '#2E7D32',
    padding: 10,
    borderRadius: 5,
    marginTop: 10,
    alignItems: 'center',
  },
  addToCartText: {
    color: 'white',
    fontWeight: 'bold',
  },
}); 