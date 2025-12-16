import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { borderRadius, fs, hp, spacing, wp } from '@/constants/responsive';
import { createRecipe } from '@/services/recipes';
import { getTokens } from '@/services/token';
import { uploadImage } from '@/services/upload';
import { IngredientItem, StepItem, StepMedia } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { ResizeMode, Video } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert', 'Drink'];
const CUISINES = ['Italian', 'Asian', 'Mexican', 'French', 'American', 'Mediterranean', 'Indian', 'Thai', 'Other'];
const COMMON_UNITS = ['cup', 'tbsp', 'tsp', 'g', 'kg', 'ml', 'l', 'oz', 'lb', 'piece'];

function UploadContent() {
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUri, setCoverImageUri] = useState('');
  const [coverMediaType, setCoverMediaType] = useState<'image' | 'video'>('image');
  const [coverMediaId, setCoverMediaId] = useState('');

  // New metadata fields
  const [servings, setServings] = useState(4);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [prepTime, setPrepTime] = useState(0); // in minutes
  const [cookTime, setCookTime] = useState(0); // in minutes  
  const [category, setCategory] = useState('');
  const [cuisine, setCuisine] = useState('');

  const [ingredients, setIngredients] = useState<IngredientItem[]>([
    { name: '', qtyNum: 0, qtyText: '', unit: '' },
  ]);

  const [steps, setSteps] = useState<StepItem[]>([
    { title: '', body: '', durationSec: 0, medias: [] },
  ]);

  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Helper functions
  const calculateProgress = () => {
    let completed = 0;
    let total = 8; // Total required sections

    if (title.trim()) completed++;
    if (description.trim()) completed++;
    if (coverMediaId) completed++;
    if (ingredients.some(i => i.name.trim())) completed++;
    if (steps.some(s => s.body.trim())) completed++;
    if (prepTime > 0) completed++;
    if (cookTime > 0) completed++;
    if (category) completed++;

    return Math.round((completed / total) * 100);
  };

  // Cover image picker
  const pickCoverImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setCoverImageUri(result.assets[0].uri);
      setCoverMediaType(result.assets[0].type === 'video' ? 'video' : 'image');
      setUploadProgress(0);
      // Upload immediately
      try {
        const tokens = await getTokens();
        const uploadResult = await uploadImage(result.assets[0].uri, tokens?.accessToken);
        if (uploadResult?.id) {
          setCoverMediaId(uploadResult.id);
          setUploadProgress(100);
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to upload cover image');
        setUploadProgress(0);
      }
    }
  };

  // Step media picker
  const pickStepMedia = async (stepIndex: number) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets.length > 0) {
      const newSteps = [...steps];
      const uploadedMedias: StepMedia[] = [];

      try {
        const tokens = await getTokens();
        for (let i = 0; i < result.assets.length; i++) {
          const uploadResult = await uploadImage(result.assets[i].uri, tokens?.accessToken);
          if (uploadResult?.id) {
            uploadedMedias.push({
              mediaId: uploadResult.id,
              sortOrder: (newSteps[stepIndex].medias?.length || 0) + i,
            });
          }
        }

        newSteps[stepIndex].medias = [...(newSteps[stepIndex].medias || []), ...uploadedMedias];
        setSteps(newSteps);
      } catch (error) {
        Alert.alert('Error', 'Failed to upload step media');
      }
    }
  };

  // Ingredient handlers
  const addIngredient = () => {
    setIngredients([...ingredients, { name: '', qtyNum: 0, qtyText: '', unit: '' }]);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length > 1) {
      setIngredients(ingredients.filter((_, i) => i !== index));
    }
  };

  const updateIngredient = (index: number, field: keyof IngredientItem, value: any) => {
    const newIngredients = [...ingredients];
    newIngredients[index] = { ...newIngredients[index], [field]: value };
    setIngredients(newIngredients);
  };

  // Step handlers
  const addStep = () => {
    setSteps([...steps, { title: '', body: '', durationSec: 0, medias: [] }]);
  };

  const removeStep = (index: number) => {
    if (steps.length > 1) {
      setSteps(steps.filter((_, i) => i !== index));
    }
  };

  const updateStep = (index: number, field: keyof StepItem, value: any) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setSteps(newSteps);
  };

  const removeStepMedia = (stepIndex: number, mediaIndex: number) => {
    const newSteps = [...steps];
    newSteps[stepIndex].medias = newSteps[stepIndex].medias?.filter((_, i) => i !== mediaIndex);
    setSteps(newSteps);
  };

  // Tag handlers
  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  // Form submission
  const handleSubmit = async () => {
    // Validation
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter a description');
      return;
    }
    if (ingredients.length === 0 || !ingredients[0].name.trim()) {
      Alert.alert('Error', 'Please add at least one ingredient');
      return;
    }
    if (steps.length === 0 || !steps[0].body.trim()) {
      Alert.alert('Error', 'Please add at least one step');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        coverMediaId: coverMediaId || undefined,
        ingredients: ingredients.filter(ing => ing.name.trim()),
        steps: steps.filter(step => step.body.trim()).map(step => ({
          ...step,
          title: step.title?.trim() || undefined,
          body: step.body.trim(),
          durationSec: step.durationSec || undefined,
          medias: step.medias && step.medias.length > 0 ? step.medias : undefined,
        })),
        tags: tags.length > 0 ? tags : undefined,
      };

      const result = await createRecipe(payload);

      // Reset form first
      setTitle('');
      setDescription('');
      setCoverImageUri('');
      setCoverMediaId('');
      setServings(4);
      setDifficulty('Medium');
      setPrepTime(0);
      setCookTime(0);
      setCategory('');
      setCuisine('');
      setIngredients([{ name: '', qtyNum: 0, qtyText: '', unit: '' }]);
      setSteps([{ title: '', body: '', durationSec: 0, medias: [] }]);
      setTags([]);

      Alert.alert('Success', 'Recipe created successfully!', [
        {
          text: 'View Recipe',
          onPress: () => {
            if (result?.id) {
              router.push(`/recipe-detail?id=${result.id}`);
            }
          },
        },
        {
          text: 'Create Another',
          style: 'cancel',
          onPress: () => {
            router.push('/upload');
          },
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create recipe');
    } finally {
      setLoading(false);
    }
  };

  const progress = calculateProgress();

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 80 }}
    >
      <ThemedView style={styles.content}>
        {/* Header with Progress */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <ThemedText type="title" style={styles.mainTitle}>
                Create Recipe
              </ThemedText>
              <ThemedText style={styles.subtitle}>Share your culinary masterpiece</ThemedText>
            </View>
            <View style={styles.progressContainer}>
              <ThemedText style={styles.progressText}>{progress}%</ThemedText>
            </View>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        {/* Basic Information Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle" size={24} color="#007AFF" />
            <ThemedText type="subtitle" style={styles.cardTitle}>Basic Information</ThemedText>
          </View>

          <ThemedText style={styles.label}>Recipe Title *</ThemedText>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter your recipe title"
            placeholderTextColor="#999"
            maxLength={100}
          />
          <ThemedText style={styles.charCounter}>{title.length}/100</ThemedText>

          <ThemedText style={styles.label}>Description *</ThemedText>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your recipe..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
            maxLength={500}
          />
          <ThemedText style={styles.charCounter}>{description.length}/500</ThemedText>

          <ThemedText style={styles.label}>Cover Image</ThemedText>
          <TouchableOpacity style={styles.imageButton} onPress={pickCoverImage} activeOpacity={0.8}>
            {coverImageUri ? (
              <View style={styles.imageContainer}>
                {coverMediaType === 'video' ? (
                  <Video
                    source={{ uri: coverImageUri }}
                    style={styles.coverPreview}
                    resizeMode={ResizeMode.COVER}
                    isLooping
                    shouldPlay
                    isMuted
                  />
                ) : (
                  <Image source={{ uri: coverImageUri }} style={styles.coverPreview} />
                )}
                <View style={styles.imageOverlay}>
                  <View style={styles.changeButton}>
                    <Ionicons name="camera" size={24} color="white" />
                    <ThemedText style={styles.changeButtonText}>Change Image</ThemedText>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <View style={styles.uploadIconContainer}>
                  <Ionicons name="cloud-upload-outline" size={56} color="#007AFF" />
                </View>
                <ThemedText style={styles.imagePlaceholderTitle}>Upload Cover Image</ThemedText>
                <ThemedText style={styles.imagePlaceholderSubtitle}>
                  Tap to select from gallery
                </ThemedText>
                <ThemedText style={styles.imagePlaceholderHint}>
                  Recommended: 16:9 aspect ratio
                </ThemedText>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Recipe Details Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="restaurant" size={24} color="#007AFF" />
            <ThemedText type="subtitle" style={styles.cardTitle}>Recipe Details</ThemedText>
          </View>

          {/* Servings */}
          <ThemedText style={styles.label}>Servings</ThemedText>
          <View style={styles.servingsControl}>
            <TouchableOpacity
              style={styles.servingsButton}
              onPress={() => setServings(Math.max(1, servings - 1))}
            >
              <Ionicons name="remove" size={24} color="#007AFF" />
            </TouchableOpacity>
            <View style={styles.servingsDisplay}>
              <ThemedText style={styles.servingsText}>{servings}</ThemedText>
              <ThemedText style={styles.servingsLabel}>people</ThemedText>
            </View>
            <TouchableOpacity
              style={styles.servingsButton}
              onPress={() => setServings(servings + 1)}
            >
              <Ionicons name="add" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>

          {/* Difficulty */}
          <ThemedText style={styles.label}>Difficulty Level</ThemedText>
          <View style={styles.chipGroup}>
            {(['Easy', 'Medium', 'Hard'] as const).map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.chip,
                  difficulty === level && styles.chipSelected,
                ]}
                onPress={() => setDifficulty(level)}
              >
                <ThemedText style={[
                  styles.chipText,
                  difficulty === level && styles.chipTextSelected,
                ]}>
                  {level}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>

          {/* Time Controls */}
          <View style={styles.timeRow}>
            <View style={styles.timeControl}>
              <ThemedText style={styles.label}>Prep Time</ThemedText>
              <View style={styles.timePresets}>
                {[15, 30, 45, 60].map((minutes) => (
                  <TouchableOpacity
                    key={`prep-${minutes}`}
                    style={[styles.presetButton, prepTime === minutes && styles.presetButtonActive]}
                    onPress={() => setPrepTime(minutes)}
                  >
                    <ThemedText style={[styles.presetButtonText, prepTime === minutes && styles.presetButtonTextActive]}>
                      {minutes}m
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.timeInput}
                value={prepTime > 0 ? prepTime.toString() : ''}
                onChangeText={(value) => setPrepTime(parseInt(value) || 0)}
                placeholder="Custom minutes"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.timeControl}>
              <ThemedText style={styles.label}>Cook Time</ThemedText>
              <View style={styles.timePresets}>
                {[15, 30, 60, 90].map((minutes) => (
                  <TouchableOpacity
                    key={`cook-${minutes}`}
                    style={[styles.presetButton, cookTime === minutes && styles.presetButtonActive]}
                    onPress={() => setCookTime(minutes)}
                  >
                    <ThemedText style={[styles.presetButtonText, cookTime === minutes && styles.presetButtonTextActive]}>
                      {minutes}m
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                style={styles.timeInput}
                value={cookTime > 0 ? cookTime.toString() : ''}
                onChangeText={(value) => setCookTime(parseInt(value) || 0)}
                placeholder="Custom minutes"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Category */}
          <ThemedText style={styles.label}>Category</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            <View style={styles.chipGroup}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    category === cat && styles.chipSelected,
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <ThemedText style={[
                    styles.chipText,
                    category === cat && styles.chipTextSelected,
                  ]}>
                    {cat}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Cuisine */}
          <ThemedText style={styles.label}>Cuisine Type</ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            <View style={styles.chipGroup}>
              {CUISINES.map((cuis) => (
                <TouchableOpacity
                  key={cuis}
                  style={[
                    styles.chip,
                    cuisine === cuis && styles.chipSelected,
                  ]}
                  onPress={() => setCuisine(cuis)}
                >
                  <ThemedText style={[
                    styles.chipText,
                    cuisine === cuis && styles.chipTextSelected,
                  ]}>
                    {cuis}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Ingredients Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="nutrition" size={24} color="#007AFF" />
            <ThemedText type="subtitle" style={styles.cardTitle}>Ingredients *</ThemedText>
          </View>

          {ingredients.map((ingredient, index) => (
            <View key={index} style={styles.ingredientCard}>
              <View style={styles.ingredientHeader}>
                <ThemedText style={styles.ingredientNumber}>{index + 1}</ThemedText>
                {ingredients.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeIconButton}
                    onPress={() => removeIngredient(index)}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                  </TouchableOpacity>
                )}
              </View>

              <TextInput
                style={styles.input}
                value={ingredient.name}
                onChangeText={(value) => updateIngredient(index, 'name', value)}
                placeholder="Ingredient name"
                placeholderTextColor="#999"
              />

              <View style={styles.ingredientQuantity}>
                <TextInput
                  style={[styles.input, styles.quantityInput]}
                  value={ingredient.qtyNum?.toString() || ''}
                  onChangeText={(value) => updateIngredient(index, 'qtyNum', parseFloat(value) || 0)}
                  placeholder="Qty"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, styles.quantityInput]}
                  value={ingredient.qtyText || ''}
                  onChangeText={(value) => updateIngredient(index, 'qtyText', value)}
                  placeholder="Text"
                  placeholderTextColor="#999"
                />
                <TextInput
                  style={[styles.input, styles.quantityInput]}
                  value={ingredient.unit || ''}
                  onChangeText={(value) => updateIngredient(index, 'unit', value)}
                  placeholder="Unit"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Common units quick select */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.unitChips}>
                  {COMMON_UNITS.map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={styles.unitChip}
                      onPress={() => updateIngredient(index, 'unit', unit)}
                    >
                      <ThemedText style={styles.unitChipText}>{unit}</ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          ))}

          <TouchableOpacity style={styles.addButton} onPress={addIngredient}>
            <Ionicons name="add-circle" size={24} color="#007AFF" />
            <ThemedText style={styles.addButtonText}>Add Ingredient</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Steps Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="list" size={24} color="#007AFF" />
            <ThemedText type="subtitle" style={styles.cardTitle}>Cooking Steps *</ThemedText>
          </View>

          {steps.map((step, stepIndex) => (
            <View key={stepIndex} style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepNumberBadge}>
                  <ThemedText style={styles.stepNumberText}>{stepIndex + 1}</ThemedText>
                </View>
                <ThemedText type="defaultSemiBold">Step {stepIndex + 1}</ThemedText>
                {steps.length > 1 && (
                  <TouchableOpacity onPress={() => removeStep(stepIndex)}>
                    <Ionicons name="close-circle" size={24} color="#FF3B30" />
                  </TouchableOpacity>
                )}
              </View>

              <TextInput
                style={styles.input}
                value={step.title || ''}
                onChangeText={(value) => updateStep(stepIndex, 'title', value)}
                placeholder="Step title (optional)"
                placeholderTextColor="#999"
              />

              <TextInput
                style={[styles.input, styles.textArea]}
                value={step.body}
                onChangeText={(value) => updateStep(stepIndex, 'body', value)}
                placeholder="Describe this step in detail... *"
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
              />

              <TextInput
                style={styles.input}
                value={step.durationSec?.toString() || ''}
                onChangeText={(value) => updateStep(stepIndex, 'durationSec', parseInt(value) || 0)}
                placeholder="Duration (seconds)"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />

              {/* Step Media Previews */}
              {step.medias && step.medias.length > 0 && (
                <View style={styles.mediaContainer}>
                  {step.medias.map((media, mediaIndex) => (
                    <View key={mediaIndex} style={styles.mediaChip}>
                      <Ionicons name="image" size={16} color="#666" />
                      <ThemedText style={styles.mediaChipText}>Photo {mediaIndex + 1}</ThemedText>
                      <TouchableOpacity onPress={() => removeStepMedia(stepIndex, mediaIndex)}>
                        <Ionicons name="close" size={16} color="#666" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.addMediaButton}
                onPress={() => pickStepMedia(stepIndex)}
              >
                <Ionicons name="images-outline" size={20} color="#007AFF" />
                <ThemedText style={styles.addMediaText}>Add Photos</ThemedText>
              </TouchableOpacity>
            </View>
          ))}

          <TouchableOpacity style={styles.addButton} onPress={addStep}>
            <Ionicons name="add-circle" size={24} color="#007AFF" />
            <ThemedText style={styles.addButtonText}>Add Step</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Tags Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="pricetag" size={24} color="#007AFF" />
            <ThemedText type="subtitle" style={styles.cardTitle}>Tags</ThemedText>
          </View>

          <View style={styles.tagInputRow}>
            <TextInput
              style={[styles.input, styles.tagInput]}
              value={tagInput}
              onChangeText={setTagInput}
              placeholder="Add a tag..."
              placeholderTextColor="#999"
              onSubmitEditing={addTag}
            />
            <TouchableOpacity style={styles.tagAddButton} onPress={addTag}>
              <Ionicons name="add" size={24} color="white" />
            </TouchableOpacity>
          </View>

          {tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {tags.map((tag, index) => (
                <View key={index} style={styles.tagChip}>
                  <ThemedText style={styles.tagChipText}>{tag}</ThemedText>
                  <TouchableOpacity onPress={() => removeTag(index)}>
                    <Ionicons name="close" size={16} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color="white" />
              <ThemedText style={styles.submitButtonText}>Publish Recipe</ThemedText>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.bottomPadding} />
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  content: {
    padding: spacing.md,
  },
  header: {
    marginBottom: spacing.lg - 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm + 4,
  },
  mainTitle: {
    fontSize: fs(32),
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  subtitle: {
    fontSize: fs(14),
    color: '#666',
    marginTop: spacing.xs,
  },
  progressContainer: {
    width: wp(15),
    height: wp(15),
    borderRadius: wp(7.5),
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  progressText: {
    fontSize: fs(18),
    fontWeight: 'bold',
    color: 'white',
  },
  progressBar: {
    height: hp(0.7),
    backgroundColor: '#E0E0E0',
    borderRadius: borderRadius.xs + 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: borderRadius.xs + 1,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: borderRadius.lg,
    padding: spacing.lg - 4,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg - 4,
    gap: spacing.sm + 4,
  },
  cardTitle: {
    fontSize: fs(20),
    fontWeight: '700',
    color: '#1A1A1A',
  },
  label: {
    marginBottom: spacing.sm,
    marginTop: spacing.sm + 4,
    fontWeight: '600',
    fontSize: fs(15),
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: borderRadius.md,
    padding: spacing.sm + 6,
    fontSize: fs(16),
    backgroundColor: '#F8F9FA',
    color: '#000',
  },
  textArea: {
    height: hp(12),
    textAlignVertical: 'top',
  },
  charCounter: {
    fontSize: fs(12),
    color: '#999',
    textAlign: 'right',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  imageButton: {
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderStyle: 'dashed',
    marginTop: spacing.sm,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
  },
  coverPreview: {
    width: '100%',
    height: hp(24),
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 122, 255, 0.9)',
    paddingHorizontal: spacing.lg - 4,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  changeButtonText: {
    color: 'white',
    fontSize: fs(16),
    fontWeight: '600',
  },
  imagePlaceholder: {
    height: hp(26),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  uploadIconContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  imagePlaceholderTitle: {
    fontSize: fs(18),
    fontWeight: '600',
    color: '#333',
    marginBottom: spacing.sm,
  },
  imagePlaceholderSubtitle: {
    fontSize: fs(14),
    color: '#666',
    marginBottom: spacing.xs,
  },
  imagePlaceholderHint: {
    fontSize: fs(12),
    color: '#999',
    fontStyle: 'italic',
  },
  servingsControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  servingsButton: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  servingsDisplay: {
    marginHorizontal: spacing.xl,
    alignItems: 'center',
  },
  servingsText: {
    fontSize: fs(32),
    fontWeight: 'bold',
    color: '#007AFF',
  },
  servingsLabel: {
    fontSize: fs(14),
    color: '#666',
    marginTop: spacing.xs,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg - 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.xl,
    backgroundColor: '#F0F0F0',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chipSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  chipText: {
    fontSize: fs(14),
    fontWeight: '600',
    color: '#666',
  },
  chipTextSelected: {
    color: '#007AFF',
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    marginTop: spacing.sm,
  },
  timeControl: {
    flex: 1,
  },
  timePresets: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  presetButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
  },
  presetButtonActive: {
    backgroundColor: '#007AFF',
  },
  presetButtonText: {
    fontSize: fs(12),
    fontWeight: '600',
    color: '#666',
  },
  presetButtonTextActive: {
    color: 'white',
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: borderRadius.sm,
    padding: spacing.sm + 2,
    fontSize: fs(14),
    backgroundColor: '#F8F9FA',
    color: '#000',
    textAlign: 'center',
  },
  horizontalScroll: {
    marginBottom: spacing.sm,
  },
  ingredientCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  ingredientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm + 4,
  },
  ingredientNumber: {
    fontSize: fs(18),
    fontWeight: 'bold',
    color: '#007AFF',
  },
  removeIconButton: {
    padding: spacing.xs,
  },
  ingredientQuantity: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  quantityInput: {
    flex: 1,
    marginBottom: 0,
  },
  unitChips: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  unitChip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.md,
    backgroundColor: '#E0E0E0',
  },
  unitChipText: {
    fontSize: fs(12),
    color: '#666',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: borderRadius.md,
    borderStyle: 'dashed',
    gap: spacing.sm,
  },
  addButtonText: {
    color: '#007AFF',
    fontSize: fs(16),
    fontWeight: '600',
  },
  stepCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm + 4,
  },
  stepNumberBadge: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  stepNumberText: {
    color: 'white',
    fontSize: fs(16),
    fontWeight: 'bold',
  },
  mediaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm + 4,
    marginBottom: spacing.sm,
  },
  mediaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0E0E0',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs + 2,
  },
  mediaChipText: {
    fontSize: fs(12),
    color: '#333',
  },
  addMediaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm + 4,
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: borderRadius.sm,
    borderStyle: 'dashed',
    marginTop: spacing.sm,
    gap: spacing.xs + 2,
  },
  addMediaText: {
    color: '#007AFF',
    fontSize: fs(14),
    fontWeight: '600',
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  tagInput: {
    flex: 1,
    marginBottom: 0,
  },
  tagAddButton: {
    backgroundColor: '#007AFF',
    borderRadius: borderRadius.md,
    width: wp(12),
    height: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm + 4,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.sm + 6,
    paddingVertical: spacing.sm,
    gap: spacing.xs + 2,
  },
  tagChipText: {
    color: 'white',
    fontSize: fs(14),
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#34C759',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg - 2,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
    gap: spacing.sm + 2,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButtonDisabled: {
    backgroundColor: '#A0A0A0',
    shadowOpacity: 0,
  },
  submitButtonText: {
    color: 'white',
    fontSize: fs(18),
    fontWeight: 'bold',
  },
  bottomPadding: {
    height: hp(12),
  },
});


export default function UploadScreen() {
  const isFocused = useIsFocused();
  if (!isFocused) {
    return <View />;
  }

  return <UploadContent />;
}
