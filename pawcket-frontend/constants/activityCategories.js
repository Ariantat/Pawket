// THIS FILE IS ONLY FOR FIELD DEFINITIONS AND FORM LOGIC (NO DATABASE CONNECTION)

//Categories with internal KEY, UI Label, and Label Color
export const CATEGORIES = [
    {value: 'Feeding', label:'Feeding', color: 'Orange'},
    {value:'Walking',  label:'Walking',  color:'blue'},
    {value:'Medication', label:'Medication', color:'red'},
    {value: 'Vet Visit', label: 'Vet Visit', color:'purple'},
    {value:'Grooming', label:'Grooming', color: 'teal'},
    {value:'Training', label:'Training', color:'green'},
];
//Sub-types: Type for each category used in the second dropdown
export const CATEGORY_TYPES ={
    Feeding: ['Breakfast','Lunch','Dinner','Snack'],
    Walking: ['Walk', 'Run', 'Play'],
    Medication: ['Pill', 'Liquid','Injection', 'Supplement'],
    'Vet Visit': ['Checkup','Vaccination', 'Surgery', 'Emergency'],
    Grooming: ['Bath', 'Brush', 'Nail Trimming', 'Ear Cleaning'],
    Training: ['Obedience', 'Socialization', 'Trick Training'],
};
//Common Fields Between Categories - Always Displayed 
export const COMMON_FIELDS ={
    title: {label: 'Title', type:'text', required: true},
    pet:   {label:'Pet',  type:'picker', required:true},
    date:  {label:'Date', type:'date', required:true},
    time:  {label:'Time', type:'time', required:true},
    type:  {label:'Type', type:'picker', required:true},
    notes: {label:'Notes', type:'textarea', required:false},
    location: {label: 'Location', type:'text', required:false},
}
//Category-Specific Fields- ONLY Required For Certain Categories
export const SPECIFIC_FIELDS = {
  Walking: {
    durationMin: { label: 'Duration (min)', type: 'number', required: true }
  },
  Training: {
    durationMin: { label: 'Duration (min)', type: 'number', required: true }
  },
  Medication: {
    dosage:    { label: 'Dosage',    type: 'text', required: true },
    frequency: { label: 'Frequency', type: 'text', required: true },
  },
  "Vet Visit": {
    vetClinic: { label: 'Vet/Clinic', type: 'text', required: true },
  },
  Grooming: {},
  Feeding: {},
};
//General Validation
export const VALIDATION_RULES = {
  requireFutureDate: true, // Date/Time must be in the future
};
//Return the Full List of Fields For a Category
export function getFieldsForCategory(categoryValue) {
  const specific = SPECIFIC_FIELDS[categoryValue] || {};
  const requiredCommon = ['title','pet','date','time','type'];
  const optionalCommon = ['notes','location'];

  const result = [];
  requiredCommon.forEach(name => result.push({ name, ...COMMON_FIELDS[name] }));
  Object.entries(specific).forEach(([name, def]) => result.push({ name, ...def }));
  optionalCommon.forEach(name => result.push({ name, ...COMMON_FIELDS[name] }));

  return result;
}
//Initial Form Values For Category
export function getInitialActivity(categoryValue = 'Feeding') {
  const base = {
    title: '',
    pet: '',
    date: '',
    time: '',
    type: '',
    notes: '',
    location: '',
    category: categoryValue,
  };

  const spec = SPECIFIC_FIELDS[categoryValue] || {};
  Object.keys(spec).forEach((key) => {
    base[key] = '';
  });

  return base;
}
//Get Label/Color Metadata For a Category
export function getCategoryMeta(categoryValue) {
  const meta = CATEGORIES.find(c => c.value === categoryValue);
  return meta || { value: categoryValue, label: categoryValue, color: 'gray' };
}