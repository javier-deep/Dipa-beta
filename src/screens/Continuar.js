import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions
} from 'react-native';
import { Image } from "expo-image";

const API_URL = 'https://apidipa1.onrender.com/api/auth';
const { width, height } = Dimensions.get('window');

export default function Continuar({ navigation }) {
  const [progress, setProgress] = useState(0.20);
  const [matricula, setMatricula] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Validación de contraseña
  const validatePassword = (password) => {
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /\d/.test(password);
    
    if (!password) {
      return "La contraseña es requerida";
    }
    if (password.length < 6) {
      return "La contraseña debe tener al menos 6 caracteres";
    }
    if (!hasUppercase) {
      return "La contraseña debe tener al menos una mayúscula";
    }
    if (!hasNumber) {
      return "La contraseña debe tener al menos un número";
    }
    return "";
  };

  const handlePasswordChange = (text) => {
    setPassword(text);
    const error = validatePassword(text);
    setPasswordError(error);
  };

  const handleRegister = async () => {
    if (!matricula || !password) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    const passwordValidationError = validatePassword(password);
    if (passwordValidationError) {
      Alert.alert('Error', passwordValidationError);
      return;
    }

    setLoading(true);
    try {
      console.log('Enviando datos:', { matricula, password: '***' }); // Para debugging
      
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ matricula, password }),
      });

      console.log('Status de respuesta:', response.status); // Para debugging

      const data = await response.json();
      console.log('Datos recibidos:', data); // Para debugging

      if (!response.ok) {
        throw new Error(data.message || `Error ${response.status}: ${response.statusText}`);
      }

      setProgress(progress + 0.20);
      navigation.navigate('Datos', { matricula });
    } catch (error) {
      console.error('Error completo:', error); // Para debugging
      
      // Manejo más específico de errores
      if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
        Alert.alert('Error de Conexión', 'No se pudo conectar al servidor. Verifica tu conexión a internet.');
      } else if (error.message.includes('timeout')) {
        Alert.alert('Error de Tiempo', 'La solicitud tardó demasiado. Intenta nuevamente.');
      } else if (error.message.includes('400')) {
        Alert.alert('Error', 'Datos inválidos. Verifica tu matrícula y contraseña.');
      } else if (error.message.includes('409')) {
        Alert.alert('Error', 'Esta matrícula ya está registrada.');
      } else if (error.message.includes('500')) {
        Alert.alert('Error del Servidor', 'Problema interno del servidor. Intenta más tarde.');
      } else {
        Alert.alert('Error', error.message || 'Error desconocido al registrar');
      }
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = matricula && password && !passwordError;

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
        </View>

        <View style={styles.dialogContainer}>
          <Text style={styles.dialogText}>Antes de rugir juntos, necesito conocerte mejor.</Text>
        </View>

        <Image
          source={require('../../assets/continuar.gif')}
          style={styles.image}
        />

        <View style={styles.inputsContainer}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Matrícula</Text>
            <TextInput
              style={styles.input}
              placeholder="Ingresa tu matrícula"
              value={matricula}
              onChangeText={setMatricula}
              autoCapitalize="characters"
              textContentType="username"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Crea tu Contraseña</Text>
            <TextInput
              style={[
                styles.input,
                passwordError && password ? styles.inputError : null
              ]}
              placeholder="Ingresa tu contraseña"
              value={password}
              onChangeText={handlePasswordChange}
              secureTextEntry
            />
            {passwordError && password ? (
              <Text style={styles.errorText}>{passwordError}</Text>
            ) : (
              <Text style={styles.helperText}>
                Debe tener al menos 6 caracteres, una mayúscula y un número
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.continueButton,
            !isFormValid && styles.continueButtonDisabled
          ]}
          onPress={handleRegister}
          disabled={loading || !isFormValid}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.continueButtonText}>CONTINUAR</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: width * 0.05, // 5% del ancho de pantalla
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 20 : 30,
  },
  progressBarContainer: {
   width: '100%',
    height: Platform.OS === 'ios' ? 8 : 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 70,
    marginTop: Platform.OS === 'ios' ? height * 0.06 : height * 0.06,
    marginBottom: height * 0.020,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#274BAB',
  },
  dialogContainer: {
      marginVertical: height * 0.025,
    backgroundColor: '#f0f0f0',
    padding: width * 0.04,
    borderRadius: 10,
    alignItems: 'center',
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,

  },
  dialogText: {
    fontSize: width * 0.045, // 4.5% del ancho de pantalla
    color: '#0056b3',
    textAlign: 'center',
  },
  image: {
    width: width * 0.4, // 60% del ancho de pantalla
    height: width * 0.5, // Mantener aspecto cuadrado
    marginVertical: height * 0.01,
  },
  inputsContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: height * 0.02,
  },
  inputContainer: {
    width: '90%',
    marginVertical: height * 0.015,
  },
  label: {
    fontSize: width * 0.04,
    fontWeight: 'bold',
    color: '#0056b3',
    marginBottom: 10,
  },
  input: {
    width: '100%',
    height: height * 0.06, // 6% de la altura de pantalla
    backgroundColor: '#e8e8e8',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: width * 0.04,
    color: '#000',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: '#ff4444',
    backgroundColor: '#ffebee',
  },
  errorText: {
    color: '#ff4444',
    fontSize: width * 0.035,
    marginTop: 5,
    textAlign: 'left',
  },
  helperText: {
    color: '#666',
    fontSize: width * 0.032,
    marginTop: 5,
    textAlign: 'left',
  },
  continueButton: {
    width: '80%',
    height: height * 0.06,
    backgroundColor: '#0056b3',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: height * 0.04,
  },
  continueButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  continueButtonText: {
    fontSize: width * 0.04,
    color: '#fff',
    fontWeight: 'bold',
  },
});