// app/(tabs)/explore.tsx - BUSCADOR NETFLIX-STYLE (ICONOS CORREGIDOS)
import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  FlatList, 
  TouchableOpacity, 
  Image,
  ActivityIndicator,
  Keyboard,
  Animated,
  Dimensions,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');
const POSTER_WIDTH = (width - 48) / 3;
const POSTER_HEIGHT = POSTER_WIDTH * 1.5;

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average: number;
  release_date: string;
  backdrop_path?: string;
}

export default function ExploreScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [suggestions, setSuggestions] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const API_KEY = '1f6804a0a3c691263e62fa9a527fa76a';
  const BASE_URL = 'https://api.themoviedb.org/3';

  // Cargar películas trending al inicio
  useEffect(() => {
    loadTrendingMovies();
  }, []);

  // Animación al cargar
  useEffect(() => {
    if (movies.length > 0 || trendingMovies.length > 0) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [movies, trendingMovies]);

  const loadTrendingMovies = async () => {
    try {
      const response = await fetch(
        `${BASE_URL}/trending/movie/week?api_key=${API_KEY}&language=es-ES`
      );
      const data = await response.json();
      setTrendingMovies(data.results?.slice(0, 12) || []);
    } catch (err) {
      console.error('Error cargando trending:', err);
    }
  };

  // Búsqueda en tiempo real
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      fetchSuggestions(searchQuery);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchSuggestions = async (query: string) => {
    try {
      const response = await fetch(
        `${BASE_URL}/search/movie?api_key=${API_KEY}&language=es-ES&query=${encodeURIComponent(query)}&page=1`
      );
      const data = await response.json();
      setSuggestions(data.results?.slice(0, 6) || []);
    } catch (err) {
      console.error('Error en sugerencias:', err);
    }
  };

  const searchMovies = async (query: string) => {
    if (!query.trim()) {
      setMovies([]);
      setIsSearching(false);
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${BASE_URL}/search/movie?api_key=${API_KEY}&language=es-ES&query=${encodeURIComponent(query)}&page=1`
      );
      
      if (!response.ok) throw new Error('Error en la búsqueda');
      
      const data = await response.json();
      setMovies(data.results || []);
    } catch (err) {
      setError('No se pudieron cargar las películas');
    } finally {
      setLoading(false);
    }
  };

  const goToMovieDetails = (movieId: number) => {
    router.push(`/movie-details?movieId=${movieId}`);
    setSearchQuery('');
    setSuggestions([]);
    setIsSearching(false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setMovies([]);
    setSuggestions([]);
    setIsSearching(false);
    Keyboard.dismiss();
  };

  // Renderizar película en grid (Netflix style)
  const renderMovieGrid = ({ item }: { item: Movie }) => (
    <TouchableOpacity 
      style={styles.movieGridItem}
      onPress={() => goToMovieDetails(item.id)}
      activeOpacity={0.7}
    >
      <Animated.View style={styles.posterContainer}>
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
        
        {/* Overlay de rating */}
        <View style={styles.ratingBadge}>
          <Ionicons name="star" size={10} color="#FFD700" />
          <Text style={styles.ratingBadgeText}>
            {item.vote_average?.toFixed(1) || 'N/A'}
          </Text>
        </View>
      </Animated.View>
      
      <Text style={styles.movieGridTitle} numberOfLines={1}>
        {item.title}
      </Text>
    </TouchableOpacity>
  );

  // Renderizar sugerencia
  const renderSuggestion = ({ item }: { item: Movie }) => (
    <TouchableOpacity 
      style={styles.suggestionItem}
      onPress={() => {
        setSearchQuery(item.title);
        searchMovies(item.title);
      }}
      activeOpacity={0.6}
    >
      <Ionicons name="search" size={18} color="#999" />
      <Text style={styles.suggestionText} numberOfLines={1}>
        {item.title}
      </Text>
      <View style={styles.suggestionYear}>
        <Text style={styles.suggestionYearText}>
          {item.release_date?.split('-')[0] || 'N/A'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* HEADER CON BARRA DE BÚSQUEDA - SIN LINEARGRADIENT */}
      <View style={styles.header}>
        <View style={styles.searchHeader}>
          <Text style={styles.headerTitle}>Buscar</Text>
          
          <View style={styles.searchBox}>
            <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar películas, series..."
              placeholderTextColor="#666"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => searchMovies(searchQuery)}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* SUGERENCIAS */}
        {suggestions.length > 0 && (
          <Animated.View 
            style={[
              styles.suggestionsContainer,
              { opacity: fadeAnim }
            ]}
          >
            <Text style={styles.suggestionsTitle}>Sugerencias</Text>
            <FlatList
              data={suggestions}
              renderItem={renderSuggestion}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </Animated.View>
        )}
      </View>

      {/* CONTENIDO PRINCIPAL */}
      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#E50914" />
            <Text style={styles.loadingText}>Buscando...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="wifi-outline" size={60} color="#666" />
            <Text style={styles.errorText}>Error de conexión</Text>
            <Text style={styles.errorSubtext}>Intenta nuevamente</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => searchMovies(searchQuery)}
            >
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : isSearching && movies.length > 0 ? (
          <Animated.View 
            style={[
              styles.resultsContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <Text style={styles.resultsTitle}>
              Resultados para "{searchQuery}"
            </Text>
            <FlatList
              data={movies}
              renderItem={renderMovieGrid}
              keyExtractor={(item) => item.id.toString()}
              numColumns={3}
              scrollEnabled={false}
              contentContainerStyle={styles.gridContainer}
            />
          </Animated.View>
        ) : isSearching && searchQuery.length > 0 ? (
          <View style={styles.noResultsContainer}>
            <Ionicons name="search-outline" size={80} color="#333" />
            <Text style={styles.noResultsTitle}>
              No hay resultados para "{searchQuery}"
            </Text>
            <Text style={styles.noResultsText}>
              Intenta con otras palabras
            </Text>
          </View>
        ) : (
          <Animated.View 
            style={[
              styles.trendingContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <Text style={styles.trendingTitle}>Tendencias de la semana</Text>
            <FlatList
              data={trendingMovies}
              renderItem={renderMovieGrid}
              keyExtractor={(item) => item.id.toString()}
              numColumns={3}
              scrollEnabled={false}
              contentContainerStyle={styles.gridContainer}
            />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: '#141414',
  },
  searchHeader: {
    marginBottom: 10,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearButton: {
    padding: 4,
  },
  suggestionsContainer: {
    backgroundColor: '#1A1A1A',
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  suggestionsTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  suggestionText: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    flex: 1,
  },
  suggestionYear: {
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  suggestionYearText: {
    color: '#999',
    fontSize: 12,
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 4,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  loadingText: {
    color: '#999',
    fontSize: 16,
    marginTop: 16,
    fontWeight: '500',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  errorSubtext: {
    color: '#999',
    fontSize: 14,
    marginTop: 8,
  },
  retryButton: {
    marginTop: 24,
    backgroundColor: '#E50914',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  resultsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  trendingContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  trendingTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  gridContainer: {
    paddingBottom: 20,
  },
  movieGridItem: {
    width: POSTER_WIDTH,
    marginBottom: 20,
    marginRight: (width - (POSTER_WIDTH * 3) - 32) / 2,
  },
  posterContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  moviePoster: {
    width: '100%',
    height: POSTER_HEIGHT,
    borderRadius: 6,
    backgroundColor: '#2A2A2A',
  },
  placeholderPoster: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  ratingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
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
  movieGridTitle: {
    color: '#CCCCCC',
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  noResultsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 24,
    textAlign: 'center',
  },
  noResultsText: {
    color: '#999',
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
});