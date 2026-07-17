// app/activity/new.jsx
// Create OR Edit Activity (progressive form) + save/update via Context (no backend yet)
// CURRENT: Uses ActivityContext (in-memory) for add/update.
// LATER (API): Replace the marked spots with real HTTP calls (GET one, POST, PATCH).
//--------------------
// IMPORTANT (for backend teammate):
// - See all `TODO(API)` markers for where to integrate.
// - See `TODO(Data)` for where to fetch dynamic options (pets/categories/types) later.
// - See `TODO(Validation)` if you’ll add server-side checks mirroring client rules.
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';

import ApiService from '../../services/api.js';
import StorageService from '../../utils/storage.js';

import {
  CATEGORIES,
  CATEGORY_TYPES,
  COMMON_FIELDS,
  getFieldsForCategory,
  getInitialActivity,
  VALIDATION_RULES,
} from '../../constants/activityCategories';
import { useActivities } from '../../contexts/ActivityContext';

// For Medication category (example dropdowns)
const DOSAGE_OPTIONS = ['Low', 'Medium', 'High'];
const FREQUENCY_OPTIONS = ['Daily', 'Every other day', 'Weekly', 'Every two weeks', 'Monthly'];



// TODO(Data): Replace with real pet list from API (e.g. GET /pets)
//const PET_OPTIONS = ['Rocco', 'Mittens'];

/** Minimal dropdown (inline) */
function MiniSelect({ label, value, options = [], onSelect, required = false }) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={{ fontWeight: '600' }}>
        {label} {required ? '*' : ''}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={{
          borderWidth: 1, borderColor: '#ccc', borderRadius: 10,
          paddingHorizontal: 12, paddingVertical: 12, marginTop: 6,
          backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
        }}
      >
        <Text style={{ color: value ? '#111' : '#98A2B3' }}>
          {value || 'Select…'}
        </Text>
        <Ionicons name="chevron-down-outline" size={18} color="#98A2B3" />
      </Pressable>

      {open ? (
        <View
          style={{
            position: 'absolute', left: 0, right: 0, top: 56, zIndex: 10,
            backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd',
            borderRadius: 10, overflow: 'hidden'
          }}
        >
          {options.map((opt) => (
            <Pressable
              key={opt}
              onPress={() => { onSelect(opt); setOpen(false); }}
              style={{ paddingVertical: 12, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: '#F2F4F7' }}
            >
              <Text>{opt}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setOpen(false)} style={{ padding: 12, alignItems: 'center' }}>
            <Text style={{ color: '#98A2B3' }}>Close</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

/** Date/Time field with native picker */
function DateTimeField({ label, mode, value, onChange, required = false }) {
  const [open, setOpen] = React.useState(false);
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

  // Convert current string value to a Date object for the picker
  const parseToDate = () => {
    try {
      if (mode === 'date') {
        const [y, m, d] = String(value || '').split('-').map(Number);
        if (y && m && d) return new Date(y, m - 1, d, 12, 0, 0);
      } else {
        const [hh, mm] = String(value || '').split(':').map(Number);
        const base = new Date();
        return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hh || 9, mm || 0, 0);
      }
    } catch {}
    return new Date();
  };

  const fmt = (dateObj) => {
    if (mode === 'date') {
      const y = dateObj.getFullYear();
      const m = pad(dateObj.getMonth() + 1);
      const d = pad(dateObj.getDate());
      return `${y}-${m}-${d}`;
    } else {
      const hh = pad(dateObj.getHours());
      const mm = pad(dateObj.getMinutes());
      return `${hh}:${mm}`;
    }
  };

  const handleChange = (_e, selectedDate) => {
    if (Platform.OS === 'android') setOpen(false);
    if (selectedDate) onChange(fmt(selectedDate));
  };

  return (
    <View style={{ marginTop: 8 }}>
      <Text style={{ fontWeight: '600' }}>
        {label} {required ? '*' : ''}
      </Text>

      <Pressable
        onPress={() => setOpen(true)}
        style={{
          borderWidth: 1, borderColor: '#ccc', borderRadius: 10,
          paddingHorizontal: 12, paddingVertical: 12, marginTop: 6,
          backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
        }}
      >
        <Text style={{ color: value ? '#111' : '#98A2B3' }}>
          {value || (mode === 'date' ? 'YYYY-MM-DD' : 'HH:MM')}
        </Text>
        <Ionicons name={mode === 'date' ? 'calendar-outline' : 'time-outline'} size={18} color="#98A2B3" />
      </Pressable>

      {open && (
        <DateTimePicker
          value={parseToDate()}
          mode={mode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleChange}
          minuteInterval={1}
          is24Hour
        />
      )}
    </View>
  );
}

export default function NewActivityScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { activities, addActivity, updateActivity } = useActivities();

  const [petOptions, setPetOptions] = useState([]);
    const [token, setToken] = useState(null);

    useEffect(() => {
      const loadToken = async () => {
        const t = await StorageService.getToken();
        setToken(t);
      };
      loadToken();
    }, []);

    useEffect(() => {
      if (!token) return;

      const fetchPets = async () => {
        try {
          const pets = await ApiService.getPets(token);
          setPetOptions(pets.map(p => ({ label: p.name, value: p._id })));
        } catch (err) {
          console.error('Failed to fetch pets:', err);
        }
      };

      fetchPets();
    }, [token]);

  const isEdit = Boolean(id);

  const [category, setCategory] = useState(null);
  const [form, setForm] = useState(getInitialActivity('Feeding'));

  // EDIT MODE PREFILL (from Context for now)
  // TODO(API): Replace with GET /activities/:id to ensure fresh data.
  useEffect(() => {
    if (!isEdit) return;
    const existing = activities.find(a => String(a._id) === String(id));
    if (!existing) {
      Alert.alert('Not found', 'Activity not found.', [
        { text: 'OK', onPress: () => router.replace('/activity') }
      ]);
      return;
    }
    setCategory(existing.category || null);
    const f = getInitialActivity(existing.category || 'Feeding');
    Object.keys(f).forEach(k => { f[k] = existing[k] ?? f[k]; });
    setForm(f);
  }, [isEdit, id, activities, router]);


  // Types & dynamic specific fields (driven by category)
  // TODO(Data): Later drive both categories and types from API.
  const types = useMemo(() => (category ? CATEGORY_TYPES[category] || [] : []), [category]);

  const visibleFields = useMemo(() => {
    if (!category) return [];
    return getFieldsForCategory(category).filter(
      (f) => !['title', 'type', 'date', 'time', 'pet'].includes(f.name)
    );
  }, [category]);

  const handleChangeCategory = (nextCat) => {
    setCategory(nextCat);
    const next = getInitialActivity(nextCat);
    setForm(next);
  };
  const updateField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

   // Validation (client-side)
  // TODO(Validation): Mirror these checks server-side on POST/PATCH.
  const isFutureDateTime = () => {
    if (!VALIDATION_RULES.requireFutureDate) return true;
    const { date, time } = form;
    if (!date || !time) return false;
    const dt = new Date(`${date}T${time}:00`);
    return dt.getTime() > Date.now();
  };

  const validateForm = () => {
    const requiredCommon = ['pet', 'date', 'time', 'type'];
    for (const name of requiredCommon) {
      if (!form[name] || String(form[name]).trim() === '') {
        const lbl = COMMON_FIELDS[name]?.label || name;
        return { ok: false, msg: `Please fill the required field: ${lbl}` };
      }
    }
    if (!isFutureDateTime()) return { ok: false, msg: 'Date/Time must be in the future.' };

    const specs = getFieldsForCategory(category || 'Feeding').filter(
      (f) => f.required && !['title', 'pet', 'date', 'time', 'type'].includes(f.name)
    );
    for (const f of specs) {
      const v = form[f.name];
      if (!v || String(v).trim() === '') return { ok: false, msg: `Please fill the required field: ${f.label}` };
      if (f.name === 'durationMinutes' && !/^\d+$/.test(String(v))) {
        return { ok: false, msg: 'Duration must be a whole number (minutes).' };
      }
    }
    return { ok: true };
  };

  // SAVE (Create/Update)
  // TODO(API):
  //  - CREATE: POST /activities  with { ...form, category }
  //  - UPDATE: PATCH /activities/:id with { ...form, category }
  //  - Consider optimistic updates (update UI first, rollback on error) or refetch after success.
  //  - Handle timezone in backend when storing date/time.
const handleSave = () => {
  const v = validateForm();
  if (!v.ok) {
    Alert.alert('Validation', v.msg);
    return;
  }
  if (!category) {
    Alert.alert('Validation', 'Please choose a category.');
    return;
  }

  const payload = { ...form, category };

  // Add petName for display purposes
  const selectedPet = petOptions.find(p => p.value === form.pet);
  if (selectedPet) {
    payload.petName = selectedPet.label;
  }

  switch (category) {
    case 'Feeding':
      payload.feedingType = payload.type;
      break;
    case 'Medication':
      payload.medicationType = payload.type;
      break;
    case 'Vet Visit':
      payload.vetVisitType = payload.type;
      break;
    case 'Grooming':
      payload.groomingType = payload.type;
      break;
    case 'Walking':
      payload.walkingDurationMin = form.durationMinutes;
      payload.walkingType = payload.type;
      break;
    case 'Training':
      payload.trainingDurationMin = form.durationMinutes;
      payload.trainingType = payload.type;
      break;
  }

  delete payload.type;

  if (isEdit) {
    updateActivity(String(id), payload);
    Alert.alert('Updated', 'Activity updated ✅');
    setTimeout(() => {
      try { router.back(); } catch { router.replace('/activity'); }
    }, 0);
  } else {
    addActivity(payload);
    Alert.alert('Success', 'Activity created 🎉');
    setTimeout(() => { router.replace('/activity'); }, 0);
  }
};

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F9FAFB' }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {/* Mini header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <Pressable
          onPress={() => router.replace('/(tabs)/dashboard')}
          style={{ padding: 6, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' }}
        >
          <Ionicons name="home-outline" size={18} color="#344054" />
        </Pressable>

        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1D2939' }}>
          {isEdit ? 'Edit Activity' : 'Add Activity'}
        </Text>

        <Pressable
          onPress={() => { try { router.back(); } catch { router.replace('/activity'); } }}
          style={{ padding: 6, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' }}
        >
          <Ionicons name="close-outline" size={18} color="#344054" />
        </Pressable>
      </View>

      {/* Category chips */}
      <Text style={{ fontWeight: '600', marginTop: 8 }}>Category</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CATEGORIES.map((cat) => (
          <Pressable
            key={cat.value}
            onPress={() => handleChangeCategory(cat.value)}
            style={{
              paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12,
              borderWidth: 1, borderColor: category === cat.value ? '#111' : '#ccc',
              backgroundColor: category === cat.value ? '#eee' : 'transparent'
            }}
          >
            <Text>{cat.label}</Text>
          </Pressable>
        ))}
      </View>

      {!category ? null : (
        <>
          <MiniSelect
            label="Type"
            required
            value={form.type}
            options={types}
            onSelect={(opt) => updateField('type', opt)}
          />

          {/* Date & Time pickers */}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <View style={{ flex: 1 }}>
              <DateTimeField
                label="Date"
                required
                mode="date"
                value={form.date}
                onChange={(val) => updateField('date', val)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <DateTimeField
                label="Time"
                required
                mode="time"
                value={form.time}
                onChange={(val) => updateField('time', val)}
              />
            </View>
          </View>

          <MiniSelect
            label="Pet"
            required
            value={form.pet ? petOptions.find(p => p.value === form.pet)?.label : null}
            options={petOptions.map(p => p.label)}
            onSelect={(opt) => {
                const selected = petOptions.find(p => p.label === opt);
                if (selected) updateField('pet', selected.value);
              }}
          />

          {/* Dynamic specific fields */}
          {visibleFields.map((field) => {
            if (category === 'Medication' && field.name === 'dosage') {
              return (
                <MiniSelect
                  key={field.name}
                  label="Dosage"
                  required={field.required}
                  value={form.dosage}
                  options={DOSAGE_OPTIONS}
                  onSelect={(opt) => updateField('dosage', opt)}
                />
              );
            }
            if (category === 'Medication' && field.name === 'frequency') {
              return (
                <MiniSelect
                  key={field.name}
                  label="Frequency"
                  required={field.required}
                  value={form.frequency}
                  options={FREQUENCY_OPTIONS}
                  onSelect={(opt) => updateField('frequency', opt)}
                />
              );
            }

return (
  <View key={field.name} style={{ marginTop: 8 }}>
    <Text style={{ fontWeight: '600' }}>{field.label}</Text>
    <TextInput
      value={form[field.name] ?? ''}
      onChangeText={(txt) => updateField(field.name, txt)}

      style={{
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginTop: 6,
        backgroundColor: '#fff',
      }}
    />
  </View>
);
          })}

          {/* Actions */}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <Pressable
              onPress={() => { try { router.back(); } catch { router.replace('/activity'); } }}
              style={{
                padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#ccc',
                flex: 1, alignItems: 'center', backgroundColor: '#fff'
              }}
            >
              <Text>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={handleSave}
              style={{
                padding: 12, borderRadius: 12, backgroundColor: '#F4C430',
                flex: 1, alignItems: 'center'
              }}
            >
              <Text style={{ color: 'white', fontWeight: '600' }}>
                {isEdit ? 'Update' : 'Save'}
              </Text>
            </Pressable>
          </View>

          <View style={{ height: 24 }} />
        </>
      )}
      </ScrollView>
    </SafeAreaView>
  );
}
