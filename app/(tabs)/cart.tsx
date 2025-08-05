import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = 'http://192.168.170.135:5000';

export default function CartScreen() {
  const { cartItems, removeFromCart, updateQuantity, getTotalPrice, clearCart } = useCart();
  const { userToken } = useAuth();
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [deliveryType, setDeliveryType] = useState<'home' | 'self'>('home');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuantityChange = (itemId: string, newQuantity: number) => {
    updateQuantity(itemId, newQuantity);
  };

  const handleRemoveItem = (itemId: string) => {
    removeFromCart(itemId);
  };

  const handlePlaceOrder = () => {
    if (cartItems.length === 0) {
      Alert.alert('Error', 'Your cart is empty');
      return;
    }
    setShowDeliveryForm(true);
  };

  const handleSubmitOrder = async () => {
    if (deliveryType === 'home' && !address.trim()) {
      Alert.alert('Error', 'Please enter delivery address');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (!userToken) {
        throw new Error('Please login to place an order');
      }

      // Debug logging
      console.log('Cart Items:', cartItems);
      console.log('First Item Shop Owner:', cartItems[0]?.shopOwner);

      // Group items by shop owner
      const ordersByShop = cartItems.reduce((acc, item) => {
        const shopId = item.shopOwner?._id;
        console.log('Processing item:', item.name, 'Shop Owner ID:', shopId);
        
        if (!shopId) {
          console.error('Missing shop owner for item:', item);
          throw new Error('Shop owner information is missing for some products');
        }

        if (!acc[shopId]) {
          acc[shopId] = {
            shopOwner: shopId,
            items: [],
            shippingAddress: deliveryType === 'home' ? address : 'Self Pickup',
            paymentMethod: 'cash_on_delivery'
          };
        }

        acc[shopId].items.push({
          product: item._id,
          quantity: item.quantity,
          price: item.price
        });

        return acc;
      }, {} as Record<string, any>);

      console.log('Orders by shop:', ordersByShop);

      // Place orders for each shop
      const orderPromises = Object.values(ordersByShop).map(orderData => 
        fetch(`${API_BASE_URL}/api/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userToken}`
          },
          body: JSON.stringify(orderData)
        })
      );

      const responses = await Promise.all(orderPromises);
      
      // Check if all orders were successful
      const allSuccessful = responses.every(response => response.ok);
      if (!allSuccessful) {
        const errorResponses = await Promise.all(
          responses.map(response => response.json().catch(() => ({})))
        );
        throw new Error('Some orders failed to process. Please try again.');
      }

      const orders = await Promise.all(responses.map(response => response.json()));
      
      Alert.alert(
        'Order Placed',
        `Your ${orders.length} order${orders.length > 1 ? 's have' : ' has'} been placed successfully!`,
        [
          {
            text: 'OK',
            onPress: () => {
              clearCart();
              setShowDeliveryForm(false);
            }
          }
        ]
      );
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.content}>
          <Text style={styles.title}>Your Cart</Text>
          
          {cartItems.length === 0 ? (
            <Text style={styles.emptyCart}>Your cart is empty</Text>
          ) : (
            <>
              {cartItems.map((item) => (
                <View key={item._id} style={styles.cartItem}>
                  <Image
                    source={{ uri: `${API_BASE_URL}/${item.image}` }}
                    style={styles.cartItemImage}
                  />
                  <View style={styles.cartItemDetails}>
                    <Text style={styles.cartItemName}>{item.name}</Text>
                    <Text style={styles.cartItemPrice}>₹{item.price}</Text>
                    <View style={styles.quantityContainer}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleQuantityChange(item._id, item.quantity - 1)}
                      >
                        <Text style={styles.quantityButtonText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => handleQuantityChange(item._id, item.quantity + 1)}
                      >
                        <Text style={styles.quantityButtonText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => handleRemoveItem(item._id)}
                    >
                      <Text style={styles.removeButtonText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
              
              <View style={styles.totalContainer}>
                <Text style={styles.totalText}>Total: ₹{getTotalPrice()}</Text>
                <TouchableOpacity 
                  style={styles.placeOrderButton}
                  onPress={handlePlaceOrder}
                  disabled={loading}
                >
                  <Text style={styles.placeOrderText}>Place Order</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showDeliveryForm}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delivery Options</Text>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2E7D32" />
                <Text style={styles.loadingText}>Placing your order...</Text>
              </View>
            ) : (
              <>
                <View style={styles.deliveryOptions}>
                  <TouchableOpacity
                    style={[styles.deliveryOption, deliveryType === 'home' && styles.selectedOption]}
                    onPress={() => setDeliveryType('home')}
                  >
                    <Text style={[styles.optionText, deliveryType === 'home' && styles.selectedOptionText]}>
                      Home Delivery
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.deliveryOption, deliveryType === 'self' && styles.selectedOption]}
                    onPress={() => setDeliveryType('self')}
                  >
                    <Text style={[styles.optionText, deliveryType === 'self' && styles.selectedOptionText]}>
                      Self Pickup
                    </Text>
                  </TouchableOpacity>
                </View>

                {deliveryType === 'home' && (
                  <View style={styles.addressContainer}>
                    <Text style={styles.addressLabel}>Delivery Address</Text>
                    <TextInput
                      style={styles.addressInput}
                      placeholder="Enter your delivery address"
                      value={address}
                      onChangeText={setAddress}
                      multiline
                    />
                  </View>
                )}

                {error && (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={() => {
                      setShowDeliveryForm(false);
                      setError(null);
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.modalButton, styles.submitButton]}
                    onPress={handleSubmitOrder}
                    disabled={loading}
                  >
                    <Text style={styles.modalButtonText}>Submit Order</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 20,
  },
  emptyCart: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  cartItem: {
    flexDirection: 'row',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 10,
  },
  cartItemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  cartItemDetails: {
    flex: 1,
    marginLeft: 10,
  },
  cartItemName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  cartItemPrice: {
    fontSize: 16,
    color: '#2E7D32',
    marginTop: 5,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  quantityButton: {
    width: 30,
    height: 30,
    backgroundColor: '#2E7D32',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  quantityText: {
    marginHorizontal: 15,
    fontSize: 16,
  },
  removeButton: {
    marginTop: 10,
    padding: 5,
  },
  removeButtonText: {
    color: 'red',
    fontSize: 14,
  },
  totalContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  totalText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  placeOrderButton: {
    backgroundColor: '#2E7D32',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
    alignItems: 'center',
  },
  placeOrderText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  deliveryOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  deliveryOption: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 5,
    alignItems: 'center',
  },
  selectedOption: {
    backgroundColor: '#2E7D32',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  addressContainer: {
    marginBottom: 20,
  },
  addressLabel: {
    fontSize: 16,
    marginBottom: 8,
  },
  addressInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  submitButton: {
    backgroundColor: '#2E7D32',
  },
  modalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  errorText: {
    color: '#c62828',
    fontSize: 14,
  },
  selectedOptionText: {
    color: 'white',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
}); 