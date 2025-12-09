// app/(tabs)/mylist.tsx - VERSIÓN SIN INSTALAR PAQUETES
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image,
  Alert,
  Dimensions,
  RefreshControl,
  Modal,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';

const { width } = Dimensions.get('window');
const POSTER_WIDTH = (width - 64) / 3;
const POSTER_HEIGHT = POSTER_WIDTH * 1.5;

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
  release_date: string;
  addedAt: string;
}

export default function MyListScreen() {
  const router = useRouter();
  const [myMovies, setMyMovies] = useState<Movie[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [listName, setListName] = useState('Mi Lista');
  const [modalVisible, setModalVisible] = useState(false);

  // Helper para obtener AsyncStorage
  const getAsyncStorage = () => {
    return require('@react-native-async-storage/async-storage').default;
  };

  // Cargar lista al inicio
  useFocusEffect(
    React.useCallback(() => {
      loadMyList();
      loadListName();
      return () => {};
    }, [])
  );

  const loadListName = async () => {
    try {
      const AsyncStorage = getAsyncStorage();
      const savedName = await AsyncStorage.getItem('@list_name');
      if (savedName) setListName(savedName);
    } catch (error) {
      console.error('Error loading list name:', error);
    }
  };

  const loadMyList = async () => {
    try {
      const AsyncStorage = getAsyncStorage();
      const jsonValue = await AsyncStorage.getItem('@my_movies');
      if (jsonValue !== null) {
        const movies = JSON.parse(jsonValue);
        movies.sort((a: Movie, b: Movie) => 
          new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
        );
        setMyMovies(movies);
      }
    } catch (error) {
      console.error('Error loading my list:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const removeFromList = async (movieId: number) => {
    Alert.alert(
      'Eliminar de Mi Lista',
      '¿Estás seguro de que quieres eliminar esta película?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const AsyncStorage = getAsyncStorage();
              const updatedMovies = myMovies.filter(movie => movie.id !== movieId);
              await AsyncStorage.setItem('@my_movies', JSON.stringify(updatedMovies));
              setMyMovies(updatedMovies);
              Alert.alert('Eliminada', 'Película eliminada de tu lista');
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la película');
            }
          }
        }
      ]
    );
  };

  const clearAll = () => {
    if (myMovies.length === 0) return;

    Alert.alert(
      'Vaciar lista',
      `¿Estás seguro de que quieres eliminar todas las películas (${myMovies.length})?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Vaciar todo',
          style: 'destructive',
          onPress: async () => {
            try {
              const AsyncStorage = getAsyncStorage();
              await AsyncStorage.removeItem('@my_movies');
              setMyMovies([]);
              Alert.alert('Lista vaciada', 'Todas las películas han sido eliminadas');
            } catch (error) {
              Alert.alert('Error', 'No se pudo vaciar la lista');
            }
          }
        }
      ]
    );
  };

  const saveListName = async () => {
    try {
      const AsyncStorage = getAsyncStorage();
      await AsyncStorage.setItem('@list_name', listName);
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar el nombre');
    }
  };

  const goToMovieDetails = (movieId: number) => {
    router.push(`/movie-details?movieId=${movieId}`);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadMyList();
  };

  const renderMovieItem = ({ item }: { item: Movie }) => (
    <TouchableOpacity 
      style={styles.movieCard}
      onPress={() => goToMovieDetails(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.posterContainer}>
        {item.poster_path ? (
          <Image
            source={{ uri: `https://image.tmdb.org/t/p/w300${item.poster_path}` }}
            style={styles.moviePoster}
          />
        ) : (
          <View style={[styles.moviePoster, styles.placeholderPoster]}>
            <Ionicons name="film-outline" size={30} color="#444" />
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.removeButton}
          onPress={() => removeFromList(item.id)}
        >
          <Ionicons name="close-circle" size={24} color="#E50914" />
        </TouchableOpacity>

        <View style={styles.ratingBadge}>
          <Ionicons name="star" size={10} color="#FFD700" />
          <Text style={styles.ratingBadgeText}>
            {item.vote_average?.toFixed(1) || 'N/A'}
          </Text>
        </View>
      </View>

      <Text style={styles.movieTitle} numberOfLines={2}>
        {item.title}
      </Text>
      
      <Text style={styles.addedDate}>
        Agregada: {new Date(item.addedAt).toLocaleDateString('es-ES')}
      </Text>
    </TouchableOpacity>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="bookmark-outline" size={100} color="#333" />
      <Text style={styles.emptyTitle}>Tu lista está vacía</Text>
      <Text style={styles.emptyText}>
        Agrega películas desde la pantalla de inicio o búsqueda
      </Text>
      <TouchableOpacity 
        style={styles.exploreButton}
        onPress={() => router.push('/(tabs)/explore')}
      >
        <Ionicons name="search" size={20} color="#FFFFFF" />
        <Text style={styles.exploreButtonText}>Explorar películas</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.editNameButton}
            onPress={() => setModalVisible(true)}
          >
            <Text style={styles.listName}>{listName}</Text>
            <Ionicons name="pencil" size={16} color="#999" style={styles.editIcon} />
          </TouchableOpacity>
          
          <Text style={styles.movieCount}>
            {myMovies.length} película{myMovies.length !== 1 ? 's' : ''}
          </Text>
        </View>

        {myMovies.length > 0 && (
          <TouchableOpacity 
            style={styles.clearAllButton}
            onPress={clearAll}
          >
            <Ionicons name="trash-outline" size={20} color="#E50914" />
            <Text style={styles.clearAllText}>Vaciar todo</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={myMovies}
        renderItem={renderMovieItem}
        keyExtractor={(item) => item.id.toString()}
        numColumns={3}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#E50914']}
            tintColor="#E50914"
          />
        }
        showsVerticalScrollIndicator={false}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar nombre de lista</Text>
            
            <TextInput
              style={styles.nameInput}
              value={listName}
              onChangeText={setListName}
              placeholder="Nombre de tu lista"
              placeholderTextColor="#666"
              maxLength={30}
              autoFocus
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveListName}
              >
                <Text style={styles.saveButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Los estilos permanecen IGUALES que en la versión anterior
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  header: {
    backgroundColor: '#141414',
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  editNameButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  editIcon: {
    marginLeft: 8,
  },
  movieCount: {
    color: '#999',
    fontSize: 14,
    fontWeight: '600',
  },
  clearAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(229, 9, 20, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(229, 9, 20, 0.3)',
  },
  clearAllText: {
    color: '#E50914',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  movieCard: {
    width: POSTER_WIDTH,
    marginBottom: 24,
    marginRight: (width - (POSTER_WIDTH * 3) - 32) / 2,
  },
  posterContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  moviePoster: {
    width: '100%',
    height: POSTER_HEIGHT,
    borderRadius: 8,
    backgroundColor: '#2A2A2A',
  },
  placeholderPoster: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#141414',
    borderRadius: 12,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
  ratingBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  ratingBadgeText: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 2,
  },
  movieTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  addedDate: {
    color: '#666',
    fontSize: 10,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E50914',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    borderWidth: 1,
    borderColor: '#333',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  nameInput: {
    backgroundColor: '#2A2A2A',
    color: '#FFFFFF',
    fontSize: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#333',
    marginRight: 8,
  },
  cancelButtonText: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#E50914',
    marginLeft: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});