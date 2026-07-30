import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { generateImage } from './imageGeneration';
import { publishToBoth } from './socialPublish'

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState(null);

  const [isPosting, setIsPosting] = useState(false);
  const [postErrors, setPostErrors] = useState(null); // { facebook?, instagram? }
  const [postSuccess, setPostSuccess] = useState(null); // { facebook: bool, instagram: bool }

  const handleGenerate = async () => {
    setGenError(null);
    setPostErrors(null);
    setPostSuccess(null);
    setImageUrl(null);
    setIsGenerating(true);
    try {
      const url = await generateImage(prompt);
      setImageUrl(url);
    } catch (err) {
      setGenError(err.message || 'Something went wrong generating the image.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePost = async () => {
    if (!imageUrl) return;
    setIsPosting(true);
    setPostErrors(null);
    setPostSuccess(null);
    try {
      const { errors } = await publishToBoth(imageUrl, prompt);
      const hasFacebookError = !!errors.facebook;
      const hasInstagramError = !!errors.instagram;

      if (hasFacebookError || hasInstagramError) {
        setPostErrors(errors);
      }
      setPostSuccess({
        facebook: !hasFacebookError,
        instagram: !hasInstagramError,
      });
    } catch (err) {

      Alert.alert('Posting failed', err.message || 'Unknown error');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>AI Image Poster</Text>

        <TextInput
          style={styles.input}
          placeholder="Describe the image you want..."
          placeholderTextColor="#888"
          value={prompt}
          onChangeText={setPrompt}
          multiline
          editable={!isGenerating}
        />

        <TouchableOpacity
          style={[styles.button, (isGenerating || !prompt.trim()) && styles.buttonDisabled]}
          onPress={handleGenerate}
          disabled={isGenerating || !prompt.trim()}
        >
          {isGenerating ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Generate</Text>
          )}
        </TouchableOpacity>

        {genError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{genError}</Text>
          </View>
        )}

        {imageUrl && (
          <>
            <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />

            <TouchableOpacity
              style={[styles.button, styles.postButton, isPosting && styles.buttonDisabled]}
              onPress={handlePost}
              disabled={isPosting}
            >
              {isPosting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Post to Instagram & Facebook</Text>
              )}
            </TouchableOpacity>

            {postSuccess && (
              <View style={styles.statusBox}>
                <Text style={postSuccess.facebook ? styles.successText : styles.errorText}>
                  Facebook: {postSuccess.facebook ? 'Posted ✓' : 'Failed'}
                </Text>
                <Text style={postSuccess.instagram ? styles.successText : styles.errorText}>
                  Instagram: {postSuccess.instagram ? 'Posted ✓' : 'Failed'}
                </Text>
              </View>
            )}

            {postErrors && (
              <View style={styles.errorBox}>
                {postErrors.facebook && (
                  <Text style={styles.errorText}>Facebook error: {postErrors.facebook}</Text>
                )}
                {postErrors.instagram && (
                  <Text style={styles.errorText}>Instagram error: {postErrors.instagram}</Text>
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0f0f13' },
  container: { padding: 20, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 16, textAlign: 'center' },
  input: {
    backgroundColor: '#1c1c24',
    color: '#fff',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#5b5bd6',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  postButton: { backgroundColor: '#d6336c', marginTop: 16 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  image: {
    width: '100%',
    height: 320,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#222',
  },
  errorBox: {
    backgroundColor: '#3a1414',
    borderColor: '#c0392b',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  errorText: { color: '#ff8a80', fontSize: 14, marginBottom: 2 },
  statusBox: { marginTop: 12, alignItems: 'center' },
  successText: { color: '#69db7c', fontSize: 14, marginBottom: 4 },
});
