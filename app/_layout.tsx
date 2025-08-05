import { Stack } from 'expo-router';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';

export default function Layout() {
  return (
    <AuthProvider>
      <CartProvider>
        <Stack screenOptions={{
          headerShown: false
        }} />
      </CartProvider>
    </AuthProvider>
  );
} 