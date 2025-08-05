import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';

interface UserData {
  name: string;
  email: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export default function SettingsScreen() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const { setUserToken } = useAuth();

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const data = await AsyncStorage.getItem('userData');
      console.log('Retrieved user data from storage:', data);
      if (data) {
        const parsedData = JSON.parse(data);
        console.log('Parsed user data:', parsedData);
        setUserData(parsedData);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('userData');
      setUserToken(null);
      router.replace('/login');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const handleAgriVideos = () => {
    router.push('/(tabs)/videos');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.content}>
          <Text style={styles.title}>Settings</Text>
          
          {userData && (
            <View style={styles.userInfoContainer}>
              <Text style={styles.sectionTitle}>User Information</Text>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Name:</Text>
                <Text style={styles.value}>{userData.name || 'Not provided'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.label}>Email:</Text>
                <Text style={styles.value}>{userData.email || 'Not provided'}</Text>
              </View>
              
              <Text style={styles.sectionTitle}>Address</Text>
              {userData.address ? (
                <>
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>Street:</Text>
                    <Text style={styles.value}>{userData.address.street || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>City:</Text>
                    <Text style={styles.value}>{userData.address.city || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>State:</Text>
                    <Text style={styles.value}>{userData.address.state || 'Not provided'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.label}>PIN Code:</Text>
                    <Text style={styles.value}>{userData.address.pincode || 'Not provided'}</Text>
                  </View>
                </>
              ) : (
                <Text style={styles.noAddressText}>No address information available</Text>
              )}
            </View>
          )}

          
          
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  userInfoContainer: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
    marginTop: 15,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  label: {
    flex: 1,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  value: {
    flex: 2,
    fontSize: 16,
    color: '#333',
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  noAddressText: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 10,
  },
  agriVideosButton: {
    backgroundColor: '#2E7D32',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  agriVideosButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
}); 