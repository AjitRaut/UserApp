import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { StaffStackParamList } from '../../../app/navigators/StaffNavigator';
import { masterdataApi } from '../../../services/api/masterdata';
import { SearchBar } from '../../../components/SearchBar';
import Ionicons from '@react-native-vector-icons/ionicons';
import { APP_ICONS } from '../../../constants/icons';
import { launchImageLibrary } from 'react-native-image-picker';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { apiClient } from '@/services/api';
import { Linking, Image } from 'react-native';

type Nav = NativeStackNavigationProp<StaffStackParamList>;

const C = {
  primary: '#4F46E5',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  background: '#F9FAFB',
  card: '#FFFFFF',
  error: '#EF4444',
  primaryLight: '#EEF2FF',
};
const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 };

type Form = {
  title: string;
  description: string;
  courseIds: string[];
  subjects: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
  isPublished: boolean;
};

const EMPTY: Form = {
  title: '',
  description: '',
  courseIds: [],
  subjects: '',
  videoUrl: '',
  thumbnailUrl: '',
  duration: '0',
  isPublished: false,
};

export function TutorialSettingsScreen() {
  const navigation = useNavigation<Nav>();

  const [items, setItems] = useState<any[]>([]);
  const [courses, setCourses] = useState<{ label: string; value: string }[]>(
    [],
  );
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (p: number, q: string, append: boolean) => {
    try {
      if (p === 1) setLoading(true);
      const data: any = await masterdataApi.filterTutorials(
        p,
        20,
        q || undefined,
      );
      const results = data?.results ?? [];
      setItems(prev => (append ? [...prev, ...results] : results));
      setTotalPages(data?.pages ?? 1);
      setPage(p);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1, '', false);
    masterdataApi
      .getAllCourses()
      .then((c: any) =>
        setCourses(
          (c ?? []).map((r: any) => ({
            label: r.title ?? r.name,
            value: String(r.id),
          })),
        ),
      )
      .catch(() => {});
  }, [load]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => {
            setEditing(null);
            setForm(EMPTY);
            setModal(true);
          }}
          style={{ marginRight: S.lg }}
        >
          <Ionicons name={APP_ICONS.add} size={28} color={C.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => load(1, search, false), 400);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [search, load]);

  // ── Video pick + S3 upload
  const pickAndUploadVideo = async () => {
    const result = await launchImageLibrary({
      mediaType: 'video',
      selectionLimit: 1,
    });
    if (result.didCancel || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const fileName = asset.fileName ?? `tutorial_${Date.now()}.mp4`;
    const mimeType = asset.type ?? 'video/mp4';

    if (asset.duration) {
      setForm(f => ({ ...f, duration: String(Math.round(asset.duration!)) }));
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      // 1. Get signed upload URL
      const { data } = await apiClient.post('/signed-url', {
        folder: 'tutorials',
        filename: fileName,
        type: mimeType,
      });
      const uploadUrl: string =
        data?.uploadUrl ??
        data?.url ??
        data?.data?.url ??
        data?.data?.uploadUrl;
      const key: string =
        data?.key ?? data?.fileKey ?? data?.data?.key ?? data?.data?.fileKey;

      if (!uploadUrl || !key) throw new Error('Invalid signed URL response');

      // 2. Upload to S3
      await ReactNativeBlobUtil.fetch(
        'PUT',
        uploadUrl,
        { 'Content-Type': mimeType },
        ReactNativeBlobUtil.wrap(asset.uri!.replace('file://', '')),
      ).uploadProgress((written, total) => {
        setUploadProgress(Math.round((written / total) * 100));
      });

      // 3. Save key as videoUrl
      setForm(f => ({ ...f, videoUrl: key }));
      Alert.alert('Success', 'Video uploaded successfully');
    } catch (e: any) {
      Alert.alert('Upload Failed', e?.message ?? 'Could not upload video');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const pickAndUploadThumbnail = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });
    if (result.didCancel || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const fileName = asset.fileName ?? `thumb_${Date.now()}.jpg`;
    const mimeType = asset.type ?? 'image/jpeg';

    try {
      setThumbUploading(true);
      const { data } = await apiClient.post('/signed-url', {
        folder: 'tutorials/thumbnails',
        filename: fileName,
        type: mimeType,
      });
      const uploadUrl: string =
        data?.uploadUrl ??
        data?.url ??
        data?.data?.url ??
        data?.data?.uploadUrl;
      const key: string =
        data?.key ?? data?.fileKey ?? data?.data?.key ?? data?.data?.fileKey;
      if (!uploadUrl || !key) throw new Error('Invalid signed URL response');

      await ReactNativeBlobUtil.fetch(
        'PUT',
        uploadUrl,
        { 'Content-Type': mimeType },
        ReactNativeBlobUtil.wrap(asset.uri!.replace('file://', '')),
      );
      setForm(f => ({ ...f, thumbnailUrl: key }));
      Alert.alert('Success', 'Thumbnail uploaded successfully');
    } catch (e: any) {
      Alert.alert('Upload Failed', e?.message ?? 'Could not upload thumbnail');
    } finally {
      setThumbUploading(false);
    }
  };

  const handlePlayVideo = async () => {
    try {
      const url = await masterdataApi.getPresignedDownloadUrl(form.videoUrl);
      if (!url) throw new Error('Empty URL');

      Linking.openURL(url);
    } catch (e) {
      console.log('PLAY ERROR:', e);
      Alert.alert('Error', 'Failed to play video');
    }
  };

  // ── Save
  const save = async () => {
    if (!form.title.trim()) {
      Alert.alert('Validation', 'Title required');
      return;
    }
    if (!form.videoUrl.trim()) {
      Alert.alert('Validation', 'Please upload a video first');
      return;
    }
    try {
      setSaving(true);
      const payload: any = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        courseIds: form.courseIds.map(Number),
        subjects: form.subjects.trim()
          ? form.subjects
              .split(',')
              .map(s => s.trim())
              .filter(Boolean)
          : undefined,
        videoUrl: form.videoUrl.trim(),
        thumbnailUrl: form.thumbnailUrl.trim() || undefined,
        duration: form.duration ? parseInt(form.duration, 10) : 0,
        isPublished: form.isPublished,
      };
      editing
        ? await masterdataApi.updateTutorial(editing.id, payload)
        : await masterdataApi.createTutorial(payload);
      setModal(false);
      load(1, search, false);
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const del = (item: any) =>
    Alert.alert('Delete Tutorial', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await masterdataApi.deleteTutorial(item.id);
            load(1, search, false);
          } catch (e: any) {
            Alert.alert('Error', e?.message ?? 'Failed');
          }
        },
      },
    ]);

  const openEdit = (item: any) => {
    setEditing(item);
    setForm({
      title: item.title ?? '',
      description: item.description ?? '',
      courseIds: Array.isArray(item.courseIds)
        ? item.courseIds.map(String)
        : [],
      subjects: Array.isArray(item.subjects)
        ? item.subjects.join(', ')
        : item.subjects ?? '',
      videoUrl: item.videoUrl ?? '',
      thumbnailUrl: item.thumbnailUrl ?? '',
      duration: String(item.duration ?? 0),
      isPublished: !!item.isPublished,
    });
    setModal(true);
  };

  const toggleCourse = (val: string) =>
    setForm(f => ({
      ...f,
      courseIds: f.courseIds.includes(val)
        ? f.courseIds.filter(id => id !== val)
        : [...f.courseIds, val],
    }));

  const fmtDuration = (secs?: number) => {
    if (!secs) return null;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const courseName = (id: number | string) =>
    courses.find(c => c.value === String(id))?.label ?? String(id);

  const renderCard = (item: any) => (
    <View key={String(item.id)} style={st.card}>
      <View style={{ flex: 1 }}>
        <Text style={st.title}>{item.title}</Text>
        <Text style={st.sub}>
          {[
            Array.isArray(item.courseIds) && item.courseIds.length
              ? item.courseIds.map(courseName).join(', ')
              : item.courses?.map((c: any) => c.title).join(', '),
            fmtDuration(item.duration),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        {item.subjects?.length ? (
          <Text style={[st.sub, { marginTop: 2 }]}>
            {Array.isArray(item.subjects)
              ? item.subjects.join(', ')
              : item.subjects}
          </Text>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: S.sm,
            marginTop: 4,
          }}
        >
          <View
            style={[
              st.badge,
              { backgroundColor: item.isPublished ? '#D1FAE5' : '#F3F4F6' },
            ]}
          >
            <Text
              style={[
                st.badgeText,
                { color: item.isPublished ? '#065F46' : C.textSecondary },
              ]}
            >
              {item.isPublished ? 'Published' : 'Draft'}
            </Text>
          </View>
          {item.videoUrl ? (
            <TouchableOpacity
              style={st.playChip}
              activeOpacity={0.7}
              onPress={async () => {
                try {
                  const url = await masterdataApi.getPresignedDownloadUrl(
                    item.videoUrl,
                  );
                  if (!url) throw new Error('No URL');
                  Linking.openURL(url);
                } catch {
                  Alert.alert('Error', 'Could not play video');
                }
              }}
            >
              <Ionicons name={APP_ICONS.play} size={11} color={C.primary} />
              <Text style={st.playChipText}>Play</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      <TouchableOpacity onPress={() => openEdit(item)} style={st.btn}>
        <Ionicons name={APP_ICONS.edit} size={20} color={C.primary} />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => del(item)} style={st.btn}>
        <Ionicons name={APP_ICONS.trash} size={20} color={C.error} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={st.safe}>
      <View style={{ paddingHorizontal: S.lg, paddingVertical: S.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search tutorials..."
        />
      </View>

      {loading ? (
        <View style={st.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={st.list}
          onEndReached={() => {
            if (page < totalPages) load(page + 1, search, true);
          }}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={st.center}>
              <Text style={{ color: C.textSecondary }}>No tutorials yet</Text>
            </View>
          }
          renderItem={({ item }) => renderCard(item)}
        />
      )}

      {/* ── ADD / EDIT MODAL */}
      <Modal
        visible={modal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: C.card }}>
          <View style={st.mh}>
            <TouchableOpacity onPress={() => setModal(false)}>
              <Text style={{ color: C.textSecondary, fontSize: 15 }}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text style={st.mt}>
              {editing ? 'Edit Tutorial' : 'Add Tutorial'}
            </Text>
            <TouchableOpacity onPress={save} disabled={saving || uploading}>
              {saving ? (
                <ActivityIndicator size="small" color={C.primary} />
              ) : (
                <Text
                  style={{
                    color: uploading ? C.textSecondary : C.primary,
                    fontSize: 15,
                    fontWeight: '600',
                  }}
                >
                  Save
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={{ padding: S.lg }}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={st.lbl}>Title *</Text>
              <TextInput
                style={st.inp}
                value={form.title}
                onChangeText={v => setForm(f => ({ ...f, title: v }))}
                placeholder="e.g. Introduction to Algebra"
                placeholderTextColor={C.textSecondary}
              />

              <Text style={st.lbl}>Description</Text>
              <TextInput
                style={[st.inp, { minHeight: 72, textAlignVertical: 'top' }]}
                value={form.description}
                onChangeText={v => setForm(f => ({ ...f, description: v }))}
                placeholder="Optional description..."
                placeholderTextColor={C.textSecondary}
                multiline
              />

              <Text style={st.lbl}>Courses</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: S.sm }}
              >
                {courses.map(c => (
                  <TouchableOpacity
                    key={c.value}
                    onPress={() => toggleCourse(c.value)}
                    style={[
                      st.chip,
                      form.courseIds.includes(c.value) && st.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        st.chipText,
                        form.courseIds.includes(c.value) && st.chipTextActive,
                      ]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={st.lbl}>Subjects</Text>
              <TextInput
                style={st.inp}
                value={form.subjects}
                onChangeText={v => setForm(f => ({ ...f, subjects: v }))}
                placeholder="e.g. Maths, Science (comma separated)"
                placeholderTextColor={C.textSecondary}
              />

              {/* ── Video Upload */}
              <Text style={st.lbl}>Video *</Text>
              <TouchableOpacity
                style={[st.inp, st.pickerRow, uploading && { opacity: 0.7 }]}
                onPress={pickAndUploadVideo}
                disabled={uploading}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  {uploading ? (
                    <Text style={{ fontSize: 13, color: C.primary }}>
                      Uploading... {uploadProgress}%
                    </Text>
                  ) : form.videoUrl ? (
                    <Text
                      style={{ fontSize: 13, color: C.text }}
                      numberOfLines={1}
                    >
                      {form.videoUrl.split('/').pop()}
                    </Text>
                  ) : (
                    <Text style={{ fontSize: 14, color: C.textSecondary }}>
                      Tap to select video
                    </Text>
                  )}
                  {uploading && (
                    <View style={st.progressBar}>
                      <View
                        style={[
                          st.progressFill,
                          { width: `${uploadProgress}%` as any },
                        ]}
                      />
                    </View>
                  )}
                </View>
                <Ionicons
                  name={uploading ? APP_ICONS.cloudUpload : APP_ICONS.video}
                  size={20}
                  color={C.textSecondary}
                />
              </TouchableOpacity>

              {/* Video preview — tap to play in device player */}
              {form.videoUrl && !uploading && (
                <TouchableOpacity
                  style={st.videoPreview}
                  activeOpacity={0.8}
                  onPress={handlePlayVideo}
                >
                  <View style={st.videoPlayBtn}>
                    <Ionicons name={APP_ICONS.play} size={28} color={C.card} />
                  </View>
                  <Text style={st.videoPreviewText}>Tap to play video</Text>
                </TouchableOpacity>
              )}

              <Text style={st.lbl}>Thumbnail</Text>
              <TouchableOpacity
                style={[
                  st.inp,
                  st.pickerRow,
                  thumbUploading && { opacity: 0.7 },
                ]}
                onPress={pickAndUploadThumbnail}
                disabled={thumbUploading}
                activeOpacity={0.7}
              >
                <Text
                  style={{
                    fontSize: 13,
                    color: form.thumbnailUrl ? C.text : C.textSecondary,
                  }}
                  numberOfLines={1}
                >
                  {thumbUploading
                    ? 'Uploading...'
                    : form.thumbnailUrl
                    ? form.thumbnailUrl.split('/').pop()
                    : 'Tap to select image'}
                </Text>
                {thumbUploading ? (
                  <ActivityIndicator size="small" color={C.primary} />
                ) : (
                  <Ionicons
                    name={APP_ICONS.image}
                    size={20}
                    color={C.textSecondary}
                  />
                )}
              </TouchableOpacity>

              {/* Thumbnail image preview */}
              {form.thumbnailUrl && !thumbUploading && (
                <View style={{ position: 'relative' }}>
                  <Image
                    source={{ uri: form.thumbnailUrl }}
                    style={st.thumbPreview}
                    resizeMode="cover"
                  />
                  <TouchableOpacity
                    style={st.removeBtn}
                    onPress={() => setForm(f => ({ ...f, thumbnailUrl: '' }))}
                  >
                    <Text style={st.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>
              )}

              <Text style={st.lbl}>Duration (seconds)</Text>
              <TextInput
                style={st.inp}
                value={form.duration}
                onChangeText={v =>
                  setForm(f => ({ ...f, duration: v.replace(/[^0-9]/g, '') }))
                }
                placeholder="0"
                placeholderTextColor={C.textSecondary}
                keyboardType="numeric"
              />

              <View style={st.toggleRow}>
                <Text style={st.lbl}>Publish immediately</Text>
                <Switch
                  value={form.isPublished}
                  onValueChange={v => setForm(f => ({ ...f, isPublished: v }))}
                  trackColor={{ true: C.primary, false: C.border }}
                  thumbColor={C.card}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: S.xl,
  },
  list: { paddingHorizontal: S.lg, flexGrow: 1, paddingBottom: 40 },

  card: {
    backgroundColor: C.card,
    borderRadius: 12,
    padding: S.lg,
    marginBottom: S.sm,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  title: { fontSize: 15, fontWeight: '600', color: C.text },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 2 },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  btn: { padding: S.xs },

  mh: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.lg,
    paddingVertical: S.md,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  mt: { fontSize: 16, fontWeight: '600', color: C.text },
  lbl: {
    fontSize: 13,
    fontWeight: '500',
    color: C.text,
    marginBottom: S.xs,
    marginTop: S.md,
  },
  playChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: C.primaryLight,
    borderWidth: 1,
    borderColor: C.primary + '40',
  },
  playChipText: { fontSize: 11, fontWeight: '700', color: C.primary },
  inp: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: S.md,
    paddingVertical: S.sm + 2,
    fontSize: 15,
    color: C.text,
    backgroundColor: C.card,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressBar: {
    height: 3,
    backgroundColor: C.border,
    borderRadius: 2,
    marginTop: 6,
  },
  progressFill: { height: 3, backgroundColor: C.primary, borderRadius: 2 },
  chip: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: S.md,
    paddingVertical: S.xs + 2,
    marginRight: S.sm,
    backgroundColor: C.card,
  },
  chipActive: { borderColor: C.primary, backgroundColor: C.primaryLight },
  chipText: { fontSize: 13, color: C.textSecondary },
  chipTextActive: { color: C.primary, fontWeight: '600' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: S.md,
    marginBottom: S.lg,
  },
  videoPreview: {
    marginTop: S.sm,
    borderRadius: 10,
    backgroundColor: '#000',
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  videoPlayBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: S.xs,
  },
  videoPreviewText: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  thumbPreview: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    marginTop: S.sm,
  },
  removeBtn: {
    position: 'absolute',
    top: S.sm + 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { fontSize: 11, color: C.card, fontWeight: '700' },
});
