import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Dimensions,
  StatusBar,
  Animated,
  Modal,
  Alert,
  TextInput,
  Keyboard,
  Linking,
  Platform
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import FlamaGif from '../../assets/flama-1.gif';
import { useAuth } from '../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Obtener dimensiones de pantalla y calcular responsividad
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const frases = [
  "¡Ruge con conocimiento! Un león bien capacitado siempre está un paso adelante.",
  "La sabiduría es la mejor defensa. Prepárate para cualquier desafío.",
  "La educación es la clave para sobrevivir en la jungla de la vida.",
  "Conocimiento es poder. ¡Prepárate para la aventura!",
  "La preparación es la mejor defensa. ¡Conviértete en un experto!",
  "La curiosidad es el primer paso hacia el conocimiento. ¡Explora y aprende!",
  "La naturaleza es tu maestra. Aprende de ella y sobrevive.",
  "La valentía no es la ausencia de miedo, sino la capacidad de enfrentarlo con conocimiento.",
  "La supervivencia es un arte. Aprende las técnicas y conviértete en un maestro.",
];

// Función para obtener dimensiones responsivas
const getResponsiveDimensions = () => {
  const isTablet = screenWidth >= 768;
  const isLandscape = screenWidth > screenHeight;
  
  return {
    isTablet,
    isLandscape,
    screenWidth,
    screenHeight,
    columns: isTablet ? (isLandscape ? 3 : 2) : 1,
    horizontalPadding: isTablet ? 30 : 20,
    cardWidth: isTablet 
      ? (screenWidth - (isLandscape ? 90 : 70)) / (isLandscape ? 3 : 2)
      : screenWidth - 40,
    cardHeight: isTablet ? 200 : (screenWidth - 40) * 0.65,
    titleFontSize: isTablet ? 28 : 24,
    cardTitleSize: isTablet ? 18 : 16,
    bodyTextSize: isTablet ? 18 : 16,
    smallTextSize: isTablet ? 14 : 12,
  };
};

// Hook personalizado para dimensiones responsivas
const useResponsiveDimensions = () => {
  const [dimensions, setDimensions] = useState(getResponsiveDimensions());

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', () => {
      setDimensions(getResponsiveDimensions());
    });

    return () => subscription?.remove();
  }, []);

  return dimensions;
};

export default function App({ navigation }) {
  const { user } = useAuth();
  const [customAvatar, setCustomAvatar] = useState(null);
  const [selectedAccessory, setSelectedAccessory] = useState('default');
  const [userData, setUserData] = useState({
    avatarConfig: null,
    avatarBase: 'leon'
  });
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [completedCourses, setCompletedCourses] = useState(0);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [showCompletionCode, setShowCompletionCode] = useState(null);
  const [isValidating, setIsValidating] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockTimeLeft, setBlockTimeLeft] = useState(0);
  const [selectedSede, setSelectedSede] = useState('all');
  const [sedes, setSedes] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [completedCoursesList, setCompletedCoursesList] = useState([]);
  const [alertActive, setAlertActive] = useState(false);
  const [fraseActual, setFraseActual] = useState('');
  
  const textInputRef = useRef(null);
  const blockTimerRef = useRef(null);
  const responsiveDims = useResponsiveDimensions();

  const getAvatarPNG = (accessory) => {
    switch (accessory) {
      case 'glasses':
        return require('../../assets/avatar/LeonLentes.png');
      case 'hat':
        return require('../../assets/avatar/LeonGorra.png');
      case 'book':
        return require('../../assets/avatar/LeonLibro.png');
      default:
        return require('../../assets/avatar/LeonSimple.png');
    }
  };

  const getAvatarSource = () => {
    if (customAvatar) {
      if (customAvatar.startsWith('/') || customAvatar.startsWith('file://')) {
        return { uri: customAvatar.startsWith('file://') ? customAvatar : `file://${customAvatar}` };
      } else if (customAvatar.startsWith('data:')) {
        return { uri: customAvatar };
      } else {
        return { uri: customAvatar };
      }
    } else if (userData?.avatarImage) {
      return { uri: `data:image/png;base64,${userData.avatarImage}` };
    } else {
      return getAvatarPNG(selectedAccessory);
    }
  };

  const [achievements, setAchievements] = useState({
    dipaLover: false,
    instagramFollower: false,
    socialInfluencer: false
  });

  useEffect(() => {
    const loadAchievements = async () => {
      try {
        const savedAchievements = await AsyncStorage.getItem('userAchievements');
        if (savedAchievements) {
          setAchievements(JSON.parse(savedAchievements));
        }
      } catch (error) {
        console.error('Error loading achievements:', error);
      }
    };
    loadAchievements();
  }, []);

  useEffect(() => {
    const loadAvatar = async () => {
      try {
        if (user?.matricula) {
          setUserData({
            avatarConfig: user.avatarConfig || null,
            avatarBase: user.avatarBase || 'leon'
          });
          const storedAvatar = await AsyncStorage.getItem(`customAvatar_${user.matricula}`);
          const storedAvatarData = await AsyncStorage.getItem(`avatarData_${user.matricula}`);
          if (storedAvatar) {
            setCustomAvatar(storedAvatar);
          } else if (storedAvatarData) {
            const avatarData = JSON.parse(storedAvatarData);
            if (avatarData.imagen_png) {
              setCustomAvatar(avatarData.imagen_png);
            }
            if (avatarData.accessory) {
              setSelectedAccessory(avatarData.accessory);
            }
          } else {
            setCustomAvatar(null);
            setSelectedAccessory('default');
          }
        }
      } catch (error) {
        console.log('Error loading avatar:', error);
      }
    };
    loadAvatar();
  }, [user]);

  const obtenerFraseAleatoria = () => {
    let nuevaFrase = fraseActual;
    while (nuevaFrase === fraseActual) {
      const indice = Math.floor(Math.random() * frases.length);
      nuevaFrase = frases[indice];
    }
    return nuevaFrase;
  };

  useEffect(() => {
    setFraseActual(obtenerFraseAleatoria());

    const interval = setInterval(() => {
      setFraseActual(obtenerFraseAleatoria());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const showAlert = (title, message, options = {}) => {
    if (alertActive) return;
    setAlertActive(true);
    Alert.alert(
      title,
      message,
      [
        {
          text: options.okText || 'OK',
          onPress: () => {
            setAlertActive(false);
            if (options.onOk) options.onOk();
          },
          style: options.okStyle || 'default'
        },
        ...(options.cancelText ? [
          {
            text: options.cancelText,
            onPress: () => {
              setAlertActive(false);
              if (options.onCancel) options.onCancel();
            },
            style: 'cancel'
          }
        ] : [])
      ],
      { cancelable: options.cancelable !== false }
    );
  };

  // Función para hashear códigos
  const hashCode = (code) => {
    let hash = 0;
    for (let i = 0; i < code.length; i++) {
      const char = code.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString();
  };

  // Validar formato de código
  const validateCodeFormat = (code) => {
    const codeRegex = /^[A-Z0-9]{6,12}$/;
    return codeRegex.test(code);
  };

  // Generar código seguro aleatorio
  const generateSecureCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Cargar sedes y cursos completados al montar
  useEffect(() => {
    fetchSedes();
    if (user?.id_alumno) {
      loadCompletedCourses();
    }
  }, [user?.id_alumno]);

  // Cargar cursos cuando cambia la sede o cursos completados
  useEffect(() => {
    fetchCourses();
  }, [selectedSede, completedCoursesList]);

  const fetchCourses = () => {
    const sedeParam = selectedSede !== 'all' && !isNaN(selectedSede)
      ? `?sede=${parseInt(selectedSede, 10)}`
      : '';

    fetch(`https://apidipa1.onrender.com/api/cursos${sedeParam}`)
      .then(res => {
        if (!res.ok) throw new Error('Error en la respuesta del servidor');
        return res.json();
      })
      .then(data => {
        const formatted = data.map(curso => ({
          id: curso.id,
          title: curso.titulo,
          icon: "📘",
          color: "#1a397c",
          codeHash: curso.hash_codigo,
          completed: completedCoursesList.some(c => c.id === curso.id),
          details: {
            description: curso.descripcion,
            modality: curso.modalidad,
            duration: curso.duracion,
            location: curso.sede_nombre || `Sede ${curso.sede}`,
            callToAction: "Información del curso",
            schedule: `${curso.hora_inicio} - ${curso.hora_fin}`,
            requirements: curso.requisitos
          }
        }));
        setCoursesList(formatted);
      })
      .catch(err => {
        console.error('Error cargando cursos:', err);
        showAlert("Error", "No se pudieron cargar los cursos. Intenta más tarde.");
      });
  };

  const fetchSedes = () => {
    fetch('https://apidipa1.onrender.com/api/cursos/sedes')
      .then(res => {
        if (!res.ok) throw new Error('Error al cargar sedes');
        return res.json();
      })
      .then(data => {
        setSedes([
          { id: 'all', name: 'Todas las sedes' },
          ...data.map(sede => ({
            id: sede.id.toString(),
            name: sede.nombre
          }))
        ]);
      })
      .catch(err => {
        console.error('Error cargando sedes:', err);
        showAlert("Error", "No se pudieron cargar las sedes. Intenta más tarde.");
      });
  };

  const loadCompletedCourses = async () => {
    try {
      const response = await fetch(`https://apidipa1.onrender.com/api/cursos/completados/${user.id_alumno}`);
      if (response.ok) {
        const data = await response.json();
        setCompletedCoursesList(data);
        setCompletedCourses(data.length);
        setCoursesList(prevCourses =>
          prevCourses.map(course => ({
            ...course,
            completed: data.some(completed => completed.id === course.id)
          }))
        );
      }
    } catch (error) {
      console.error('Error al cargar cursos completados:', error);
      showAlert("Error", "No se pudieron cargar los cursos completados.");
    }
  };

  // Timer para el bloqueo temporal
  useEffect(() => {
    if (isBlocked && blockTimeLeft > 0) {
      blockTimerRef.current = setTimeout(() => {
        setBlockTimeLeft(blockTimeLeft - 1);
      }, 1000);
    } else if (blockTimeLeft === 0 && isBlocked) {
      setIsBlocked(false);
      setAttemptCount(0);
    }

    return () => {
      if (blockTimerRef.current) {
        clearTimeout(blockTimerRef.current);
      }
    };
  }, [isBlocked, blockTimeLeft]);

  const showCodeInputModal = () => {
    // Limpiar estados antes de abrir el modal
    setManualCode('');
    setIsValidating(false);
    setShowCodeInput(true);
    // NO cerrar el modal de curso aquí, solo abrir el de código
  };

  const verifyManualCode = async () => {
    // Prevenir múltiples llamadas si ya está validando
    if (isValidating) return;

    if (!user?.id_alumno) {
      showAlert("Error", "Debes iniciar sesión para validar cursos", {
        okText: "Entendido",
        okStyle: "destructive"
      });
      return;
    }

    if (isBlocked) {
      showAlert(
        "Acceso Bloqueado",
        `Esperá ${blockTimeLeft} segundos antes de intentar nuevamente.`,
        { okText: "OK" }
      );
      return;
    }

    const trimmedCode = manualCode.trim();

    if (!trimmedCode) {
      showAlert("Error", "Por favor ingresa el código de finalización");
      return;
    }

    if (!validateCodeFormat(trimmedCode)) {
      showAlert(
        "Formato Incorrecto",
        "El código debe tener entre 6-12 caracteres alfanuméricos",
        { okText: "Entendido" }
      );
      return;
    }

    setIsValidating(true);

    try {
      const res = await fetch("https://apidipa1.onrender.com/api/cursos/validar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo: trimmedCode,
          alumnoId: user.id_alumno
        })
      });

      const data = await res.json();

      if (res.ok && data.valid) {
        // Cerrar AMBOS modales antes de mostrar el de éxito
        setShowCodeInput(false);
        setSelectedCourse(null); // CERRAR también el modal del curso
        setManualCode('');
        
        // Recargar cursos completados
        await loadCompletedCourses();
        
        // Resetear contadores
        setAttemptCount(0);
        
        // Mostrar modal de éxito
        setShowCompletionCode({
          type: 'image',
          image: FlamaGif,
          title: `🔥 ¡Felicidades! Has completado el curso "${data.curso.titulo}" 🔥`
        });
      } else {
        throw new Error(data.message || "Código inválido");
      }
    } catch (err) {
      const newAttemptCount = attemptCount + 1;
      setAttemptCount(newAttemptCount);

      if (newAttemptCount >= 3) {
        setIsBlocked(true);
        setBlockTimeLeft(30);
        setShowCodeInput(false);
        setManualCode('');
        showAlert(
          "Demasiados Intentos",
          "Has superado el número máximo de intentos. Bloqueado por 30 segundos.",
          { okText: "Entendido" }
        );
      } else {
        showAlert(
          "Código incorrecto",
          `${err.message}. Intentos restantes: ${3 - newAttemptCount}`,
          { okText: "Intentar de nuevo" }
        );
      }
    } finally {
      setIsValidating(false);
    }
  };

  const SedeSelector = () => (
    <View style={[styles.sedeSelectorContainer, { paddingHorizontal: responsiveDims.horizontalPadding }]}>
      <Text style={[styles.sedeSelectorLabel, { fontSize: responsiveDims.smallTextSize }]}>
        Filtrar por sede:
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sedeSelector}
      >
        {sedes.map(sede => (
          <TouchableOpacity
            key={sede.id}
            style={[
              styles.sedeOption,
              selectedSede === sede.id && styles.sedeOptionSelected,
              { paddingHorizontal: responsiveDims.isTablet ? 20 : 15 }
            ]}
            onPress={() => setSelectedSede(sede.id)}
          >
            <Text style={[
              styles.sedeOptionText,
              selectedSede === sede.id && styles.sedeOptionTextSelected,
              { fontSize: responsiveDims.smallTextSize }
            ]}>
              {sede.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const FlipCard = ({ course }) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    const [flipped, setFlipped] = useState(false);

    const frontInterpolate = animatedValue.interpolate({
      inputRange: [0, 180],
      outputRange: ['0deg', '180deg']
    });

    const backInterpolate = animatedValue.interpolate({
      inputRange: [0, 180],
      outputRange: ['180deg', '360deg']
    });

    const flipCard = () => {
      if (flipped) {
        Animated.spring(animatedValue, {
          toValue: 0,
          friction: 8,
          tension: 10,
          useNativeDriver: true,
        }).start();
      } else {
        Animated.spring(animatedValue, {
          toValue: 180,
          friction: 8,
          tension: 10,
          useNativeDriver: true,
        }).start();
      }
      setFlipped(!flipped);
    };

    const showCourseDetails = () => {
      setSelectedCourse(course);
    };

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={flipCard}
        style={[
          styles.card,
          course.id === 1 && styles.highlightedCard,
          course.completed && styles.completedCard,
          {
            width: responsiveDims.cardWidth,
            height: responsiveDims.cardHeight,
            marginBottom: responsiveDims.isTablet ? 25 : 20,
          }
        ]}
      >
        <Animated.View style={[
          styles.flipCard,
          { transform: [{ rotateY: frontInterpolate }] },
          { backgroundColor: course.color }
        ]}>
          <View style={styles.cardContent}>
            <Text style={[styles.cardIcon, { fontSize: responsiveDims.isTablet ? 50 : 40 }]}>
              {course.icon}
            </Text>
            <Text style={[styles.cardTitle, { fontSize: responsiveDims.cardTitleSize }]}>
              {course.title}
            </Text>
            {course.completed && (
              <View style={styles.completedBadge}>
                <Ionicons name="checkmark-circle" size={responsiveDims.isTablet ? 28 : 24} color="white" />
              </View>
            )}
            <Text style={[styles.cardHint, { fontSize: responsiveDims.smallTextSize }]}>
              Toca para voltear
            </Text>
          </View>
        </Animated.View>

        <Animated.View style={[
          styles.flipCard,
          styles.flipCardBack,
          { transform: [{ rotateY: backInterpolate }] }
        ]}>
          <View style={styles.cardBackContent}>
            <Text style={[
              styles.detailCardTitle,
              {
                color: course.color,
                fontSize: responsiveDims.cardTitleSize
              }
            ]}>
              {course.title}
            </Text>
            <Text style={[styles.detailCardDescription, { fontSize: responsiveDims.bodyTextSize }]}>
              {course.details.description.substring(0, responsiveDims.isTablet ? 100 : 60)}...
            </Text>
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  backgroundColor: course.color,
                  paddingHorizontal: responsiveDims.isTablet ? 24 : 16,
                  paddingVertical: responsiveDims.isTablet ? 12 : 8,
                }
              ]}
              onPress={showCourseDetails}
            >
              <Text style={[
                styles.actionButtonText,
                { fontSize: responsiveDims.smallTextSize }
              ]}>
                {course.details.callToAction}
              </Text>
            </TouchableOpacity>

            {course.completed && (
              <View style={styles.completedTextContainer}>
                <Ionicons name="checkmark-circle" size={responsiveDims.isTablet ? 18 : 16} color="green" />
                <Text style={[styles.completedText, { fontSize: responsiveDims.smallTextSize }]}>
                  Curso completado
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  const CourseDetailsModal = ({ course, onClose }) => {
    if (!course) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={!!course && !showCodeInput} // Solo mostrar si no hay modal de código abierto
        onRequestClose={onClose}
      >
        <View style={styles.modalContainer}>
          <View style={[
            styles.modalContent,
            {
              width: responsiveDims.isTablet ? '80%' : '90%',
              maxHeight: responsiveDims.isTablet ? '90%' : '85%',
            }
          ]}>
            <View style={[styles.modalHeader, { backgroundColor: course.color }]}>
              <Text style={[styles.modalTitle, { fontSize: responsiveDims.isTablet ? 26 : 22 }]}>
                {course.title}
              </Text>
              <Text style={[styles.modalSubtitle, { fontSize: responsiveDims.bodyTextSize }]}>
                Intervenciones oportunas
              </Text>

              {course.completed && (
                <View style={styles.modalCompletedBadge}>
                  <Ionicons name="checkmark-circle" size={responsiveDims.isTablet ? 24 : 20} color="white" />
                  <Text style={[styles.modalCompletedText, { fontSize: responsiveDims.smallTextSize }]}>
                    Completado
                  </Text>
                </View>
              )}
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={[styles.modalDescription, { fontSize: responsiveDims.bodyTextSize }]}>
                {course.details.description}
              </Text>

              <View style={[
                styles.modalFeatures,
                responsiveDims.isTablet && { justifyContent: 'space-around' }
              ]}>
                <View style={[
                  styles.modalFeatureBox,
                  {
                    backgroundColor: course.color,
                    width: responsiveDims.isTablet ? '45%' : '48%',
                    padding: responsiveDims.isTablet ? 16 : 12,
                  }
                ]}>
                  <Text style={[styles.modalFeatureText, { fontSize: responsiveDims.smallTextSize }]}>
                    {course.details.modality}
                  </Text>
                </View>
                <View style={[
                  styles.modalFeatureBox,
                  {
                    backgroundColor: course.color,
                    width: responsiveDims.isTablet ? '45%' : '48%',
                    padding: responsiveDims.isTablet ? 16 : 12,
                  }
                ]}>
                  <Text style={[styles.modalFeatureText, { fontSize: responsiveDims.smallTextSize }]}>
                    {course.details.duration}
                  </Text>
                </View>
              </View>

              <View style={styles.modalInfoItem}>
                <Ionicons name="location-outline" size={responsiveDims.isTablet ? 24 : 20} color="#555" />
                <Text style={[styles.modalInfoText, { fontSize: responsiveDims.smallTextSize }]}>
                  {course.details.location}
                </Text>
              </View>

              <View style={styles.modalInfoItem}>
                <Ionicons name="time-outline" size={responsiveDims.isTablet ? 24 : 20} color="#555" />
                <Text style={[styles.modalInfoText, { fontSize: responsiveDims.smallTextSize }]}>
                  {course.details.schedule}
                </Text>
              </View>

              <View style={styles.modalInfoItem}>
                <Ionicons name="alert-circle-outline" size={responsiveDims.isTablet ? 24 : 20} color="#555" />
                <Text style={[styles.modalInfoText, { fontSize: responsiveDims.smallTextSize }]}>
                  Requisitos: {course.details.requirements}
                </Text>
              </View>

              {!course.completed && (
                <View>
                  <TouchableOpacity
                    style={[
                      styles.scanQrButton,
                      {
                        backgroundColor: isBlocked ? '#cccccc' : course.color,
                        paddingVertical: responsiveDims.isTablet ? 16 : 12,
                      }
                    ]}
                    onPress={showCodeInputModal}
                    disabled={isBlocked}
                  >
                    <Ionicons name="pencil-outline" size={responsiveDims.isTablet ? 24 : 20} color="white" />
                    <Text style={[styles.scanQrButtonText, { fontSize: responsiveDims.bodyTextSize }]}>
                      {isBlocked ? `Bloqueado (${blockTimeLeft}s)` : 'Ingresar código de finalización'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.whatsappButton,
                      {
                        paddingVertical: responsiveDims.isTablet ? 14 : 10,
                        paddingHorizontal: responsiveDims.isTablet ? 30 : 24,
                      }
                    ]}
                    onPress={() => {
                      Linking.openURL('https://api.whatsapp.com/send?phone=3315857228');
                    }}
                  >
                    <Ionicons name="logo-whatsapp" size={responsiveDims.isTablet ? 24 : 20} color="#fff" style={{ marginRight: 8 }} />
                    <Text style={[styles.whatsappButtonText, { fontSize: responsiveDims.bodyTextSize }]}>
                      Quiero inscribirme
                    </Text>
                  </TouchableOpacity>

                  <Text style={[styles.codeHintText, { fontSize: responsiveDims.smallTextSize }]}>
                    El instructor te proporcionará un código al finalizar el curso
                  </Text>
                  {attemptCount > 0 && (
                    <Text style={[styles.warningText, { fontSize: responsiveDims.smallTextSize }]}>
                      Intentos restantes: {3 - attemptCount}
                    </Text>
                  )}
                </View>
              )}

              {course.completed && (
                <View style={[styles.completedCourseInfo, { padding: responsiveDims.isTablet ? 20 : 15 }]}>
                  <Ionicons name="checkmark-circle" size={responsiveDims.isTablet ? 40 : 30} color="green" />
                  <Text style={[styles.completedCourseText, { fontSize: responsiveDims.bodyTextSize }]}>
                    Este curso ha sido completado exitosamente
                  </Text>
                  <TouchableOpacity
                    style={styles.showCodeButton}
                    onPress={() => setShowCompletionCode({
                      type: 'code',
                      code: course.completionCode || 'COMPLETADO'
                    })}
                  >
                    <Text style={[styles.showCodeButtonText, { fontSize: responsiveDims.smallTextSize }]}>
                      Ver código de completado
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.modalCloseButton,
                {
                  backgroundColor: course.color,
                  paddingVertical: responsiveDims.isTablet ? 18 : 15,
                }
              ]}
              onPress={onClose}
            >
              <Text style={[styles.modalCloseText, { fontSize: responsiveDims.bodyTextSize }]}>
                Cerrar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const CodeInputModal = () => {
    const [localCode, setLocalCode] = useState('');

    // Limpiar el código local cuando se abre el modal
    useEffect(() => {
      if (showCodeInput) {
        setLocalCode('');
        const timer = setTimeout(() => {
          textInputRef.current?.focus();
        }, 100);
        return () => clearTimeout(timer);
      }
    }, [showCodeInput]);

    const handleCodeChange = (text) => {
      const cleanText = text.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 12);
      setLocalCode(cleanText);
    };

    const handleSubmit = () => {
      if (!localCode.trim() || isValidating) return;
      
      setManualCode(localCode.trim());
      // Llamar a verifyManualCode después de un pequeño delay para asegurar que el estado se actualice
      setTimeout(() => {
        verifyManualCode();
      }, 100);
    };

    const handleClose = () => {
      setShowCodeInput(false);
      setLocalCode('');
      setManualCode('');
    };

    if (!showCodeInput) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={showCodeInput}
        onRequestClose={handleClose}
      >
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={Keyboard.dismiss}
        >
          <View style={[
            styles.modalContent,
            {
              width: responsiveDims.isTablet ? '70%' : '90%',
              maxHeight: responsiveDims.isTablet ? '80%' : '85%',
            }
          ]}>
            <View style={[styles.modalHeader, { backgroundColor: '#1a397c' }]}>
              <Text style={[styles.modalTitle, { fontSize: responsiveDims.isTablet ? 26 : 22 }]}>
                Código de Finalización
              </Text>
              <Text style={[styles.modalSubtitle, { fontSize: responsiveDims.bodyTextSize }]}>
                Ingresa el código proporcionado por tu instructor
              </Text>
              {isBlocked && (
                <Text style={[styles.blockWarning, { fontSize: responsiveDims.smallTextSize }]}>
                  Acceso bloqueado por {blockTimeLeft} segundos
                </Text>
              )}
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.modalDescription, { fontSize: responsiveDims.bodyTextSize }]}>
                Al finalizar el curso, el instructor te dará un código de 6-12 caracteres para validar tu asistencia.
              </Text>

              <View style={styles.codeInputContainer}>
                <TextInput
                  ref={textInputRef}
                  style={[
                    styles.codeInput,
                    isBlocked && styles.codeInputDisabled,
                    {
                      fontSize: responsiveDims.isTablet ? 22 : 18,
                      paddingVertical: responsiveDims.isTablet ? 20 : 15,
                    }
                  ]}
                  placeholder="Ej: 20AS7Q"
                  value={localCode}
                  onChangeText={handleCodeChange}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholderTextColor="#999"
                  keyboardType="default"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  editable={!isBlocked && !isValidating}
                  maxLength={12}
                  selectTextOnFocus={true}
                />
                <Text style={[styles.characterCount, { fontSize: responsiveDims.smallTextSize }]}>
                  {localCode.length}/12 caracteres
                </Text>
              </View>

              {attemptCount > 0 && !isBlocked && (
                <Text style={[styles.warningText, { fontSize: responsiveDims.smallTextSize }]}>
                  ⚠️ Intentos restantes: {3 - attemptCount}
                </Text>
              )}

              <View style={[
                styles.codeInputButtons,
                responsiveDims.isTablet && { marginTop: 30 }
              ]}>
                <TouchableOpacity
                  style={[
                    styles.codeInputButton,
                    {
                      backgroundColor: isBlocked || isValidating || !localCode.trim()
                        ? '#cccccc'
                        : '#1a397c',
                      paddingVertical: responsiveDims.isTablet ? 16 : 12,
                      flex: 1,
                      marginRight: 10,
                    }
                  ]}
                  onPress={handleSubmit}
                  disabled={isBlocked || isValidating || !localCode.trim()}
                >
                  <Text style={[
                    styles.codeInputButtonText,
                    {
                      color: isBlocked || isValidating || !localCode.trim() ? '#666' : 'white',
                      fontSize: responsiveDims.bodyTextSize
                    }
                  ]}>
                    {isValidating ? 'Validando...' : 'Validar'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.codeInputButton,
                    {
                      backgroundColor: '#666',
                      paddingVertical: responsiveDims.isTablet ? 16 : 12,
                      flex: 1,
                    }
                  ]}
                  onPress={handleClose}
                  disabled={isValidating}
                >
                  <Text style={[
                    styles.codeInputButtonText,
                    {
                      color: 'white',
                      fontSize: responsiveDims.bodyTextSize
                    }
                  ]}>
                    Cancelar
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  };

  const CompletionCodeModal = () => {
    if (!showCompletionCode) return null;

    const renderContent = () => {
      if (showCompletionCode.type === 'image') {
        return (
          <>
            <Image
              source={FlamaGif}
              style={[
                styles.completionImage,
                {
                  width: responsiveDims.isTablet ? 300 : 250,
                  height: responsiveDims.isTablet ? 300 : 250,
                }
              ]}
              contentFit="contain"
              transition={1000}
            />
            <Text style={[
              styles.codeDisplayTitle,
              { fontSize: responsiveDims.isTablet ? 22 : 18 }
            ]}>
              {showCompletionCode.title}
            </Text>
            <Text style={[
              styles.codeDisplayText,
              { fontSize: responsiveDims.bodyTextSize }
            ]}>
              Sigue así y no pierdas tu racha
            </Text>
          </>
        );
      } else {
        return (
          <>
            <Ionicons name="shield-checkmark" size={responsiveDims.isTablet ? 60 : 50} color="#2ecc71" />
            <Text style={[
              styles.codeDisplayTitle,
              { fontSize: responsiveDims.isTablet ? 22 : 18 }
            ]}>
              Código de Completado
            </Text>
            <View style={[
              styles.codeDisplayCodeContainer,
              { padding: responsiveDims.isTablet ? 20 : 15 }
            ]}>
              <Text style={[
                styles.codeDisplayCode,
                { fontSize: responsiveDims.isTablet ? 28 : 24 }
              ]}>
                {showCompletionCode.code}
              </Text>
            </View>
            <Text style={[
              styles.codeDisplayText,
              { fontSize: responsiveDims.bodyTextSize }
            ]}>
              Este código confirma que has completado el curso exitosamente.
              Guárdalo como comprobante de finalización.
            </Text>
          </>
        );
      }
    };

    return (
      <Modal
        animationType="fade"
        transparent={true}
        visible={!!showCompletionCode}
        onRequestClose={() => setShowCompletionCode(null)}
      >
        <View style={styles.codeDisplayContainer}>
          <View style={[
            styles.codeDisplayContent,
            {
              width: responsiveDims.isTablet ? '70%' : '80%',
              padding: responsiveDims.isTablet ? 35 : 25,
            }
          ]}>
            {renderContent()}
            <TouchableOpacity
              style={[
                styles.codeDisplayButton,
                { paddingVertical: responsiveDims.isTablet ? 16 : 12 }
              ]}
              onPress={() => setShowCompletionCode(null)}
            >
              <Text style={[
                styles.codeDisplayButtonText,
                { fontSize: responsiveDims.bodyTextSize }
              ]}>
                Cerrar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.header, { paddingHorizontal: responsiveDims.horizontalPadding }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={responsiveDims.isTablet ? 28 : 24} color="#666" />
        </TouchableOpacity>
      </View>

      <View style={styles.titleContainer}>
        <Text style={[styles.title, { fontSize: responsiveDims.titleFontSize }]}>
          Cursos y Talleres
        </Text>
        <SedeSelector />
      </View>

      <View style={[
        styles.mascotContainer,
        {
          paddingHorizontal: responsiveDims.horizontalPadding,
          flexDirection: responsiveDims.isTablet && responsiveDims.isLandscape ? 'row' : 'row',
        }
      ]}>
        <Image
          source={getAvatarSource()}
          style={[
            styles.mascotImage,
            {
              width: responsiveDims.isTablet ? 120 : 100,
              height: responsiveDims.isTablet ? 120 : 100,
            }
          ]}
          contentFit="contain"
        />
        <View style={[
          styles.speechBubble,
          {
            flex: 1,
            marginLeft: responsiveDims.isTablet ? 15 : 10,
            marginTop: responsiveDims.isTablet ? 20 : 10,
            padding: responsiveDims.isTablet ? 25 : 20,
          }
        ]}>
          <Text style={[
            styles.speechBubbleText,
            { fontSize: responsiveDims.smallTextSize }
          ]}>
            {fraseActual}
          </Text>
        </View>
      </View>

      <View style={[styles.cardsContainer, { paddingHorizontal: 5 }]}>
        <ScrollView contentContainerStyle={[
          styles.cardsGrid,
          {
            paddingHorizontal: responsiveDims.horizontalPadding / 2,
            paddingBottom: responsiveDims.isTablet ? 30 : 20,
          }
        ]}>
          {coursesList.map((course) => (
            <FlipCard
              key={course.id}
              course={course}
            />
          ))}
        </ScrollView>
      </View>

      <CourseDetailsModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />

      <CodeInputModal />
      <CompletionCodeModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    backgroundColor: '#fff',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
    }),
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    ...Platform.select({
      android: {
        elevation: 1,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
      },
    }),
  },
  titleContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  title: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    color: '#000',
    letterSpacing: Platform.OS === 'ios' ? -0.5 : 0,
  },
  mascotContainer: {
    alignItems: 'flex-start',
    marginBottom: 15,
    marginTop: 10,
  },
  mascotImage: {
    resizeMode: 'contain',
  },
  speechBubble: {
    backgroundColor: '#f0f0f0',
    borderRadius: 15,
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
    }),
  },
  speechBubbleText: {
    color: '#1a397c',
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
    lineHeight: Platform.OS === 'ios' ? 18 : 16,
  },
  cardsContainer: {
    flex: 1,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    ...Platform.select({
      android: {
        elevation: 6,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
    }),
  },
  highlightedCard: {
    borderColor: '#1a397c',
    borderWidth: 2,
  },
  completedCard: {
    borderColor: 'green',
    borderWidth: 2,
  },
  completedBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'green',
    borderRadius: 12,
    padding: 2,
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
      },
    }),
  },
  completedTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  completedText: {
    color: 'green',
    marginLeft: 4,
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
  },
  flipCard: {
    width: '100%',
    height: '100%',
    backfaceVisibility: 'hidden',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  flipCardBack: {
    backgroundColor: 'white',
    backfaceVisibility: 'hidden',
  },
  cardContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },
  cardTitle: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    color: 'white',
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: Platform.OS === 'ios' ? -0.3 : 0,
  },
  cardIcon: {
    marginBottom: 10,
  },
  cardHint: {
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 10,
    textAlign: 'center',
    fontStyle: Platform.OS === 'ios' ? 'italic' : 'normal',
  },
  cardBackContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailCardTitle: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    marginBottom: 5,
    textAlign: 'center',
    letterSpacing: Platform.OS === 'ios' ? -0.3 : 0,
  },
  detailCardDescription: {
    lineHeight: Platform.OS === 'ios' ? 20 : 18,
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  actionButton: {
    marginTop: 12,
    borderRadius: 10,
    alignItems: 'center',
    maxWidth: '90%',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
    }),
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 15,
    overflow: 'hidden',
    ...Platform.select({
      android: {
        elevation: 10,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
    }),
  },
  modalHeader: {
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    color: 'white',
    letterSpacing: Platform.OS === 'ios' ? -0.5 : 0,
  },
  modalSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 5,
    textAlign: 'center',
  },
  modalCompletedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    marginTop: 10,
  },
  modalCompletedText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  modalBody: {
    padding: 20,
  },
  modalDescription: {
    lineHeight: Platform.OS === 'ios' ? 24 : 22,
    color: '#333',
    marginBottom: 20,
    textAlign: 'justify',
  },
  modalFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  modalFeatureBox: {
    borderRadius: 8,
    alignItems: 'center',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
    }),
  },
  modalFeatureText: {
    color: 'white',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    textAlign: 'center',
  },
  modalInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    paddingHorizontal: 5,
  },
  modalInfoText: {
    color: '#555',
    marginLeft: 10,
    flex: 1,
    lineHeight: Platform.OS === 'ios' ? 18 : 16,
  },
  modalCloseButton: {
    alignItems: 'center',
  },
  modalCloseText: {
    color: 'white',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  scanQrButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginTop: 20,
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
    }),
  },
  scanQrButtonText: {
    color: 'white',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    marginLeft: 8,
    textAlign: 'center',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    marginTop: 15,
    marginBottom: 5,
    alignSelf: 'center',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
    }),
  },
  whatsappButtonText: {
    color: '#fff',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  completedCourseInfo: {
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 200, 0, 0.1)',
    borderRadius: 8,
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 200, 0, 0.2)',
  },
  completedCourseText: {
    color: 'green',
    marginTop: 10,
    textAlign: 'center',
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
  },
  codeHintText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    fontStyle: Platform.OS === 'ios' ? 'italic' : 'normal',
    lineHeight: Platform.OS === 'ios' ? 16 : 14,
  },
  warningText: {
    color: '#e74c3c',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
  },
  blockWarning: {
    color: '#fff',
    textAlign: 'center',
    marginTop: 5,
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  codeInputContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  codeInput: {
    borderWidth: 2,
    borderColor: '#1a397c',
    borderRadius: 10,
    textAlign: 'center',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    color: '#1a397c',
    backgroundColor: '#f8f9fa',
    ...Platform.select({
      android: {
        elevation: 1,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
    }),
  },
  codeInputDisabled: {
    backgroundColor: '#eee',
    color: '#999',
    borderColor: '#ccc',
  },
  codeInputButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  codeInputButton: {
    borderRadius: 8,
    alignItems: 'center',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
    }),
  },
  codeInputButtonText: {
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  characterCount: {
    textAlign: 'right',
    color: '#666',
    marginTop: 5,
    fontStyle: Platform.OS === 'ios' ? 'italic' : 'normal',
  },
  showCodeButton: {
    marginTop: 15,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1a397c',
    borderRadius: 8,
    ...Platform.select({
      android: {
        elevation: 1,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
    }),
  },
  showCodeButtonText: {
    color: '#1a397c',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    textAlign: 'center',
  },
  codeDisplayContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  codeDisplayContent: {
    backgroundColor: 'white',
    borderRadius: 15,
    alignItems: 'center',
    ...Platform.select({
      android: {
        elevation: 10,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
    }),
  },
  codeDisplayTitle: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    marginBottom: 15,
    color: '#1a397c',
    textAlign: 'center',
    letterSpacing: Platform.OS === 'ios' ? -0.3 : 0,
  },
  codeDisplayCodeContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginVertical: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  codeDisplayCode: {
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    color: '#2ecc71',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },
  codeDisplayText: {
    color: '#555',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: Platform.OS === 'ios' ? 22 : 20,
  },
  codeDisplayButton: {
    backgroundColor: '#1a397c',
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
      },
    }),
  },
  codeDisplayButtonText: {
    color: 'white',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
  completionImage: {
    marginBottom: 20,
    borderRadius: 10,
  },
  sedeSelectorContainer: {
    marginTop: 10,
    marginBottom: 15,
    width: '100%',
  },
  sedeSelectorLabel: {
    color: '#666',
    marginBottom: 8,
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
  },
  sedeSelector: {
    paddingHorizontal: 10,
  },
  sedeOption: {
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1a397c',
    marginRight: 10,
    backgroundColor: 'white',
    ...Platform.select({
      android: {
        elevation: 1,
      },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
    }),
  },
  sedeOptionSelected: {
    backgroundColor: '#1a397c',
    ...Platform.select({
      android: {
        elevation: 2,
      },
      ios: {
        shadowColor: '#1a397c',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
    }),
  },
  sedeOptionText: {
    color: '#1a397c',
    fontWeight: Platform.OS === 'ios' ? '600' : '500',
    textAlign: 'center',
  },
  sedeOptionTextSelected: {
    color: 'white',
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
  },
});