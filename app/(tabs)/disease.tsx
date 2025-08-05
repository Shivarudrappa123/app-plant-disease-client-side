import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const API_BASE_URL = 'http://192.168.170.135:5030'; // For Expo Go on physical device
// const API_BASE_URL = 'http://10.0.2.2:5020'; // For Android emulator
// const API_BASE_URL = 'http://localhost:5020'; // For iOS simulator

interface DiseaseSolution {
  chemical_control?: string[];
  cultural_control?: string[];
  preventive_measures?: string[];
  management?: string[];
}

interface Disease {
  name: string;
  solutions?: DiseaseSolution;
}

interface PredictionResult {
  confidence: number;
  disease: string;
  solutions: {
    general_care: string[];
    status: string;
  };
  timestamp: string;
}

const KNOWN_DISEASES = {
  "Pepper Bell Bacterial Spot": {
    chemical_control: [
      "Apply copper-based bactericides",
      "Use streptomycin sprays (where legally permitted)"
    ],
    cultural_control: [
      "Rotate crops for 2-3 years",
      "Use disease-free seeds and transplants",
      "Avoid overhead irrigation",
      "Remove and destroy infected plant debris"
    ],
    preventive_measures: [
      "Maintain proper plant spacing for good air circulation",
      "Avoid working with plants when they're wet",
      "Use resistant varieties when available"
    ]
  },
  "Potato Early Blight": {
    chemical_control: [
      "Apply fungicides containing chlorothalonil",
      "Use copper-based fungicides",
      "Alternate between different fungicide groups"
    ],
    cultural_control: [
      "Remove infected leaves and destroy them",
      "Practice crop rotation",
      "Maintain proper plant nutrition"
    ],
    preventive_measures: [
      "Space plants properly",
      "Mulch around plants",
      "Water at the base of plants"
    ]
  },
  "Potato Late Blight": {
    chemical_control: [
      "Apply protective fungicides (mancozeb, chlorothalonil)",
      "Use systemic fungicides in severe cases",
      "Treat seed potatoes with fungicide before planting"
    ],
    cultural_control: [
      "Destroy all infected plants and tubers",
      "Hill soil around plants",
      "Harvest tubers when vines are dead"
    ],
    preventive_measures: [
      "Plant resistant varieties",
      "Improve field drainage",
      "Monitor weather conditions"
    ]
  },
  "Tomato Bacterial Spot": {
    chemical_control: [
      "Apply copper-based bactericides",
      "Use disease-control biofungicides"
    ],
    cultural_control: [
      "Remove infected plants",
      "Avoid overhead irrigation",
      "Practice crop rotation"
    ],
    preventive_measures: [
      "Use disease-free seeds",
      "Maintain proper spacing",
      "Keep foliage dry"
    ]
  },
  "Tomato Early Blight": {
    chemical_control: [
      "Apply fungicides (chlorothalonil, mancozeb)",
      "Use copper-based products"
    ],
    cultural_control: [
      "Remove lower infected leaves",
      "Maintain adequate nutrition",
      "Provide good air circulation"
    ],
    preventive_measures: [
      "Mulch around plants",
      "Stake or cage plants",
      "Water at the base of plants"
    ]
  },
  "Tomato Late Blight": {
    chemical_control: [
      "Apply preventive fungicides",
      "Use systemic fungicides when disease pressure is high"
    ],
    cultural_control: [
      "Remove and destroy infected plants",
      "Improve drainage",
      "Space plants properly"
    ],
    preventive_measures: [
      "Monitor weather conditions",
      "Use resistant varieties",
      "Avoid overhead irrigation"
    ]
  },
  "Tomato Leaf Mold": {
    chemical_control: [
      "Apply fungicides (chlorothalonil)",
      "Use copper-based products"
    ],
    cultural_control: [
      "Improve greenhouse ventilation",
      "Remove infected leaves",
      "Reduce humidity"
    ],
    preventive_measures: [
      "Space plants properly",
      "Avoid leaf wetness",
      "Maintain good air circulation"
    ]
  },
  "Tomato Septoria Leaf Spot": {
    chemical_control: [
      "Apply fungicides (chlorothalonil, copper)",
      "Use organic fungicides"
    ],
    cultural_control: [
      "Remove infected leaves",
      "Practice crop rotation",
      "Avoid overhead watering"
    ],
    preventive_measures: [
      "Mulch around plants",
      "Space plants properly",
      "Keep garden free of weeds"
    ]
  },
  "Tomato Spider Mites": {
    chemical_control: [
      "Apply miticides",
      "Use insecticidal soaps",
      "Apply neem oil"
    ],
    cultural_control: [
      "Increase humidity",
      "Remove heavily infested leaves",
      "Use strong water sprays"
    ],
    preventive_measures: [
      "Monitor plants regularly",
      "Maintain plant vigor",
      "Introduce beneficial predators"
    ]
  },
  "Tomato Target Spot": {
    chemical_control: [
      "Apply fungicides (azoxystrobin)",
      "Use copper-based products"
    ],
    cultural_control: [
      "Remove infected leaves",
      "Improve air circulation",
      "Avoid overhead irrigation"
    ],
    preventive_measures: [
      "Space plants properly",
      "Maintain proper nutrition",
      "Practice crop rotation"
    ]
  },
  "Tomato Mosaic Virus": {
    management: [
      "Remove and destroy infected plants",
      "Control weed hosts",
      "Use virus-resistant varieties"
    ],
    preventive_measures: [
      "Use certified disease-free seeds",
      "Disinfect tools and hands",
      "Control insects that spread the virus"
    ]
  },
  "Tomato Yellow Leaf Curl Virus": {
    management: [
      "Remove and destroy infected plants",
      "Control whitefly populations",
      "Use resistant varieties"
    ],
    preventive_measures: [
      "Use reflective mulches",
      "Install insect screens",
      "Plant early in the season"
    ]
  }
};

export default function DiseaseScreen() {
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);

  const predictDisease = async (imageUri: string) => {
    try {
      setLoading(true);
      console.log('Starting image upload...');
      
      const formData = new FormData();
      formData.append('image', {
        uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
        type: 'image/jpeg',
        name: 'upload.jpg',
      } as any);

      console.log('Sending request to:', `${API_BASE_URL}/predict`);
      
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server response:', errorText);
        throw new Error(`Server error: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      console.log('Server response:', data);
      setResult(data);
    } catch (error) {
      console.error('Upload error:', error);
      if (error instanceof Error) {
        if (error.message.includes('Network request failed')) {
          Alert.alert(
            'Connection Error',
            'Could not connect to the server. Please check:\n\n' +
            '1. Flask server is running\n' +
            '2. Correct IP address (192.168.170.135)\n' +
            '3. Port 5030 is open\n' +
            '4. No firewall blocking the connection'
          );
        } else {
          Alert.alert('Error', error.message);
        }
      } else {
        Alert.alert('Error', 'An unknown error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      console.log('Starting image picker...');
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
        return;
      }

      console.log('Launching image library...');
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      console.log('Image picker result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedImage = result.assets[0];
        console.log('Selected image:', selectedImage);
        
        // Check if the image URI is valid
        if (!selectedImage.uri) {
          throw new Error('Invalid image URI');
        }

        setImage(selectedImage.uri);
        setResult(null);
        
        // Add a small delay before uploading
        setTimeout(async () => {
          try {
            await predictDisease(selectedImage.uri);
          } catch (error) {
            console.error('Error predicting disease:', error);
            Alert.alert('Error', 'Failed to analyze image. Please try again.');
          }
        }, 100);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert(
        'Error',
        'Failed to pick image. Please make sure you have granted the necessary permissions and try again.'
      );
    }
  };

  const takePhoto = async () => {
    try {
      console.log('Starting camera...');
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Sorry, we need camera permissions to make this work!');
        return;
      }

      console.log('Launching camera...');
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      console.log('Camera result:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const capturedImage = result.assets[0];
        console.log('Captured image:', capturedImage);
        
        // Check if the image URI is valid
        if (!capturedImage.uri) {
          throw new Error('Invalid image URI');
        }

        setImage(capturedImage.uri);
        setResult(null);
        
        // Add a small delay before uploading
        setTimeout(async () => {
          try {
            await predictDisease(capturedImage.uri);
          } catch (error) {
            console.error('Error predicting disease:', error);
            Alert.alert('Error', 'Failed to analyze image. Please try again.');
          }
        }, 100);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert(
        'Error',
        'Failed to take photo. Please make sure you have granted the necessary permissions and try again.'
      );
    }
  };

  const renderDiseaseSolutions = (solutions: DiseaseSolution | undefined) => {
    if (!solutions) return null;

    const sections = [
      { title: 'Chemical Control', items: solutions.chemical_control },
      { title: 'Cultural Control', items: solutions.cultural_control },
      { title: 'Preventive Measures', items: solutions.preventive_measures },
      { title: 'Management', items: solutions.management },
    ];

    return sections.map((section, index) => {
      if (!section.items || section.items.length === 0) return null;
      
      return (
        <View key={index} style={styles.solutionSection}>
          <Text style={styles.solutionTitle}>{section.title}:</Text>
          {section.items.map((item, itemIndex) => (
            <Text key={itemIndex} style={styles.solutionItem}>
              • {item}
            </Text>
          ))}
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>AbhiRuddhi</Text>
            <Text style={styles.title}>Plant Disease Detection</Text>
          </View>
          
          <View style={styles.imageContainer}>
            {image ? (
              <Image source={{ uri: image }} style={styles.image} />
            ) : (
              <View style={styles.placeholder}>
                <MaterialCommunityIcons name="leaf" size={60} color="#2E7D32" />
                <Text style={styles.placeholderText}>No image selected</Text>
              </View>
            )}
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={[styles.button, loading && styles.disabledButton]} 
              onPress={takePhoto}
              disabled={loading}
            >
              <MaterialCommunityIcons name="camera" size={24} color="#fff" />
              <Text style={styles.buttonText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.button, loading && styles.disabledButton]} 
              onPress={pickImage}
              disabled={loading}
            >
              <MaterialCommunityIcons name="image" size={24} color="#fff" />
              <Text style={styles.buttonText}>Pick Image</Text>
            </TouchableOpacity>
          </View>

          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#2E7D32" />
              <Text style={styles.loadingText}>Analyzing image...</Text>
            </View>
          )}

          {result && (
            <View style={styles.resultContainer}>
              <Text style={styles.resultTitle}>Detection Result:</Text>
              <View style={styles.resultContent}>
                <Text style={styles.diseaseName}>{result.disease || 'Unknown'}</Text>
                <Text style={styles.confidenceText}>
                  Confidence: {result.confidence?.toFixed(2) || '0'}%
                </Text>
                <Text style={styles.statusText}>
                  Status: <Text style={styles.statusValue}>{result.solutions?.status || 'Unknown'}</Text>
                </Text>
                <Text style={styles.recommendationsTitle}>General Care:</Text>
                {(result.solutions?.general_care || []).map((care, index) => (
                  <Text key={index} style={styles.recommendationText}>
                    • {care}
                  </Text>
                ))}
                <Text style={styles.timestampText}>
                  Analyzed at: {result.timestamp ? new Date(result.timestamp).toLocaleString() : 'Unknown'}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.diseasesContainer}>
            <Text style={styles.sectionTitle}>Known Plant Diseases</Text>
            {Object.entries(KNOWN_DISEASES).map(([diseaseName, diseaseInfo]) => (
              <View key={diseaseName} style={styles.diseaseItem}>
                <Text style={styles.diseaseName}>{diseaseName}</Text>
                {renderDiseaseSolutions(diseaseInfo)}
              </View>
            ))}
          </View>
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
  imageContainer: {
    width: '100%',
    height: 300,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#2E7D32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    flex: 0.48,
  },
  disabledButton: {
    backgroundColor: '#81C784',
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  resultContainer: {
    backgroundColor: '#f5f5f5',
    padding: 20,
    borderRadius: 12,
    marginTop: 20,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
  },
  resultContent: {
    marginTop: 10,
  },
  confidenceText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  recommendationText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    marginLeft: 10,
  },
  timestampText: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
  },
  diseasesContainer: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 15,
  },
  diseaseItem: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  diseaseName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  solutionSection: {
    marginTop: 10,
    marginBottom: 5,
  },
  solutionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 5,
  },
  solutionItem: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    marginBottom: 3,
  },
  statusText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  statusValue: {
    color: '#2E7D32',
    fontWeight: 'bold',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 10,
  },
}); 