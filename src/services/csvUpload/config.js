

export const COLLECTIONS = {
  'Age': 'emigrants_age',
  'Sex': 'emigrants_sex',
  'AllCountries': 'emigrants_countries',
  'MajorCountry': 'emigrants_major_countries',
  'Occu': 'emigrants_occupation',
  'CivilStatus': 'emigrants_civil_status',
  'Educ': 'emigrants_education',
  'PlaceOfOrigin': 'emigrants_origin'
};

export const CSV_CONFIGS = {
  'Age': {
    categoryColumn: 'AGE GROUP',
    structure: 'categories',
    skipColumns: ['TOTAL', '%']
  },
  'Sex': {
    yearColumn: 'YEAR',
    dataColumns: ['MALE', 'FEMALE'],
    structure: 'year-based',
    skipColumns: ['TOTAL', 'SEX RATIO', 'ANNUAL AVERAGE']
  },
  'AllCountries': {
    categoryColumn: 'COUNTRY',
    structure: 'categories',
    skipColumns: ['TOTAL', '%']
  },
  'MajorCountry': {
    yearColumn: 'YEAR',
    dataColumns: ['USA', 'CANADA', 'JAPAN', 'AUSTRALIA', 'ITALY', 'NEW ZEALAND', 'UNITED KINGDOM', 'GERMANY', 'SOUTH KOREA', 'SPAIN', 'OTHERS'],
    structure: 'year-based',
    skipColumns: ['TOTAL', '%', '%INC. (DEC.)', '% INC. (DEC.)']
  },
  'Occu': {
    categoryColumn: 'MAJOR OCCUPATION GROUP',
    structure: 'categories',
    skipColumns: ['TOTAL', '%']
  },
  'CivilStatus': {
    yearColumn: 'YEAR',
    dataColumns: ['SINGLE', 'MARRIED', 'WIDOWER', 'SEPARATED', 'DIVORCED', 'NOT REPORTED'],
    structure: 'year-based',
    skipColumns: ['TOTAL']
  },
  'Educ': {
    categoryColumn: 'EDUCATIONAL ATTAINMENT',
    structure: 'categories',
    skipColumns: ['TOTAL', '%']
  },
  'PlaceOfOrigin': {
    categoryColumn: 'REGION',
    alternateColumns: ['REGION', 'PLACE OF ORIGIN'],
    structure: 'categories',
    skipColumns: ['TOTAL', '%']
  }
};

export const UPLOADED_FILES_COLLECTION = 'files_uploaded';

export const detectCSVType = (filename) => {
  const typeMap = {
    'Age': 'Age',
    'Sex': 'Sex',
    'AllCountries': 'AllCountries',
    'MajorCountry': 'MajorCountry',
    'Occu': 'Occu',
    'CivilStatus': 'CivilStatus',
    'Educ': 'Educ',
    'PlaceOfOrigin': 'PlaceOfOrigin'
  };
  
  for (const [key, value] of Object.entries(typeMap)) {
    if (filename.includes(key)) return value;
  }
  return null;
};